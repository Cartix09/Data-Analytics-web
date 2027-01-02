import "server-only";
import { batch, first, stmt, type SqlValue } from "./db";
import type { SessionUser } from "./auth";
import { tr, type L } from "@/lib/content-merge";
import type { Locale } from "@/content/types";
import { toEmbed, type VideoProvider } from "@/lib/video";
import { publicMediaUrl } from "@/lib/cms/store";
import { parseExercise, parseQuiz, publicQuiz, type PublicQuiz, type QuizResult } from "@/lib/quiz";
import { grantStateFor } from "./drive";

/**
 * Who may open what in the learning portal. Every portal page, video,
 * caption, download, quiz, note and progress request goes through
 * courseAccess() and lessonAccess(), so the rule lives in one place:
 *
 *   student  - an active enrollment in a published course, not expired.
 *              A module opens when it is published, its release date has
 *              come, and it is either in the enrollment (full access or
 *              granted by staff) or marked free. A lesson opens when it is
 *              published and its module is open, or when it is a free
 *              preview in a published, released module of the course.
 *   staff    - owners and administrators see every course, instructors their
 *              own, including drafts and scheduled modules, to preview.
 *
 * The amount paid never decides access: only what staff record. Titles of
 * locked lessons are shown (to show what the course contains); their
 * content, video, files and answers are never sent.
 */

export type LessonType = "video" | "text" | "download" | "external";
/** What the student sees: the stored type, or the quiz or exercise it is. */
export type LessonKind = LessonType | "quiz" | "exercise";

interface CourseRow {
  id: string;
  slug: string;
  status: string;
  /** The title and outcome of the course content, read in SQL (the full content is not needed here). */
  title_json: string | null;
  outcome_json: string | null;
  instructor_id: string | null;
  image_key: string | null;
  price_minor: number | null;
  currency: string;
}
interface ModuleRow {
  id: string;
  course_id: string;
  slug: string;
  position: number;
  status: string;
  content: string;
  release_on: string | null;
  free: number;
  price_minor: number | null;
}
export interface LessonRow {
  id: string;
  module_id: string;
  slug: string;
  position: number;
  type: LessonType;
  status: string;
  minutes: number | null;
  video_media_id: string | null;
  video_url: string | null;
  video_provider: VideoProvider;
  video_ref: string | null;
  video_delivery: "embed" | "stream";
  content: string;
  activity: "quiz" | "exercise" | null;
  activity_data: string | null;
  preview: number;
}

/**
 * Lists need only a title, so it is read from the stored JSON in SQL:
 * a lesson's content holds the whole written lesson in two languages,
 * which a course page with hundreds of lessons must not load and parse.
 */
const jsonPart = (col: string, path: string, as: string) => `CASE WHEN json_valid(${col}) THEN json_extract(${col}, '${path}') END AS ${as}`;
const COURSE_COLS = `c.id, c.slug, c.status, ${jsonPart("c.content", "$.title", "title_json")}, ${jsonPart("c.content", "$.outcome", "outcome_json")}, c.instructor_id, c.price_minor, c.currency, (SELECT storage_key FROM media WHERE id = c.image_id AND bucket = 'public' AND status = 'ready') AS image_key`;
const MODULE_COLS = `id, course_id, slug, position, status, content, release_on, free, price_minor`;
const LESSON_COLS = `id, module_id, slug, position, type, status, minutes, video_media_id, video_url, video_provider, video_ref, video_delivery, content, activity, activity_data, preview`;
const LESSON_LIST_COLS = `l.id, l.module_id, l.slug, l.position, l.type, l.status, l.minutes, l.activity, l.preview, ${jsonPart("l.content", "$.title", "title_json")}, m.course_id`;

interface LessonListRow {
  id: string;
  module_id: string;
  course_id: string;
  slug: string;
  position: number;
  type: LessonType;
  status: string;
  minutes: number | null;
  activity: "quiz" | "exercise" | null;
  preview: number;
  title_json: string | null;
}
/** The student's enrollment in a course, joined onto the course row. */
interface CourseSel extends CourseRow {
  enrollment_id: string | null;
  full_access: number | null;
  expires_on: string | null;
}

const parse = <T>(s: string | null | undefined): T => {
  try {
    return (JSON.parse(s || "{}") ?? {}) as T;
  } catch {
    return {} as T;
  }
};

export const today = () => new Date().toISOString().slice(0, 10);
const released = (m: Pick<ModuleRow, "release_on">) => !m.release_on || m.release_on <= today();
export const kindOf = (l: Pick<LessonRow, "type" | "activity">): LessonKind => l.activity ?? l.type;

export interface Access {
  course: CourseRow;
  staff: boolean;
  /** Modules whose lessons this person may open now. */
  unlocked: Set<string>;
  /** Modules in the enrollment (or free) that open on a later date. */
  scheduled: Set<string>;
  expiresOn: string | null;
}

const isPreviewer = (user: SessionUser, course: Pick<CourseRow, "instructor_id">) => user.role === "owner" || user.role === "admin" || (user.role === "instructor" && course.instructor_id === user.id);

/**
 * The access a person has to one course, or null when they have none.
 * `course` carries the person's active, unexpired enrollment (joined in
 * SQL) and `grants` the modules staff granted in it.
 */
export function courseAccess(user: SessionUser, course: CourseSel, modules: ModuleRow[], grants: ReadonlySet<string> | undefined): Access | null {
  if (isPreviewer(user, course)) {
    return { course, staff: true, unlocked: new Set(modules.filter((m) => m.status !== "archived").map((m) => m.id)), scheduled: new Set(), expiresOn: null };
  }
  if (user.role !== "student" || course.status !== "published") return null;
  if (!course.enrollment_id) return null;
  const e = { full_access: course.full_access ?? 0, expires_on: course.expires_on };
  const published = modules.filter((m) => m.status === "published");
  let granted: Set<string>;
  if (e.full_access) granted = new Set(published.map((m) => m.id));
  else {
    const ids = grants ?? new Set<string>();
    granted = new Set(published.filter((m) => ids.has(m.id) || m.free).map((m) => m.id));
  }
  const unlocked = new Set<string>();
  const scheduled = new Set<string>();
  for (const m of published) if (granted.has(m.id)) (released(m) ? unlocked : scheduled).add(m.id);
  return { course, staff: false, unlocked, scheduled, expiresOn: e.expires_on };
}

const visibleModules = (modules: ModuleRow[], staff: boolean) => modules.filter((m) => (staff ? m.status !== "archived" : m.status === "published"));
const visibleLessons = <T extends { status: string }>(lessons: T[], staff: boolean) => lessons.filter((l) => (staff ? l.status !== "archived" : l.status === "published"));

export interface ProgressRow {
  lesson_id: string;
  completed_at: number | null;
  position_seconds: number;
  duration_seconds: number | null;
  updated_at: number;
  revealed_at: number | null;
}

/**
 * Which courses a portal view covers, as a subquery returning course ids,
 * so modules, lessons and progress load in one round trip without long
 * IN lists (D1 allows 100 bound parameters per query).
 */
interface Scope {
  sql: string;
  params: SqlValue[];
}
const ENROLLMENT_JOIN = `LEFT JOIN enrollments e ON e.course_id = c.id AND e.user_id = ? AND e.status = 'active' AND (e.expires_on IS NULL OR e.expires_on >= ?)`;

interface CourseData {
  courses: CourseSel[];
  modules: ModuleRow[];
  lessons: LessonListRow[];
  progress: Map<string, ProgressRow>;
  grants: Map<string, Set<string>>;
  /** Results of the extra statements, in order. */
  extra: D1Result[];
}

async function loadCourses(user: SessionUser, scope: Scope, extra: D1PreparedStatement[] = []): Promise<CourseData> {
  const student = user.role === "student";
  const statements = [
    stmt(`SELECT ${COURSE_COLS}, e.id AS enrollment_id, e.full_access, e.expires_on FROM courses c ${ENROLLMENT_JOIN} WHERE c.id IN (${scope.sql}) ORDER BY c.position`, user.id, today(), ...scope.params),
    stmt(`SELECT ${MODULE_COLS} FROM course_modules WHERE course_id IN (${scope.sql}) ORDER BY position`, ...scope.params),
    stmt(`SELECT ${LESSON_LIST_COLS} FROM lessons l JOIN course_modules m ON m.id = l.module_id WHERE m.course_id IN (${scope.sql}) ORDER BY l.position`, ...scope.params),
    // The person's own progress: a primary-key prefix read.
    stmt(`SELECT lesson_id, completed_at, position_seconds, duration_seconds, updated_at, revealed_at FROM lesson_progress WHERE user_id = ?`, user.id),
    ...(student ? [stmt(`SELECT em.enrollment_id, em.module_id FROM enrollment_modules em JOIN enrollments e ON e.id = em.enrollment_id WHERE e.user_id = ? AND e.full_access = 0`, user.id)] : []),
    ...extra,
  ];
  const res = await batch(statements);
  const rows = <T>(i: number) => (res[i]?.results ?? []) as T[];
  const grants = new Map<string, Set<string>>();
  if (student)
    for (const g of rows<{ enrollment_id: string; module_id: string }>(4)) {
      const set = grants.get(g.enrollment_id) ?? new Set<string>();
      set.add(g.module_id);
      grants.set(g.enrollment_id, set);
    }
  return {
    courses: rows<CourseSel>(0),
    modules: rows<ModuleRow>(1),
    lessons: rows<LessonListRow>(2),
    progress: new Map(rows<ProgressRow>(3).map((p) => [p.lesson_id, p])),
    grants,
    extra: res.slice(student ? 5 : 4),
  };
}

const groupBy = <T, K>(list: T[], key: (t: T) => K) => {
  const map = new Map<K, T[]>();
  for (const t of list) {
    const k = key(t);
    const g = map.get(k);
    if (g) g.push(t);
    else map.set(k, [t]);
  }
  return map;
};

/* ------------------------------------------------------------------ */
/* Portal views                                                        */
/* ------------------------------------------------------------------ */

export interface PortalLesson {
  id: string;
  slug: string;
  title: string;
  type: LessonKind;
  minutes: number | null;
  completed: boolean;
  draft: boolean;
  /** A free preview lesson. */
  preview: boolean;
  /** This person may open the lesson. Locked lessons carry their title only. */
  open: boolean;
  /** Where the student stopped in the video, in seconds. */
  position: number;
  duration: number | null;
}
export type ModuleState = "open" | "scheduled" | "locked";
export interface PortalModule {
  id: string;
  slug: string;
  title: string;
  summary: string;
  state: ModuleState;
  /** The module is open (state "open"). */
  unlocked: boolean;
  draft: boolean;
  releaseOn: string | null;
  free: boolean;
  priceMinor: number | null;
  lessons: PortalLesson[];
  /** Lessons counted in the student's progress: the open module's lessons. */
  total: number;
  completed: number;
  minutes: number;
}
export interface PortalCourse {
  id: string;
  slug: string;
  title: string;
  summary: string;
  staff: boolean;
  expiresOn: string | null;
  imageUrl: string | null;
  currency: string;
  priceMinor: number | null;
  modules: PortalModule[];
  lessonCount: number;
  completedCount: number;
  /** When the student last worked on this course (ms), or null. */
  lastActive: number | null;
  /** The lesson of this course the person last worked on, for "Continue". */
  lastLessonId: string | null;
}

type ModuleContent = { title?: L<string>; summary?: L<string> };
type LessonContent = { title?: L<string>; body?: L<string>; summary?: L<string> };

function buildCourses(user: SessionUser, data: CourseData, locale: Locale): PortalCourse[] {
  const { progress } = data;
  const modulesByCourse = groupBy(data.modules, (m) => m.course_id);
  const lessonsByModule = groupBy(data.lessons, (l) => l.module_id);
  const lessonsByCourse = groupBy(data.lessons, (l) => l.course_id);
  const result: PortalCourse[] = [];
  for (const course of data.courses) {
    const all = modulesByCourse.get(course.id) ?? [];
    const access = courseAccess(user, course, all, course.enrollment_id ? data.grants.get(course.enrollment_id) : undefined);
    if (!access) continue;
    const mods = visibleModules(all, access.staff);
    const portalModules = mods.map((m): PortalModule => {
      const mc = parse<ModuleContent>(m.content);
      const open = access.unlocked.has(m.id);
      const state: ModuleState = open ? "open" : access.scheduled.has(m.id) ? "scheduled" : "locked";
      // Staff see everything but archived; students the published lessons, locked ones by title only.
      const ls = visibleLessons(lessonsByModule.get(m.id) ?? [], access.staff);
      const list = ls.map((l): PortalLesson => {
        const lessonOpen = open || (!!l.preview && released(m) && m.status === "published");
        const p = lessonOpen ? progress.get(l.id) : undefined;
        return {
          id: l.id,
          slug: l.slug,
          title: tr(parse<L<string>>(l.title_json), locale),
          type: kindOf(l),
          minutes: l.minutes,
          completed: !!p?.completed_at,
          draft: l.status !== "published",
          preview: !!l.preview,
          open: lessonOpen,
          position: p?.position_seconds ?? 0,
          duration: p?.duration_seconds ?? null,
        };
      });
      const counted = open ? list : [];
      return {
        id: m.id,
        slug: m.slug,
        title: tr(mc.title, locale),
        summary: tr(mc.summary, locale),
        state,
        unlocked: open,
        draft: m.status !== "published",
        releaseOn: m.release_on,
        free: !!m.free,
        priceMinor: m.price_minor,
        lessons: list,
        total: counted.length,
        completed: counted.filter((l) => l.completed).length,
        minutes: list.reduce((s, l) => s + (l.minutes ?? 0), 0),
      };
    });
    let lastActive: number | null = null;
    for (const m of portalModules)
      for (const l of m.lessons) {
        const p = l.open ? progress.get(l.id) : undefined;
        if (p && (lastActive === null || p.updated_at > lastActive)) lastActive = p.updated_at;
      }
    // Any lesson of the course, as before: the resume point is then looked up among the open ones.
    let lastLessonId: string | null = null;
    let lastAt = -1;
    for (const l of lessonsByCourse.get(course.id) ?? []) {
      const p = progress.get(l.id);
      if (p && p.updated_at > lastAt) {
        lastAt = p.updated_at;
        lastLessonId = l.id;
      }
    }
    result.push({
      id: course.id,
      slug: course.slug,
      title: tr(parse<L<string>>(course.title_json), locale),
      summary: tr(parse<L<string>>(course.outcome_json), locale),
      staff: access.staff,
      expiresOn: access.expiresOn,
      imageUrl: course.image_key ? publicMediaUrl(course.image_key) : null,
      currency: course.currency || "AZN",
      priceMinor: course.price_minor,
      modules: portalModules,
      lessonCount: portalModules.reduce((s, m) => s + m.total, 0),
      completedCount: portalModules.reduce((s, m) => s + m.completed, 0),
      lastActive,
      lastLessonId,
    });
  }
  return result;
}

const dashboardScope = (user: SessionUser): Scope | null => {
  if (user.role === "student")
    return {
      sql: `SELECT e.course_id FROM enrollments e JOIN courses c ON c.id = e.course_id WHERE e.user_id = ? AND e.status = 'active' AND (e.expires_on IS NULL OR e.expires_on >= ?) AND c.status = 'published'`,
      params: [user.id, today()],
    };
  if (user.role === "owner" || user.role === "admin") return { sql: `SELECT id FROM courses WHERE status <> 'archived'`, params: [] };
  if (user.role === "instructor") return { sql: `SELECT id FROM courses WHERE instructor_id = ? AND status <> 'archived'`, params: [user.id] };
  return null;
};
const slugScope = (slug: string): Scope => ({ sql: `SELECT id FROM courses WHERE slug = ?`, params: [slug] });

/** The courses on a person's portal dashboard. */
export async function portalCourses(user: SessionUser, locale: Locale): Promise<PortalCourse[]> {
  const scope = dashboardScope(user);
  return scope ? buildCourses(user, await loadCourses(user, scope), locale) : [];
}

export async function portalCourse(user: SessionUser, slug: string, locale: Locale): Promise<PortalCourse | null> {
  return buildCourses(user, await loadCourses(user, slugScope(slug)), locale)[0] ?? null;
}

export interface Resume {
  course: PortalCourse;
  module: PortalModule;
  lesson: PortalLesson;
  /** The student finished the last lesson they opened; this is the one after it. */
  upNext: boolean;
}

const openLessons = (c: PortalCourse) => c.modules.flatMap((m) => m.lessons.filter((l) => l.open).map((l) => ({ m, l })));

/**
 * Where to continue a course: the lesson last worked on, or the next
 * unfinished one after it when it is complete; the first lesson when the
 * course is new.
 */
export function resumeFor(course: PortalCourse): Resume | null {
  const flat = openLessons(course);
  if (!flat.length) return null;
  const last = course.lastLessonId;
  const i = last ? flat.findIndex((x) => x.l.id === last) : -1;
  if (i < 0) {
    const firstOpen = flat.find((x) => !x.l.completed) ?? flat[0];
    return { course, module: firstOpen.m, lesson: firstOpen.l, upNext: false };
  }
  if (!flat[i].l.completed) return { course, module: flat[i].m, lesson: flat[i].l, upNext: false };
  const after = flat.slice(i + 1).find((x) => !x.l.completed) ?? flat.find((x) => !x.l.completed);
  return after ? { course, module: after.m, lesson: after.l, upNext: true } : { course, module: flat[i].m, lesson: flat[i].l, upNext: false };
}

/** The lesson the student was last working on across courses, for "Continue". */
export function recentLesson(courses: PortalCourse[]): Resume | null {
  const active = courses.filter((c) => c.lastActive !== null).sort((a, b) => (b.lastActive ?? 0) - (a.lastActive ?? 0))[0];
  return active ? resumeFor(active) : null;
}

export const lessonHref = (course: { slug: string }, module: { slug: string }, lesson: { slug: string }) => `/learn/${course.slug}/${module.slug}/${lesson.slug}`;

/* ------------------------------------------------------------------ */
/* Lessons, files and progress                                          */
/* ------------------------------------------------------------------ */

export interface LessonResource {
  id: string;
  kind: "file" | "link";
  title: string;
  url: string | null;
  filename: string | null;
  size: number | null;
  solution: boolean;
}

/**
 * What the lesson plays. A Drive file id or YouTube id is only ever sent to
 * people who passed the access check (lessonView runs it first).
 *   file  - the website's own player; the server streams the video from
 *           private storage or Google Drive after checking access.
 */
export type LessonVideo =
  | { kind: "none" }
  | { kind: "file"; source: "r2" | "gdrive" }
  | { kind: "gdrive"; fileId: string; googleEmail: string | null; requested: string | null; shareState: "pending" | "granted" | "revoke_pending" | null }
  | { kind: "youtube"; id: string }
  | { kind: "external"; url: string; embed: string | null };

export interface LessonActivity {
  quiz: { quiz: PublicQuiz; attempts: { score: number; total: number; passed: boolean; at: number }[]; last: QuizResult | null } | null;
  exercise: { revealed: boolean; solution: string } | null;
}

export interface LessonView {
  course: PortalCourse;
  module: PortalModule;
  lesson: PortalLesson & {
    body: string;
    summary: string;
    videoUrl: string | null;
    positionSeconds: number;
    video: LessonVideo;
    captions: { lang: "en" | "az"; src: string }[];
    note: string;
    noteUpdatedAt: number | null;
  };
  activity: LessonActivity;
  resources: LessonResource[];
  prev: { href: string; title: string } | null;
  next: { href: string; title: string; type: LessonKind } | null;
}

export type LessonLookup = LessonView | { locked: true; course: PortalCourse; module: PortalModule; lesson: PortalLesson | null } | null;

export async function lessonView(user: SessionUser, courseSlug: string, moduleSlug: string, lessonSlug: string, locale: Locale): Promise<LessonLookup> {
  // The lesson's own rows load in the same round trip as the course, by
  // slug. They are only used, and only sent, once the access check below
  // has passed.
  const lessonId = `(SELECT l.id FROM lessons l JOIN course_modules m ON m.id = l.module_id JOIN courses c ON c.id = m.course_id WHERE c.slug = ? AND m.slug = ? AND l.slug = ?)`;
  const slugs = [courseSlug, moduleSlug, lessonSlug];
  const data = await loadCourses(user, slugScope(courseSlug), [
    stmt(`SELECT ${LESSON_COLS} FROM lessons WHERE id = ${lessonId}`, ...slugs),
    stmt(`SELECT r.id, r.kind, r.title_en, r.title_az, r.url, r.solution, m.filename, m.size FROM lesson_resources r LEFT JOIN media m ON m.id = r.media_id WHERE r.lesson_id = ${lessonId} ORDER BY r.position`, ...slugs),
    stmt(`SELECT id, lang FROM lesson_captions WHERE lesson_id = ${lessonId} ORDER BY lang`, ...slugs),
    stmt(`SELECT body, updated_at FROM lesson_notes WHERE user_id = ? AND lesson_id = ${lessonId}`, user.id, ...slugs),
    stmt(`SELECT score, total, passed, created_at, answers FROM quiz_attempts WHERE user_id = ? AND lesson_id = ${lessonId} ORDER BY created_at DESC LIMIT 10`, user.id, ...slugs),
  ]);
  const course = buildCourses(user, data, locale)[0];
  if (!course) return null;
  const mod = course.modules.find((m) => m.slug === moduleSlug);
  if (!mod) return null;
  const summary = mod.lessons.find((l) => l.slug === lessonSlug);
  // Locked lessons are listed by title, so an unknown slug is simply not found.
  if (!summary) return null;
  if (!summary.open) return { locked: true, course, module: mod, lesson: summary };
  const [rowRes, resRes, capRes, noteRes, attemptRes] = data.extra;
  const row = (rowRes?.results?.[0] ?? null) as LessonRow | null;
  if (!row || row.id !== summary.id) return null;
  const content = parse<LessonContent>(row.content);
  const resources = (resRes?.results ?? []) as { id: string; kind: "file" | "link"; title_en: string; title_az: string | null; url: string | null; filename: string | null; size: number | null; solution: number }[];
  const captions = row.type === "video" ? ((capRes?.results ?? []) as { id: string; lang: "en" | "az" }[]) : [];
  const note = (noteRes?.results?.[0] ?? null) as { body: string; updated_at: number } | null;
  const progress = data.progress.get(row.id);
  const revealed = course.staff || !!progress?.revealed_at;
  const flat = openLessons(course);
  const i = flat.findIndex((x) => x.l.id === row.id);
  const prev = flat[i - 1];
  const next = flat[i + 1];
  return {
    course,
    module: mod,
    lesson: {
      ...summary,
      body: tr(content.body, locale),
      summary: tr(content.summary, locale),
      videoUrl: row.video_url,
      positionSeconds: progress?.position_seconds ?? 0,
      video: row.type === "video" ? await videoFor(user, row, course.staff) : { kind: "none" },
      captions: captions.map((c) => ({ lang: c.lang, src: `/api/learn/captions/${c.id}` })),
      note: note?.body ?? "",
      noteUpdatedAt: note?.updated_at ?? null,
    },
    activity: activityFor(row, locale, revealed, (attemptRes?.results ?? []) as QuizAttemptRow[]),
    resources: resources
      // Solution files appear once the student has chosen to see the solution.
      .filter((r) => !r.solution || revealed)
      .map((r) => ({ id: r.id, kind: r.kind, title: (locale === "az" && r.title_az) || r.title_en, url: r.kind === "link" ? r.url : null, filename: r.filename, size: r.size, solution: !!r.solution })),
    prev: prev ? { href: lessonHref(course, prev.m, prev.l), title: prev.l.title } : null,
    next: next ? { href: lessonHref(course, next.m, next.l), title: next.l.title, type: next.l.type } : null,
  };
}

type QuizAttemptRow = { score: number; total: number; passed: number; created_at: number; answers: string };

function activityFor(row: LessonRow, locale: Locale, revealed: boolean, attempts: QuizAttemptRow[]): LessonActivity {
  if (row.activity === "quiz") {
    const quiz = parseQuiz(row.activity_data);
    const lastStored = attempts[0] ? parse<{ result?: QuizResult }>(attempts[0].answers).result ?? null : null;
    return {
      quiz: { quiz: publicQuiz(quiz, locale), attempts: attempts.map((a) => ({ score: a.score, total: a.total, passed: !!a.passed, at: a.created_at })), last: lastStored },
      exercise: null,
    };
  }
  if (row.activity === "exercise") {
    const ex = parseExercise(row.activity_data);
    return { quiz: null, exercise: { revealed, solution: revealed ? tr(ex.solution, locale) : "" } };
  }
  return { quiz: null, exercise: null };
}

async function videoFor(user: SessionUser, row: LessonRow, staff: boolean): Promise<LessonVideo> {
  switch (row.video_provider) {
    case "r2":
      return row.video_media_id ? { kind: "file", source: "r2" } : { kind: "none" };
    case "gdrive": {
      if (!row.video_ref) return { kind: "none" };
      if (row.video_delivery === "stream") return { kind: "file", source: "gdrive" };
      if (staff) return { kind: "gdrive", fileId: row.video_ref, googleEmail: null, requested: null, shareState: null };
      const u = await first<{ email: string; google_email: string | null; google_email_requested: string | null }>(`SELECT email, google_email, google_email_requested FROM users WHERE id = ?`, user.id);
      return { kind: "gdrive", fileId: row.video_ref, googleEmail: u?.google_email || u?.email || null, requested: u?.google_email_requested ?? null, shareState: await grantStateFor(user.id, row.video_ref) };
    }
    case "youtube":
      return row.video_ref ? { kind: "youtube", id: row.video_ref } : { kind: "none" };
    case "external":
      return row.video_url ? { kind: "external", url: row.video_url, embed: toEmbed(row.video_url) } : { kind: "none" };
    default:
      // Lessons saved before video sources existed.
      if (row.video_media_id) return { kind: "file", source: "r2" };
      if (row.video_url) return { kind: "external", url: row.video_url, embed: toEmbed(row.video_url) };
      return { kind: "none" };
  }
}

export interface LessonAccessRow extends Omit<LessonRow, "content"> {
  course_id: string;
  staff: boolean;
}

/**
 * The single check behind the video, caption, download, quiz, note and
 * progress endpoints: the lesson exists, is visible to this person, and is
 * open to them now (see the rules at the top of this file). One query
 * reads the lesson, its module and course, and the person's enrollment
 * with the module grant; the rules are then the same as courseAccess().
 */
export async function lessonAccess(user: SessionUser, lessonId: string): Promise<LessonAccessRow | null> {
  return accessQuery(user, lessonId, false);
}

export interface VideoFile {
  storage_key: string;
  size: number;
  content_type: string;
}
/** lessonAccess() plus the lesson's uploaded video file (ready, in private storage), in the same query. */
export async function videoAccess(user: SessionUser, lessonId: string): Promise<(LessonAccessRow & { file: VideoFile | null }) | null> {
  return accessQuery(user, lessonId, true);
}

async function accessQuery(user: SessionUser, lessonId: string, withFile: false): Promise<LessonAccessRow | null>;
async function accessQuery(user: SessionUser, lessonId: string, withFile: true): Promise<(LessonAccessRow & { file: VideoFile | null }) | null>;
async function accessQuery(user: SessionUser, lessonId: string, withFile: boolean): Promise<(LessonAccessRow & { file?: VideoFile | null }) | null> {
  const r = await first<
    Omit<LessonRow, "content"> & {
      course_id: string;
      module_status: string;
      release_on: string | null;
      free: number;
      course_status: string;
      instructor_id: string | null;
      enrollment_id: string | null;
      full_access: number | null;
      granted: number;
      file_key?: string | null;
      file_size?: number | null;
      file_type?: string | null;
    }
  >(
    `SELECT l.id, l.module_id, l.slug, l.position, l.type, l.status, l.minutes, l.video_media_id, l.video_url, l.video_provider, l.video_ref, l.video_delivery, l.activity, l.activity_data, l.preview,
            m.course_id, m.status AS module_status, m.release_on, m.free, c.status AS course_status, c.instructor_id, e.id AS enrollment_id, e.full_access,
            CASE WHEN e.id IS NULL THEN 0 ELSE EXISTS (SELECT 1 FROM enrollment_modules em WHERE em.enrollment_id = e.id AND em.module_id = m.id) END AS granted
            ${withFile ? ", vf.storage_key AS file_key, vf.size AS file_size, vf.content_type AS file_type" : ""}
       FROM lessons l JOIN course_modules m ON m.id = l.module_id JOIN courses c ON c.id = m.course_id
       ${ENROLLMENT_JOIN}
       ${withFile ? "LEFT JOIN media vf ON vf.id = l.video_media_id AND vf.status = 'ready' AND vf.bucket = 'private'" : ""}
      WHERE l.id = ?`,
    user.id,
    today(),
    lessonId
  );
  if (!r) return null;
  const { module_status, release_on, free, course_status, instructor_id, enrollment_id, full_access, granted, file_key, file_size, file_type, ...rest } = r;
  const lesson = withFile ? { ...rest, file: file_key ? { storage_key: file_key, size: file_size ?? 0, content_type: file_type ?? "video/mp4" } : null } : rest;
  const mod = { status: module_status, release_on };
  if (isPreviewer(user, { instructor_id })) return module_status !== "archived" ? { ...lesson, staff: true } : null;
  if (user.role !== "student" || course_status !== "published" || !enrollment_id) return null;
  if (lesson.status !== "published" || mod.status !== "published" || !released(mod)) return null;
  // The module is open: in the enrollment (full access or granted) or free.
  if (full_access || granted || free) return { ...lesson, staff: false };
  // A free preview lesson in a published, released module of the course.
  if (lesson.preview) return { ...lesson, staff: false };
  return null;
}

/** A downloadable file of a lesson the person may open. Solution files only after the solution is shown. */
export async function resourceAccess(user: SessionUser, resourceId: string) {
  const r = await first<{ lesson_id: string; media_id: string | null; solution: number }>(`SELECT lesson_id, media_id, solution FROM lesson_resources WHERE id = ? AND kind = 'file'`, resourceId);
  if (!r?.media_id) return null;
  const lesson = await lessonAccess(user, r.lesson_id);
  if (!lesson) return null;
  if (r.solution && !lesson.staff) {
    const p = await first<{ revealed_at: number | null }>(`SELECT revealed_at FROM lesson_progress WHERE user_id = ? AND lesson_id = ?`, user.id, r.lesson_id);
    if (!p?.revealed_at) return null;
  }
  return r.media_id;
}
