import { NextResponse } from "next/server";
import { z } from "zod";
import { api } from "@/lib/server/api";
import { assertSameOrigin, currentUser } from "@/lib/server/auth";
import { lessonAccess } from "@/lib/server/learning";
import { run } from "@/lib/server/db";
import { rateLimit } from "@/lib/server/rate-limit";

const Body = z.object({ lessonId: z.string().min(1).max(80) });

/** The student chooses to see an exercise's solution: recorded, then the page shows it and its files. */
export const POST = api(async (req: Request) => {
  assertSameOrigin(req);
  const user = await currentUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  if (!(await rateLimit(`solution:${user.id}`, 30, 60_000))) return NextResponse.json({ ok: false }, { status: 429 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 });
  const lesson = await lessonAccess(user, parsed.data.lessonId);
  if (!lesson || lesson.activity !== "exercise") return NextResponse.json({ ok: false }, { status: 404 });
  const now = Date.now();
  await run(
    `INSERT INTO lesson_progress (user_id, lesson_id, completed_at, position_seconds, updated_at, started_at, revealed_at) VALUES (?1, ?2, NULL, 0, ?3, ?3, ?3)
     ON CONFLICT (user_id, lesson_id) DO UPDATE SET revealed_at = COALESCE(revealed_at, ?3), started_at = COALESCE(started_at, ?3), updated_at = ?3`,
    user.id, lesson.id, now
  );
  return NextResponse.json({ ok: true });
});
