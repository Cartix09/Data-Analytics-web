import "server-only";
import { all, first, placeholders } from "./db";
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
  content: string;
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

const COURSE_COLS = `c.id, c.slug, c.status, c.content, c.instructor_id, c.price_minor, c.currency, (SELECT storage_key FROM media WHERE id = c.image_id AND bucket = 'public' AND status = 'ready') AS image_key`;
const MODULE_COLS = `id, course_id, slug, position, status, content, release_on, free, price_minor`;
const LESSON_COLS = `id, module_id, slug, position, type, status, minutes, video_media_id, video_url, video_provider, video_ref, video_delivery, content, activity, activity_data, preview`;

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

/** The access a person has to one course, or null when they have none. */
export async function courseAccess(user: SessionUser, course: CourseRow, modules: ModuleRow[]): Promise<Access | null> {
  if (isPreviewer(user, course)) {
    return { course, staff: true, unlocked: new Set(modules.filter((m) => m.status !== "archived").map((m) => m.id)), scheduled: new Set(), expiresOn: null };
  }
  if (user.role !== "student" || course.status !== "published") return null;
  const e = await first<{ id: string; full_access: number; expires_on: string | null }>(
    `SELECT id, full_access, expires_on FROM enrollments WHERE user_id = ? AND course_id = ? AND status = 'active' AND (expires_on IS NULL OR expires_on >= ?)`,
    user.id,
    course.id,
    today()
  );
  if (!e) return null;
  const published = modules.filter((m) => m.status === "published");
  let granted: Set<string>;
  if (e.full_access) granted = new Set(published.map((m) => m.id));
  else {
    const grants = await all<{ module_id: string }>(`SELECT module_id FROM enrollment_modules WHERE enrollment_id = ?`, e.id);
    const ids = new Set(grants.map((g) => g.module_id));
    granted = new Set(published.filter((m) => ids.has(m.id) || m.free).map((m) => m.id));
  }
  const unlocked = new Set<string>();
  const scheduled = new Set<string>();
  for (const m of published) if (granted.has(m.id)) (released(m) ? unlocked : scheduled).add(m.id);
  return { course, staff: false, unlocked, scheduled, expiresOn: e.expires_on };
}

const visibleModules = (modules: ModuleRow[], staff: boolean) => modules.filter((m) => (staff ? m.status !== "archived" : m.status === "published"));
const visibleLessons = (lessons: LessonRow[], staff: boolean) => lessons.filter((l) => (staff ? l.status !== "archived" : l.status === "published"));

async function modulesOf(courseIds: string[]) {
  if (!courseIds.length) return [];
  return all<ModuleRow>(`SELECT ${MODULE_COLS} FROM course_modules WHERE course_id IN (${placeholders(courseIds.length)}) ORDER BY position`, ...courseIds);
}
async function lessonsOf(moduleIds: string[]) {
  if (!moduleIds.length) return [];
  return all<LessonRow>(`SELECT ${LESSON_COLS} FROM lessons WHERE module_id IN (${placeholders(moduleIds.length)}) ORDER BY position`, ...moduleIds);
}

export interface ProgressRow {
  lesson_id: string;
  completed_at: number | null;
  position_seconds: number;
  duration_seconds: number | null;
  updated_at: number;
}
async function progressOf(userId: string, lessonIds: string[]) {
  const map = new Map<string, ProgressRow>();
  // D1 allows 100 bound parameters per query.
  for (let i = 0; i < lessonIds.length; i += 90) {
    const ids = lessonIds.slice(i, i + 90);
    const rows = await all<ProgressRow>(
      `SELECT lesson_id, completed_at, position_seconds, duration_seconds, updated_at FROM lesson_progress WHERE user_id = ? AND lesson_id IN (${placeholders(ids.length)})`,
      userId,
      ...ids
    );
    for (const r of rows) map.set(r.lesson_id, r);
  }
  return map;
}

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
}

type CourseContent = { title?: L<string>; outcome?: L<string> };
type ModuleContent = { title?: L<string>; summary?: L<string> };
type LessonContent = { title?: L<string>; body?: L<string>; summary?: L<string> };

async function buildCourses(user: SessionUser, courses: CourseRow[], locale: Locale): Promise<PortalCourse[]> {
  const modules = await modulesOf(courses.map((c) => c.id));
  const pending: { course: CourseRow; access: Access; mods: ModuleRow[] }[] = [];
  for (const course of courses) {
    const mods = modules.filter((m) => m.course_id === course.id);
    const access = await courseAccess(user, course, mods);
    if (access) pending.push({ course, access, mods: visibleModules(mods, access.staff) });
  }
  const lessons = await lessonsOf(pending.flatMap((p) => p.mods.map((m) => m.id)));
  const progress = await progressOf(user.id, lessons.map((l) => l.id));
  const result: PortalCourse[] = [];
  for (const { course, access, mods } of pending) {
    const c = parse<CourseContent>(course.content);
    const portalModules = mods.map((m): PortalModule => {
      const mc = parse<ModuleContent>(m.content);
      const open = access.unlocked.has(m.id);
      const state: ModuleState = open ? "open" : access.scheduled.has(m.id) ? "scheduled" : "locked";
      // Staff see everything but archived; students the published lessons, locked ones by title only.
      const ls = visibleLessons(lessons.filter((l) => l.module_id === m.id), access.staff);
      const list = ls.map((l): PortalLesson => {
        const lessonOpen = open || (!!l.preview && released(m) && m.status === "published");
        const p = lessonOpen ? progress.get(l.id) : undefined;
        return {
          id: l.id,
          slug: l.slug,
          title: tr(parse<LessonContent>(l.content).title, locale),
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
    const ids = new Set(portalModules.flatMap((m) => m.lessons.filter((l) => l.open).map((l) => l.id)));
    let lastActive: number | null = null;
    for (const id of ids) {
      const p = progress.get(id);
      if (p && (lastActive === null || p.updated_at > lastActive)) lastActive = p.updated_at;
    }
    result.push({
      id: course.id,
      slug: course.slug,
      title: tr(c.title, locale),
      summary: tr(c.outcome, locale),
      staff: access.staff,
      expiresOn: access.expiresOn,
      imageUrl: course.image_key ? publicMediaUrl(course.image_key) : null,
      currency: course.currency || "AZN",
      priceMinor: course.price_minor,
      modules: portalModules,
      lessonCount: portalModules.reduce((s, m) => s + m.total, 0),
      completedCount: portalModules.reduce((s, m) => s + m.completed, 0),
      lastActive,
    });
  }
  return result;
}

/** The courses on a person's portal dashboard. */
export async function portalCourses(user: SessionUser, locale: Locale): Promise<PortalCourse[]> {
  let courses: CourseRow[];
  if (user.role === "student") {
    courses = await all<CourseRow>(
      `SELECT ${COURSE_COLS} FROM courses c JOIN enrollments e ON e.course_id = c.id
        WHERE e.user_id = ? AND e.status = 'active' AND (e.expires_on IS NULL OR e.expires_on >= ?) AND c.status = 'published' ORDER BY c.position`,
      user.id,
      today()
    );
  } else if (user.role === "owner" || user.role === "admin") {
    courses = await all<CourseRow>(`SELECT ${COURSE_COLS} FROM courses c WHERE c.status <> 'archived' ORDER BY c.position`);
  } else if (user.role === "instructor") {
    courses = await all<CourseRow>(`SELECT ${COURSE_COLS} FROM courses c WHERE c.instructor_id = ? AND c.status <> 'archived' ORDER BY c.position`, user.id);
  } else courses = [];
  return buildCourses(user, courses, locale);
}

export async function portalCourse(user: SessionUser, slug: string, locale: Locale): Promise<PortalCourse | null> {
  const course = await first<CourseRow>(`SELECT ${COURSE_COLS} FROM courses c WHERE c.slug = ?`, slug);
  if (!course) return null;
  return (await buildCourses(user, [course], locale))[0] ?? null;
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
export async function resumeFor(user: SessionUser, course: PortalCourse): Promise<Resume | null> {
  const flat = openLessons(course);
  if (!flat.length) return null;
  const row = await first<{ lesson_id: string }>(
    `SELECT lesson_id FROM lesson_progress WHERE user_id = ? AND lesson_id IN (SELECT l.id FROM lessons l JOIN course_modules m ON m.id = l.module_id WHERE m.course_id = ?) ORDER BY updated_at DESC LIMIT 1`,
    user.id,
    course.id
  );
  const i = row ? flat.findIndex((x) => x.l.id === row.lesson_id) : -1;
  if (i < 0) {
    const firstOpen = flat.find((x) => !x.l.completed) ?? flat[0];
    return { course, module: firstOpen.m, lesson: firstOpen.l, upNext: false };
  }
  if (!flat[i].l.completed) return { course, module: flat[i].m, lesson: flat[i].l, upNext: false };
  const after = flat.slice(i + 1).find((x) => !x.l.completed) ?? flat.find((x) => !x.l.completed);
  return after ? { course, module: after.m, lesson: after.l, upNext: true } : { course, module: flat[i].m, lesson: flat[i].l, upNext: false };
}

/** The lesson the student was last working on across courses, for "Continue". */
export async function recentLesson(user: SessionUser, courses: PortalCourse[]): Promise<Resume | null> {
  const active = courses.filter((c) => c.lastActive !== null).sort((a, b) => (b.lastActive ?? 0) - (a.lastActive ?? 0))[0];
  return active ? resumeFor(user, active) : null;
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
  const course = await portalCourse(user, courseSlug, locale);
  if (!course) return null;
  const mod = course.modules.find((m) => m.slug === moduleSlug);
  if (!mod) return null;
  const summary = mod.lessons.find((l) => l.slug === lessonSlug);
  // Locked lessons are listed by title, so an unknown slug is simply not found.
  if (!summary) return null;
  if (!summary.open) return { locked: true, course, module: mod, lesson: summary };
  const row = await first<LessonRow>(`SELECT ${LESSON_COLS} FROM lessons WHERE id = ?`, summary.id);
  if (!row) return null;
  const content = parse<LessonContent>(row.content);
  const [resources, progress, captions, note] = await Promise.all([
    all<{ id: string; kind: "file" | "link"; title_en: string; title_az: string | null; url: string | null; filename: string | null; size: number | null; solution: number }>(
      `SELECT r.id, r.kind, r.title_en, r.title_az, r.url, r.solution, m.filename, m.size FROM lesson_resources r LEFT JOIN media m ON m.id = r.media_id WHERE r.lesson_id = ? ORDER BY r.position`,
      row.id
    ),
    first<{ position_seconds: number; revealed_at: number | null }>(`SELECT position_seconds, revealed_at FROM lesson_progress WHERE user_id = ? AND lesson_id = ?`, user.id, row.id),
    row.type === "video" ? all<{ id: string; lang: "en" | "az" }>(`SELECT id, lang FROM lesson_captions WHERE lesson_id = ? ORDER BY lang`, row.id) : Promise.resolve([]),
    first<{ body: string; updated_at: number }>(`SELECT body, updated_at FROM lesson_notes WHERE user_id = ? AND lesson_id = ?`, user.id, row.id),
  ]);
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
    activity: await activityFor(user, row, locale, revealed),
    resources: resources
      // Solution files appear once the student has chosen to see the solution.
      .filter((r) => !r.solution || revealed)
      .map((r) => ({ id: r.id, kind: r.kind, title: (locale === "az" && r.title_az) || r.title_en, url: r.kind === "link" ? r.url : null, filename: r.filename, size: r.size, solution: !!r.solution })),
    prev: prev ? { href: lessonHref(course, prev.m, prev.l), title: prev.l.title } : null,
    next: next ? { href: lessonHref(course, next.m, next.l), title: next.l.title, type: next.l.type } : null,
  };
}

async function activityFor(user: SessionUser, row: LessonRow, locale: Locale, revealed: boolean): Promise<LessonActivity> {
  if (row.activity === "quiz") {
    const quiz = parseQuiz(row.activity_data);
    const attempts = await all<{ score: number; total: number; passed: number; created_at: number; answers: string }>(
      `SELECT score, total, passed, created_at, answers FROM quiz_attempts WHERE user_id = ? AND lesson_id = ? ORDER BY created_at DESC LIMIT 10`,
      user.id,
      row.id
    );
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

export interface LessonAccessRow extends LessonRow {
  course_id: string;
  staff: boolean;
}

/**
 * The single check behind the video, caption, download, quiz, note and
 * progress endpoints: the lesson exists, is visible to this person, and is
 * open to them now (see the rules at the top of this file).
 */
export async function lessonAccess(user: SessionUser, lessonId: string): Promise<LessonAccessRow | null> {
  const lesson = await first<LessonRow & { course_id: string }>(
    `SELECT l.id, l.module_id, l.slug, l.position, l.type, l.status, l.minutes, l.video_media_id, l.video_url, l.video_provider, l.video_ref, l.video_delivery, l.content, l.activity, l.activity_data, l.preview, m.course_id
       FROM lessons l JOIN course_modules m ON m.id = l.module_id WHERE l.id = ?`,
    lessonId
  );
  if (!lesson) return null;
  const course = await first<CourseRow>(`SELECT ${COURSE_COLS} FROM courses c WHERE c.id = ?`, lesson.course_id);
  if (!course) return null;
  const modules = await all<ModuleRow>(`SELECT ${MODULE_COLS} FROM course_modules WHERE course_id = ?`, course.id);
  const access = await courseAccess(user, course, modules);
  if (!access) return null;
  const mod = modules.find((m) => m.id === lesson.module_id);
  if (!mod) return null;
  if (access.staff) return access.unlocked.has(mod.id) ? { ...lesson, staff: true } : null;
  if (lesson.status !== "published") return null;
  if (access.unlocked.has(mod.id)) return { ...lesson, staff: false };
  if (lesson.preview && mod.status === "published" && released(mod)) return { ...lesson, staff: false };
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
