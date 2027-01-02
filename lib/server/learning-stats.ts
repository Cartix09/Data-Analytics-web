import "server-only";
import { all } from "./db";
import { tr, type L } from "@/lib/content-merge";
import type { Locale } from "@/content/types";
import { parseQuiz } from "@/lib/quiz";
import { lessonHref, today, type PortalCourse } from "./learning";

/**
 * Study statistics, from the website's own database only (no third-party
 * tracking): the student's own activity on their dashboard, and the course
 * analytics for staff. Staff previews are not counted in course analytics.
 */

const DAY = 86_400_000;
const dayKey = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const parse = <T>(s: string | null | undefined): T => {
  try {
    return (JSON.parse(s || "{}") ?? {}) as T;
  } catch {
    return {} as T;
  }
};

/* ------------------------------------------------------------------ */
/* The student's own activity                                          */
/* ------------------------------------------------------------------ */

export interface StudyDay {
  day: string;
  seconds: number;
  completed: number;
}

/** Study time and completed lessons per day for the last `days` days, oldest first, including empty days. */
export async function studyActivity(userId: string, days = 28): Promise<StudyDay[]> {
  const from = dayKey(Date.now() - (days - 1) * DAY);
  const rows = await all<StudyDay>(`SELECT day, SUM(seconds) AS seconds, SUM(completed) AS completed FROM study_days WHERE user_id = ? AND day >= ? GROUP BY day`, userId, from);
  const byDay = new Map(rows.map((r) => [r.day, r]));
  return Array.from({ length: days }, (_, i) => {
    const d = dayKey(Date.now() - (days - 1 - i) * DAY);
    return byDay.get(d) ?? { day: d, seconds: 0, completed: 0 };
  });
}

/** Consecutive days with study up to today (or yesterday, when today has none yet). */
export function streak(days: StudyDay[]): number {
  let n = 0;
  let i = days.length - 1;
  if (i >= 0 && !active(days[i])) i--;
  for (; i >= 0 && active(days[i]); i--) n++;
  return n;
}
const active = (d: StudyDay) => d.seconds > 0 || d.completed > 0;

export interface QuizSummary {
  lessonId: string;
  title: string;
  course: string;
  href: string;
  best: number;
  total: number;
  passed: boolean;
  attempts: number;
  at: number;
}

/** The student's quizzes with their best result, most recent first, limited to lessons they can open. */
export async function quizSummaries(userId: string, courses: PortalCourse[], limit = 6): Promise<QuizSummary[]> {
  const open = new Map<string, { title: string; course: string; href: string }>();
  for (const c of courses) for (const m of c.modules) for (const l of m.lessons) if (l.open && l.type === "quiz") open.set(l.id, { title: l.title, course: c.title, href: lessonHref(c, m, l) });
  if (!open.size) return [];
  const rows = await all<{ lesson_id: string; best: number; total: number; passed: number; attempts: number; at: number }>(
    `SELECT lesson_id, MAX(score) AS best, MAX(total) AS total, MAX(passed) AS passed, COUNT(*) AS attempts, MAX(created_at) AS at FROM quiz_attempts WHERE user_id = ? GROUP BY lesson_id ORDER BY at DESC`,
    userId
  );
  return rows
    .filter((r) => open.has(r.lesson_id))
    .slice(0, limit)
    .map((r) => ({ lessonId: r.lesson_id, ...open.get(r.lesson_id)!, best: r.best, total: r.total, passed: !!r.passed, attempts: r.attempts, at: r.at }));
}

export interface NoteEntry {
  lessonId: string;
  lesson: string;
  module: string;
  course: string;
  href: string;
  body: string;
  updatedAt: number;
}

/** The student's notes on lessons they can still open, most recently edited first. */
export async function studentNotes(userId: string, courses: PortalCourse[]): Promise<NoteEntry[]> {
  const open = new Map<string, Omit<NoteEntry, "body" | "updatedAt" | "lessonId">>();
  for (const c of courses) for (const m of c.modules) for (const l of m.lessons) if (l.open) open.set(l.id, { lesson: l.title, module: m.title, course: c.title, href: lessonHref(c, m, l) });
  const rows = await all<{ lesson_id: string; body: string; updated_at: number }>(`SELECT lesson_id, body, updated_at FROM lesson_notes WHERE user_id = ? ORDER BY updated_at DESC LIMIT 500`, userId);
  return rows.filter((r) => open.has(r.lesson_id)).map((r) => ({ lessonId: r.lesson_id, ...open.get(r.lesson_id)!, body: r.body, updatedAt: r.updated_at }));
}

/** How many notes the dashboard counts: the same lessons as studentNotes, without reading the notes themselves. */
export async function studentNoteCount(userId: string, courses: PortalCourse[]): Promise<number> {
  const open = new Set<string>();
  for (const c of courses) for (const m of c.modules) for (const l of m.lessons) if (l.open) open.add(l.id);
  const rows = await all<{ lesson_id: string }>(`SELECT lesson_id FROM lesson_notes WHERE user_id = ? ORDER BY updated_at DESC LIMIT 500`, userId);
  return rows.reduce((n, r) => n + (open.has(r.lesson_id) ? 1 : 0), 0);
}

/* ------------------------------------------------------------------ */
/* Course analytics (staff)                                            */
/* ------------------------------------------------------------------ */

/** No activity for this many days, with lessons left, counts as stopped. */
export const STALLED_DAYS = 14;

export interface StudentProgress {
  userId: string;
  name: string;
  email: string;
  enrollmentStatus: "active" | "suspended" | "revoked";
  expired: boolean;
  fullAccess: boolean;
  modules: number;
  lessons: number;
  completed: number;
  percent: number;
  lastActive: number | null;
  minutes: number;
  quizAverage: number | null;
  stalled: boolean;
  enrolledAt: number;
}
export interface ModuleStat {
  id: string;
  title: string;
  position: number;
  lessons: number;
  /** Students with the module open. */
  students: number;
  /** Of those, students who completed every lesson. */
  finished: number;
  averagePercent: number;
  releaseOn: string | null;
  free: boolean;
  status: string;
}
export interface LessonStat {
  id: string;
  moduleId: string;
  title: string;
  kind: string;
  status: string;
  /** Students with the lesson open. */
  eligible: number;
  started: number;
  completed: number;
  /** Video lessons: how far students got, on average (percent of the video). */
  averageWatched: number | null;
  watchedMinutes: number;
}
export interface QuizStat {
  lessonId: string;
  title: string;
  attempts: number;
  students: number;
  passed: number;
  averageBest: number;
  /** The question answered wrongly most often, with its share of correct answers. */
  hardest: { prompt: string; correct: number } | null;
}
export interface CourseAnalytics {
  students: StudentProgress[];
  modules: ModuleStat[];
  lessons: LessonStat[];
  quizzes: QuizStat[];
  weeks: { week: string; active: number; minutes: number }[];
  totals: { enrolled: number; active7: number; averagePercent: number; stalled: number; completedCourse: number; minutes: number };
}

/**
 * The totals are grouped in SQL, so the Worker handles one row per student
 * and module (not one per lesson watched): a course with a thousand
 * students and hundreds of lessons stays well inside the CPU limit.
 */
export async function courseAnalytics(courseId: string, locale: Locale = "en"): Promise<CourseAnalytics> {
  const now = Date.now();
  const todayKey = today();
  const weeksBack = 12;
  const since = dayKey(now - weeksBack * 7 * DAY);
  const inCourse = `JOIN lessons l ON l.id = x.lesson_id JOIN course_modules m ON m.id = l.module_id JOIN users u ON u.id = x.user_id WHERE m.course_id = ? AND u.role = 'student'`;
  const [enrollments, grants, modules, lessons, byModule, byLesson, quizBest, quizQuestions, minutesRows, weekRowsRaw] = await Promise.all([
    all<{ id: string; user_id: string; status: "active" | "suspended" | "revoked"; full_access: number; expires_on: string | null; created_at: number; name: string; email: string }>(
      `SELECT e.id, e.user_id, e.status, e.full_access, e.expires_on, e.created_at, u.name, u.email FROM enrollments e JOIN users u ON u.id = e.user_id WHERE e.course_id = ? AND u.role = 'student' ORDER BY u.name, u.email`,
      courseId
    ),
    all<{ enrollment_id: string; module_id: string }>(`SELECT em.enrollment_id, em.module_id FROM enrollment_modules em JOIN enrollments e ON e.id = em.enrollment_id WHERE e.course_id = ?`, courseId),
    all<{ id: string; position: number; status: string; content: string; release_on: string | null; free: number }>(`SELECT id, position, status, content, release_on, free FROM course_modules WHERE course_id = ? AND status <> 'archived' ORDER BY position`, courseId),
    all<{ id: string; module_id: string; status: string; type: string; activity: string | null; title_json: string | null; activity_data: string | null; preview: number }>(
      `SELECT l.id, l.module_id, l.status, l.type, l.activity, CASE WHEN json_valid(l.content) THEN json_extract(l.content, '$.title') END AS title_json, CASE WHEN l.activity = 'quiz' THEN l.activity_data END AS activity_data, l.preview
         FROM lessons l JOIN course_modules m ON m.id = l.module_id WHERE m.course_id = ? AND l.status <> 'archived' ORDER BY m.position, l.position`,
      courseId
    ),
    // Per student and module: published lessons completed, and the latest activity on any lesson not archived.
    all<{ user_id: string; module_id: string; done: number; last: number | null }>(
      `SELECT x.user_id, l.module_id, SUM(CASE WHEN l.status = 'published' AND x.completed_at IS NOT NULL THEN 1 ELSE 0 END) AS done, MAX(CASE WHEN l.status <> 'archived' THEN x.updated_at END) AS last
         FROM lesson_progress x ${inCourse} GROUP BY x.user_id, l.module_id`,
      courseId
    ),
    // Per lesson: students who started and completed it, watched time, and how far videos got.
    all<{ lesson_id: string; started: number; completed: number; watched: number; reach: number | null; reach_n: number }>(
      `SELECT x.lesson_id, COUNT(*) AS started, SUM(CASE WHEN x.completed_at IS NOT NULL THEN 1 ELSE 0 END) AS completed, SUM(x.watched_seconds) AS watched,
              SUM(CASE WHEN x.duration_seconds > 0 THEN MIN(1.0, (CASE WHEN x.completed_at IS NOT NULL THEN x.duration_seconds ELSE x.position_seconds END) * 1.0 / x.duration_seconds) END) AS reach,
              SUM(CASE WHEN x.duration_seconds > 0 THEN 1 ELSE 0 END) AS reach_n
         FROM lesson_progress x ${inCourse} GROUP BY x.lesson_id`,
      courseId
    ),
    // Each student's best result per quiz, and whether any attempt passed.
    all<{ user_id: string; lesson_id: string; best: number; passed: number; attempts: number }>(
      `SELECT x.user_id, x.lesson_id, MAX(CASE WHEN x.total > 0 THEN x.score * 1.0 / x.total ELSE 0 END) AS best, MAX(x.passed) AS passed, COUNT(*) AS attempts
         FROM quiz_attempts x ${inCourse} GROUP BY x.user_id, x.lesson_id`,
      courseId
    ),
    // Answers per question, for the question answered wrongly most often.
    all<{ lesson_id: string; qid: string | null; n: number; ok: number }>(
      `SELECT x.lesson_id, json_extract(r.value, '$.id') AS qid, COUNT(*) AS n, SUM(CASE WHEN json_extract(r.value, '$.correct') THEN 1 ELSE 0 END) AS ok
         FROM quiz_attempts x JOIN lessons l ON l.id = x.lesson_id JOIN course_modules m ON m.id = l.module_id JOIN users u ON u.id = x.user_id,
              json_each(CASE WHEN json_valid(x.answers) THEN x.answers ELSE '{}' END, '$.result.results') r
        WHERE m.course_id = ? AND u.role = 'student' GROUP BY x.lesson_id, qid`,
      courseId
    ),
    all<{ user_id: string; seconds: number }>(`SELECT user_id, SUM(seconds) AS seconds FROM study_days WHERE course_id = ? AND day >= ? GROUP BY user_id`, courseId, since),
    // Weeks start on Monday (UTC).
    all<{ week: string; active: number; seconds: number }>(
      `SELECT date(day, '-6 days', 'weekday 1') AS week, COUNT(DISTINCT user_id) AS active, SUM(seconds) AS seconds FROM study_days WHERE course_id = ? AND day >= ? AND (seconds > 0 OR completed > 0) GROUP BY week`,
      courseId,
      since
    ),
  ]);

  const released = (m: { release_on: string | null }) => !m.release_on || m.release_on <= todayKey;
  const liveModules = modules.filter((m) => m.status === "published" && released(m));
  const liveLessons = lessons.filter((l) => l.status === "published");
  const lessonsByModule = new Map<string, typeof liveLessons>();
  for (const l of liveLessons) {
    const list = lessonsByModule.get(l.module_id);
    if (list) list.push(l);
    else lessonsByModule.set(l.module_id, [l]);
  }
  const grantsBy = new Map<string, Set<string>>();
  for (const g of grants) grantsBy.set(g.enrollment_id, (grantsBy.get(g.enrollment_id) ?? new Set()).add(g.module_id));
  const doneBy = new Map<string, Map<string, number>>();
  const lastBy = new Map<string, number>();
  for (const r of byModule) {
    const per = doneBy.get(r.user_id) ?? new Map<string, number>();
    per.set(r.module_id, r.done);
    doneBy.set(r.user_id, per);
    if (r.last !== null && r.last > (lastBy.get(r.user_id) ?? -1)) lastBy.set(r.user_id, r.last);
  }
  const minutesBy = new Map(minutesRows.map((r) => [r.user_id, r.seconds / 60]));
  const quizBy = new Map<string, number[]>();
  for (const q of quizBest) {
    const list = quizBy.get(q.user_id);
    if (list) list.push(q.best);
    else quizBy.set(q.user_id, [q.best]);
  }

  // Which modules each student can open now; lessons open with them, and free previews.
  const openFor = new Map<string, Set<string>>();
  const students: StudentProgress[] = enrollments.map((e) => {
    const expired = !!e.expires_on && e.expires_on < todayKey;
    const live = e.status === "active" && !expired;
    const mods = new Set(live ? liveModules.filter((m) => e.full_access || m.free || grantsBy.get(e.id)?.has(m.id)).map((m) => m.id) : []);
    openFor.set(e.user_id, mods);
    let counted = 0;
    let completed = 0;
    const done = doneBy.get(e.user_id);
    for (const m of mods) {
      counted += lessonsByModule.get(m)?.length ?? 0;
      completed += done?.get(m) ?? 0;
    }
    const last = lastBy.get(e.user_id) ?? null;
    const best = quizBy.get(e.user_id) ?? [];
    const percent = counted ? Math.round((completed / counted) * 100) : 0;
    const quiet = last === null ? now - e.created_at > 7 * DAY : now - last > STALLED_DAYS * DAY;
    return {
      userId: e.user_id,
      name: e.name,
      email: e.email,
      enrollmentStatus: e.status,
      expired,
      fullAccess: !!e.full_access,
      modules: mods.size,
      lessons: counted,
      completed,
      percent,
      lastActive: last,
      minutes: Math.round(minutesBy.get(e.user_id) ?? 0),
      quizAverage: best.length ? Math.round((best.reduce((s, v) => s + v, 0) / best.length) * 100) : null,
      stalled: live && counted > 0 && completed < counted && quiet,
      enrolledAt: e.created_at,
    };
  });
  const liveStudents = students.filter((s) => s.enrollmentStatus === "active" && !s.expired);

  const liveIds = new Set(liveModules.map((m) => m.id));
  const withAccessBy = new Map<string, number>();
  const moduleStats: ModuleStat[] = modules.map((m) => {
    const ls = lessonsByModule.get(m.id) ?? [];
    const withAccess = liveStudents.filter((s) => openFor.get(s.userId)?.has(m.id));
    withAccessBy.set(m.id, withAccess.length);
    const pct = withAccess.map((s) => (ls.length ? (doneBy.get(s.userId)?.get(m.id) ?? 0) / ls.length : 0));
    return {
      id: m.id,
      title: tr(parse<{ title?: L<string> }>(m.content).title, locale) || "Untitled module",
      position: m.position,
      lessons: ls.length,
      students: withAccess.length,
      finished: pct.filter((p) => ls.length && p >= 1).length,
      averagePercent: pct.length ? Math.round((pct.reduce((s, p) => s + p, 0) / pct.length) * 100) : 0,
      releaseOn: m.release_on,
      free: !!m.free,
      status: m.status,
    };
  });

  const lessonRows = new Map(byLesson.map((r) => [r.lesson_id, r]));
  const lessonStats: LessonStat[] = lessons.map((l) => {
    // Open to a student: a published lesson of a live module they have open, or a free preview in a live module.
    const eligible = l.status !== "published" || !liveIds.has(l.module_id) ? 0 : l.preview ? liveStudents.length : (withAccessBy.get(l.module_id) ?? 0);
    const r = lessonRows.get(l.id);
    const video = l.type === "video" && !l.activity;
    return {
      id: l.id,
      moduleId: l.module_id,
      title: tr(parse<L<string>>(l.title_json), locale) || "Untitled lesson",
      kind: l.activity ?? l.type,
      status: l.status,
      eligible,
      started: r?.started ?? 0,
      completed: r?.completed ?? 0,
      averageWatched: video && r?.reach_n ? Math.round(((r.reach ?? 0) / r.reach_n) * 100) : null,
      watchedMinutes: Math.round((r?.watched ?? 0) / 60),
    };
  });

  const quizRows = new Map<string, typeof quizBest>();
  for (const q of quizBest) quizRows.set(q.lesson_id, [...(quizRows.get(q.lesson_id) ?? []), q]);
  const questionRows = new Map<string, typeof quizQuestions>();
  for (const q of quizQuestions) questionRows.set(q.lesson_id, [...(questionRows.get(q.lesson_id) ?? []), q]);
  const quizzes: QuizStat[] = lessons
    .filter((l) => l.activity === "quiz")
    .map((l) => {
      const best = quizRows.get(l.id) ?? [];
      const right = new Map((questionRows.get(l.id) ?? []).filter((q) => q.qid).map((q) => [q.qid!, q]));
      const quiz = parseQuiz(l.activity_data);
      let hardest: QuizStat["hardest"] = null;
      for (const q of quiz.questions) {
        const x = right.get(q.id);
        if (!x?.n) continue;
        const share = Math.round((x.ok / x.n) * 100);
        if (!hardest || share < hardest.correct) hardest = { prompt: tr(q.prompt, locale), correct: share };
      }
      return {
        lessonId: l.id,
        title: tr(parse<L<string>>(l.title_json), locale) || "Untitled quiz",
        attempts: best.reduce((s, b) => s + b.attempts, 0),
        students: best.length,
        passed: best.filter((b) => b.passed).length,
        averageBest: best.length ? Math.round((best.reduce((s, b) => s + b.best, 0) / best.length) * 100) : 0,
        hardest: hardest && hardest.correct < 100 ? hardest : null,
      };
    });

  // Weeks start on Monday (UTC).
  const monday = (d: string) => {
    const t = new Date(`${d}T00:00:00Z`);
    return dayKey(t.getTime() - ((t.getUTCDay() + 6) % 7) * DAY);
  };
  const byWeek = new Map(weekRowsRaw.map((w) => [w.week, w]));
  const weeks = Array.from({ length: weeksBack }, (_, i) => monday(dayKey(now - (weeksBack - 1 - i) * 7 * DAY)));
  const weekRows = weeks.map((w) => ({ week: w, active: byWeek.get(w)?.active ?? 0, minutes: Math.round((byWeek.get(w)?.seconds ?? 0) / 60) }));
  const totalSeconds = minutesRows.reduce((s, r) => s + r.seconds, 0);

  return {
    students,
    modules: moduleStats,
    lessons: lessonStats,
    quizzes,
    weeks: weekRows,
    totals: {
      enrolled: liveStudents.length,
      active7: liveStudents.filter((s) => s.lastActive !== null && now - s.lastActive <= 7 * DAY).length,
      averagePercent: liveStudents.length ? Math.round(liveStudents.reduce((s, x) => s + x.percent, 0) / liveStudents.length) : 0,
      stalled: liveStudents.filter((s) => s.stalled).length,
      completedCourse: liveStudents.filter((s) => s.lessons > 0 && s.completed >= s.lessons).length,
      minutes: Math.round(totalSeconds / 60),
    },
  };
}
