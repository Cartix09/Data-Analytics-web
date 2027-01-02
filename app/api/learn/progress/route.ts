import { NextResponse } from "next/server";
import { z } from "zod";
import { api } from "@/lib/server/api";
import { assertSameOrigin, currentUser } from "@/lib/server/auth";
import { lessonAccess, today } from "@/lib/server/learning";
import { batch, stmt } from "@/lib/server/db";
import { memoryRateLimit } from "@/lib/server/rate-limit";

const Body = z.object({
  lessonId: z.string().min(1).max(80),
  completed: z.boolean().optional(),
  positionSeconds: z.number().int().min(0).max(24 * 3600).optional(),
  /** Length of the video as the player measured it. */
  durationSeconds: z.number().int().min(1).max(24 * 3600).optional(),
  /** Seconds of video played since the player's last report. */
  watchedSeconds: z.number().int().min(0).max(24 * 3600).optional(),
});

/** The most playing time one report can add: the player reports every 30 seconds while playing. */
const MAX_WATCH_STEP = 120;
/**
 * Playing time is credited only up to the time that passed since the
 * lesson's last save (plus a little slack), so repeated reports cannot add
 * more study time than really went by. ?5 is now, ?8 the reported seconds.
 */
const CREDIT = (updatedAt: string) => `MIN(?8, MAX(0, CAST((?5 - ${updatedAt}) / 1000 AS INTEGER) + 5))`;

/** Saves lesson progress to the student's account (all devices), and the day's study time. */
export const POST = api(async (req: Request) => {
  assertSameOrigin(req);
  const user = await currentUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  if (!memoryRateLimit(`progress:${user.id}`, 120, 60_000)) return NextResponse.json({ ok: false }, { status: 429 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 });
  const { lessonId, completed, positionSeconds, durationSeconds } = parsed.data;
  const lesson = await lessonAccess(user, lessonId);
  if (!lesson) return NextResponse.json({ ok: false }, { status: 404 });
  // A quiz is complete when the student passes it (api/learn/quiz), not by marking it.
  if (completed !== undefined && lesson.activity === "quiz") return NextResponse.json({ ok: false, error: "quiz" }, { status: 409 });
  const watched = Math.min(parsed.data.watchedSeconds ?? 0, MAX_WATCH_STEP);
  const now = Date.now();
  const completedAt = completed === undefined ? null : completed ? now : -1;
  // One round trip. The day's study time runs first, reading the lesson's previous save:
  // its credit and whether this report completes the lesson for the first time. Both
  // statements run in one transaction, so two reports cannot count a completion twice.
  const previous = `(SELECT p.updated_at FROM lesson_progress p WHERE p.user_id = ?1 AND p.lesson_id = ?2)`;
  await batch([
    ...(watched || completed === true
      ? [
          stmt(
            `INSERT INTO study_days (user_id, course_id, day, seconds, completed)
             SELECT ?1, ?3, ?4, s, c FROM (
               SELECT COALESCE(${CREDIT(previous)}, ?8) AS s,
                      CASE WHEN ?6 = 1 AND NOT EXISTS (SELECT 1 FROM lesson_progress p WHERE p.user_id = ?1 AND p.lesson_id = ?2 AND p.completed_at IS NOT NULL) THEN 1 ELSE 0 END AS c
             ) WHERE s > 0 OR c > 0
             ON CONFLICT (user_id, course_id, day) DO UPDATE SET seconds = seconds + excluded.seconds, completed = completed + excluded.completed`,
            user.id,
            lessonId,
            lesson.course_id,
            today(),
            now,
            completed === true ? 1 : 0,
            null,
            watched
          ),
        ]
      : []),
    stmt(
      `INSERT INTO lesson_progress (user_id, lesson_id, completed_at, position_seconds, updated_at, watched_seconds, duration_seconds, started_at) VALUES (?1, ?2, ?3, ?4, ?5, ?8, ?9, ?5)
       ON CONFLICT (user_id, lesson_id) DO UPDATE SET
         completed_at = CASE WHEN ?6 IS NULL THEN completed_at WHEN ?6 = -1 THEN NULL ELSE COALESCE(completed_at, ?6) END,
         position_seconds = COALESCE(?7, position_seconds),
         watched_seconds = watched_seconds + ${CREDIT("updated_at")},
         duration_seconds = COALESCE(?9, duration_seconds),
         started_at = COALESCE(started_at, ?5),
         updated_at = ?5`,
      user.id,
      lessonId,
      completedAt === -1 ? null : completedAt,
      positionSeconds ?? 0,
      now,
      completedAt,
      positionSeconds ?? null,
      watched,
      durationSeconds ?? null
    ),
  ]);
  return NextResponse.json({ ok: true });
});
