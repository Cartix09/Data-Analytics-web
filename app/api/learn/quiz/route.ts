import { NextResponse } from "next/server";
import { z } from "zod";
import { api } from "@/lib/server/api";
import { assertSameOrigin, currentUser } from "@/lib/server/auth";
import { lessonAccess, today } from "@/lib/server/learning";
import { batch, first, stmt } from "@/lib/server/db";
import { rateLimit } from "@/lib/server/rate-limit";
import { newId } from "@/lib/server/crypto";
import { gradeQuiz, parseAnswers, parseQuiz } from "@/lib/quiz";
import { getLocale } from "@/lib/i18n";

const Body = z.object({ lessonId: z.string().min(1).max(80), answers: z.record(z.string().max(40), z.unknown()) });

/**
 * Grades a quiz attempt on the server (the answers never reach the
 * browser before this), records it, and completes the lesson on a pass.
 */
export const POST = api(async (req: Request) => {
  assertSameOrigin(req);
  const user = await currentUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  if (!(await rateLimit(`quiz:${user.id}`, 20, 60_000))) return NextResponse.json({ ok: false, error: "rate" }, { status: 429 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 });
  const lesson = await lessonAccess(user, parsed.data.lessonId);
  if (!lesson || lesson.activity !== "quiz") return NextResponse.json({ ok: false }, { status: 404 });
  const quiz = parseQuiz(lesson.activity_data);
  if (!quiz.questions.length) return NextResponse.json({ ok: false }, { status: 404 });
  const answers = parseAnswers(quiz, parsed.data.answers);
  const result = gradeQuiz(quiz, answers, await getLocale());
  const now = Date.now();
  const before = await first<{ completed_at: number | null }>(`SELECT completed_at FROM lesson_progress WHERE user_id = ? AND lesson_id = ?`, user.id, lesson.id);
  const newlyDone = result.passed && !before?.completed_at ? 1 : 0;
  await batch([
    stmt(
      `INSERT INTO quiz_attempts (id, user_id, lesson_id, score, total, passed, answers, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      newId(), user.id, lesson.id, result.score, result.total, result.passed ? 1 : 0, JSON.stringify({ given: answers, result }), now
    ),
    stmt(
      `INSERT INTO lesson_progress (user_id, lesson_id, completed_at, position_seconds, updated_at, started_at) VALUES (?1, ?2, ?3, 0, ?4, ?4)
       ON CONFLICT (user_id, lesson_id) DO UPDATE SET completed_at = COALESCE(completed_at, ?3), started_at = COALESCE(started_at, ?4), updated_at = ?4`,
      user.id, lesson.id, result.passed ? now : null, now
    ),
    ...(newlyDone
      ? [stmt(`INSERT INTO study_days (user_id, course_id, day, seconds, completed) VALUES (?, ?, ?, 0, 1) ON CONFLICT (user_id, course_id, day) DO UPDATE SET completed = completed + 1`, user.id, lesson.course_id, today())]
      : []),
  ]);
  return NextResponse.json({ ok: true, result });
});
