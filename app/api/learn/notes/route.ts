import { NextResponse } from "next/server";
import { z } from "zod";
import { api } from "@/lib/server/api";
import { assertSameOrigin, currentUser } from "@/lib/server/auth";
import { lessonAccess } from "@/lib/server/learning";
import { run } from "@/lib/server/db";
import { rateLimit } from "@/lib/server/rate-limit";
import { NOTE_MAX } from "@/lib/notes";


const Body = z.object({ lessonId: z.string().min(1).max(80), body: z.string().max(NOTE_MAX) });

/** Saves the student's own note on a lesson. An empty note is removed. Notes are private to the student. */
export const PUT = api(async (req: Request) => {
  assertSameOrigin(req);
  const user = await currentUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  if (!(await rateLimit(`notes:${user.id}`, 60, 60_000))) return NextResponse.json({ ok: false, error: "rate" }, { status: 429 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 });
  if (!(await lessonAccess(user, parsed.data.lessonId))) return NextResponse.json({ ok: false }, { status: 404 });
  const body = parsed.data.body.replace(/\r\n?/g, "\n");
  const now = Date.now();
  if (!body.trim()) await run(`DELETE FROM lesson_notes WHERE user_id = ? AND lesson_id = ?`, user.id, parsed.data.lessonId);
  else
    await run(
      `INSERT INTO lesson_notes (user_id, lesson_id, body, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT (user_id, lesson_id) DO UPDATE SET body = excluded.body, updated_at = excluded.updated_at`,
      user.id, parsed.data.lessonId, body, now
    );
  return NextResponse.json({ ok: true, savedAt: now });
});
