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

export async function courseAnalytics(courseId: string, locale: Locale = "en"): Promise<CourseAnalytics> {
  const now = Date.now();
  const todayKey = today();
  const weeksBack = 12;
  const [enrollments, grants, modules, lessons, progress, attempts, days] = await Promise.all([
    all<{ id: string; user_id: string; status: "active" | "suspended" | "revoked"; full_access: number; expires_on: string | null; created_at: number; name: string; email: string }>(
      `SELECT e.id, e.user_id, e.status, e.full_access, e.expires_on, e.created_at, u.name, u.email FROM enrollments e JOIN users u ON u.id = e.user_id WHERE e.course_id = ? AND u.role = 'student' ORDER BY u.name, u.email`,
      courseId
    ),
    all<{ enrollment_id: string; module_id: string }>(`SELECT em.enrollment_id, em.module_id FROM enrollment_modules em JOIN enrollments e ON e.id = em.enrollment_id WHERE e.course_id = ?`, courseId),
    all<{ id: string; position: number; status: string; content: string; release_on: string | null; free: number }>(`SELECT id, position, status, content, release_on, free FROM course_modules WHERE course_id = ? AND status <> 'archived' ORDER BY position`, courseId),
    all<{ id: string; module_id: string; status: string; type: string; activity: string | null; content: string; activity_data: string | null; preview: number }>(
      `SELECT l.id, l.module_id, l.status, l.type, l.activity, l.content, l.activity_data, l.preview FROM lessons l JOIN course_modules m ON m.id = l.module_id WHERE m.course_id = ? AND l.status <> 'archived' ORDER BY m.position, l.position`,
      courseId
    ),
    all<{ user_id: string; lesson_id: string; completed_at: number | null; position_seconds: number; duration_seconds: number | null; watched_seconds: number; updated_at: number }>(
      `SELECT p.user_id, p.lesson_id, p.completed_at, p.position_seconds, p.duration_seconds, p.watched_seconds, p.updated_at
         FROM lesson_progress p JOIN lessons l ON l.id = p.lesson_id JOIN course_modules m ON m.id = l.module_id JOIN users u ON u.id = p.user_id
        WHERE m.course_id = ? AND u.role = 'student'`,
      courseId
    ),
    all<{ user_id: string; lesson_id: string; score: number; total: number; passed: number; answers: string; created_at: number }>(
      `SELECT a.user_id, a.lesson_id, a.score, a.total, a.passed, a.answers, a.created_at
         FROM quiz_attempts a JOIN lessons l ON l.id = a.lesson_id JOIN course_modules m ON m.id = l.module_id JOIN users u ON u.id = a.user_id
        WHERE m.course_id = ? AND u.role = 'student' ORDER BY a.created_at DESC LIMIT 3000`,
      courseId
    ),
    all<{ user_id: string; day: string; seconds: number; completed: number }>(`SELECT user_id, day, seconds, completed FROM study_days WHERE course_id = ? AND day >= ?`, courseId, dayKey(now - weeksBack * 7 * DAY)),
  ]);

  const released = (m: { release_on: string | null }) => !m.release_on || m.release_on <= todayKey;
  const liveModules = modules.filter((m) => m.status === "published" && released(m));
  const liveLessons = lessons.filter((l) => l.status === "published");
  const lessonsByModule = new Map<string, typeof liveLessons>();
  for (const l of liveLessons) lessonsByModule.set(l.module_id, [...(lessonsByModule.get(l.module_id) ?? []), l]);
  const grantsBy = new Map<string, Set<string>>();
  for (const g of grants) grantsBy.set(g.enrollment_id, (grantsBy.get(g.enrollment_id) ?? new Set()).add(g.module_id));
  const prog = new Map<string, (typeof progress)[number]>();
  for (const p of progress) prog.set(`${p.user_id}|${p.lesson_id}`, p);
  const minutesBy = new Map<string, number>();
  for (const d of days) minutesBy.set(d.user_id, (minutesBy.get(d.user_id) ?? 0) + d.seconds / 60);

  // Which lessons each student can open now: open modules' lessons, and free previews.
  const openFor = new Map<string, { modules: Set<string>; lessons: Set<string> }>();
  const students: StudentProgress[] = enrollments.map((e) => {
    const expired = !!e.expires_on && e.expires_on < todayKey;
    const live = e.status === "active" && !expired;
    const mods = new Set(live ? liveModules.filter((m) => e.full_access || m.free || grantsBy.get(e.id)?.has(m.id)).map((m) => m.id) : []);
    const ls = new Set<string>();
    if (live) for (const m of liveModules) for (const l of lessonsByModule.get(m.id) ?? []) if (mods.has(m.id) || l.preview) ls.add(l.id);
    openFor.set(e.user_id, { modules: mods, lessons: ls });
    const counted = [...mods].flatMap((m) => (lessonsByModule.get(m) ?? []).map((l) => l.id));
    const completed = counted.filter((id) => prog.get(`${e.user_id}|${id}`)?.completed_at).length;
    let last: number | null = null;
    for (const l of lessons) {
      const p = prog.get(`${e.user_id}|${l.id}`);
      if (p && (last === null || p.updated_at > last)) last = p.updated_at;
    }
    const mine = attempts.filter((a) => a.user_id === e.user_id);
    const best = new Map<string, number>();
    for (const a of mine) best.set(a.lesson_id, Math.max(best.get(a.lesson_id) ?? 0, a.total ? a.score / a.total : 0));
    const percent = counted.length ? Math.round((completed / counted.length) * 100) : 0;
    const quiet = last === null ? now - e.created_at > 7 * DAY : now - last > STALLED_DAYS * DAY;
    return {
      userId: e.user_id,
      name: e.name,
      email: e.email,
      enrollmentStatus: e.status,
      expired,
      fullAccess: !!e.full_access,
      modules: mods.size,
      lessons: counted.length,
      completed,
      percent,
      lastActive: last,
      minutes: Math.round(minutesBy.get(e.user_id) ?? 0),
      quizAverage: best.size ? Math.round(([...best.values()].reduce((s, v) => s + v, 0) / best.size) * 100) : null,
      stalled: live && counted.length > 0 && completed < counted.length && quiet,
      enrolledAt: e.created_at,
    };
  });
  const liveStudents = students.filter((s) => s.enrollmentStatus === "active" && !s.expired);

  const moduleStats: ModuleStat[] = modules.map((m) => {
    const ls = lessonsByModule.get(m.id) ?? [];
    const withAccess = liveStudents.filter((s) => openFor.get(s.userId)?.modules.has(m.id));
    const pct = withAccess.map((s) => (ls.length ? ls.filter((l) => prog.get(`${s.userId}|${l.id}`)?.completed_at).length / ls.length : 0));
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

  const lessonStats: LessonStat[] = lessons.map((l) => {
    const eligible = liveStudents.filter((s) => openFor.get(s.userId)?.lessons.has(l.id));
    const rows = progress.filter((p) => p.lesson_id === l.id);
    const video = l.type === "video" && !l.activity;
    const watched = video ? rows.filter((p) => p.duration_seconds).map((p) => Math.min(1, (p.completed_at ? p.duration_seconds! : p.position_seconds) / p.duration_seconds!)) : [];
    return {
      id: l.id,
      moduleId: l.module_id,
      title: tr(parse<{ title?: L<string> }>(l.content).title, locale) || "Untitled lesson",
      kind: l.activity ?? l.type,
      status: l.status,
      eligible: eligible.length,
      started: rows.length,
      completed: rows.filter((p) => p.completed_at).length,
      averageWatched: watched.length ? Math.round((watched.reduce((s, v) => s + v, 0) / watched.length) * 100) : null,
      watchedMinutes: Math.round(rows.reduce((s, p) => s + p.watched_seconds, 0) / 60),
    };
  });

  const quizzes: QuizStat[] = lessons
    .filter((l) => l.activity === "quiz")
    .map((l) => {
      const mine = attempts.filter((a) => a.lesson_id === l.id);
      const best = new Map<string, { score: number; total: number; passed: boolean }>();
      for (const a of mine) {
        const b = best.get(a.user_id);
        if (!b || a.score > b.score) best.set(a.user_id, { score: a.score, total: a.total, passed: !!a.passed || !!b?.passed });
        else if (a.passed) b.passed = true;
      }
      const quiz = parseQuiz(l.activity_data);
      const right = new Map<string, { ok: number; n: number }>();
      for (const a of mine) {
        const res = parse<{ result?: { results?: { id: string; correct: boolean }[] } }>(a.answers).result?.results ?? [];
        for (const r of res) {
          const x = right.get(r.id) ?? { ok: 0, n: 0 };
          x.n++;
          if (r.correct) x.ok++;
          right.set(r.id, x);
        }
      }
      let hardest: QuizStat["hardest"] = null;
      for (const q of quiz.questions) {
        const x = right.get(q.id);
        if (!x?.n) continue;
        const share = Math.round((x.ok / x.n) * 100);
        if (!hardest || share < hardest.correct) hardest = { prompt: tr(q.prompt, locale), correct: share };
      }
      const bests = [...best.values()];
      return {
        lessonId: l.id,
        title: tr(parse<{ title?: L<string> }>(l.content).title, locale) || "Untitled quiz",
        attempts: mine.length,
        students: best.size,
        passed: bests.filter((b) => b.passed).length,
        averageBest: bests.length ? Math.round((bests.reduce((s, b) => s + (b.total ? b.score / b.total : 0), 0) / bests.length) * 100) : 0,
        hardest: hardest && hardest.correct < 100 ? hardest : null,
      };
    });

  // Weeks start on Monday (UTC).
  const monday = (d: string) => {
    const t = new Date(`${d}T00:00:00Z`);
    return dayKey(t.getTime() - ((t.getUTCDay() + 6) % 7) * DAY);
  };
  const weeks = Array.from({ length: weeksBack }, (_, i) => monday(dayKey(now - (weeksBack - 1 - i) * 7 * DAY)));
  const weekRows = weeks.map((w) => {
    const inWeek = days.filter((d) => monday(d.day) === w && (d.seconds > 0 || d.completed > 0));
    return { week: w, active: new Set(inWeek.map((d) => d.user_id)).size, minutes: Math.round(inWeek.reduce((s, d) => s + d.seconds, 0) / 60) };
  });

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
      minutes: Math.round(days.reduce((s, d) => s + d.seconds, 0) / 60),
    },
  };
}
