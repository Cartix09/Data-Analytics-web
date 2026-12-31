import { NextResponse } from "next/server";
import { z } from "zod";
import { api } from "@/lib/server/api";
import { assertSameOrigin, currentUser } from "@/lib/server/auth";
import { lessonAccess } from "@/lib/server/learning";
import { run } from "@/lib/server/db";
import { rateLimit } from "@/lib/server/rate-limit";

const Body = z.object({
  lessonId: z.string().min(1).max(80),
  completed: z.boolean().optional(),
  positionSeconds: z.number().int().min(0).max(24 * 3600).optional(),
});

/** Saves lesson progress to the student's account (all devices). */
export const POST = api(async (req: Request) => {
  assertSameOrigin(req);
  const user = await currentUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  if (!(await rateLimit(`progress:${user.id}`, 120, 60_000))) return NextResponse.json({ ok: false }, { status: 429 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 });
  const { lessonId, completed, positionSeconds } = parsed.data;
  if (!(await lessonAccess(user, lessonId))) return NextResponse.json({ ok: false }, { status: 404 });
  const now = Date.now();
  const completedAt = completed === undefined ? null : completed ? now : -1;
  await run(
    `INSERT INTO lesson_progress (user_id, lesson_id, completed_at, position_seconds, updated_at) VALUES (?1, ?2, ?3, ?4, ?5)
     ON CONFLICT (user_id, lesson_id) DO UPDATE SET
       completed_at = CASE WHEN ?6 IS NULL THEN completed_at WHEN ?6 = -1 THEN NULL ELSE COALESCE(completed_at, ?6) END,
       position_seconds = COALESCE(?7, position_seconds),
       updated_at = ?5`,
    user.id,
    lessonId,
    completedAt === -1 ? null : completedAt,
    positionSeconds ?? 0,
    now,
    completedAt,
    positionSeconds ?? null
  );
  return NextResponse.json({ ok: true });
});
