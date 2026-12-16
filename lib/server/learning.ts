import "server-only";
import { all, first, placeholders } from "./db";
import type { SessionUser } from "./auth";
import { tr, type L } from "@/lib/content-merge";
import type { Locale } from "@/content/types";
import { toEmbed, type VideoProvider } from "@/lib/video";
import { grantStateFor } from "./drive";

/**
 * Who may open what in the learning portal. Every portal page, video,
 * download and progress request goes through accessibleModules(), so the
 * rule lives in one place:
 *
 *   student  - an active enrollment in a published course, not expired, and
 *              either full access or the module explicitly granted;
 *              only published modules and lessons.
 *   staff    - owners and administrators see every course, instructors their
 *              own, including drafts, to preview what students will see.
 *
 * The amount paid never decides access: only the grants recorded by staff.
 */

export type LessonType = "video" | "text" | "download" | "external";

interface CourseRow {
  id: string;
  slug: string;
  status: string;
  content: string;
  instructor_id: string | null;
}
interface ModuleRow {
  id: string;
  course_id: string;
  slug: string;
  position: number;
  status: string;
  content: string;
}
interface LessonRow {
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
  content: string;
}

const parse = <T>(s: string | null | undefined): T => {
  try {
    return (JSON.parse(s || "{}") ?? {}) as T;
  } catch {
    return {} as T;
  }
};

const today = () => new Date().toISOString().slice(0, 10);

export interface Access {
  course: CourseRow;
  staff: boolean;
  /** Module ids this person may open. */
  unlocked: Set<string>;
  expiresOn: string | null;
}

const isPreviewer = (user: SessionUser, course: CourseRow) => user.role === "owner" || user.role === "admin" || (user.role === "instructor" && course.instructor_id === user.id);

/** The access a person has to one course, or null when they have none. */
export async function courseAccess(user: SessionUser, course: CourseRow, modules: ModuleRow[]): Promise<Access | null> {
  if (isPreviewer(user, course)) {
    return { course, staff: true, unlocked: new Set(modules.filter((m) => m.status !== "archived").map((m) => m.id)), expiresOn: null };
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
  let unlocked: Set<string>;
  if (e.full_access) unlocked = new Set(published.map((m) => m.id));
  else {
    const grants = await all<{ module_id: string }>(`SELECT module_id FROM enrollment_modules WHERE enrollment_id = ?`, e.id);
    const granted = new Set(grants.map((g) => g.module_id));
    unlocked = new Set(published.filter((m) => granted.has(m.id)).map((m) => m.id));
  }
  return { course, staff: false, unlocked, expiresOn: e.expires_on };
}

const visibleModules = (modules: ModuleRow[], staff: boolean) => modules.filter((m) => (staff ? m.status !== "archived" : m.status === "published"));
const visibleLessons = (lessons: LessonRow[], staff: boolean) => lessons.filter((l) => (staff ? l.status !== "archived" : l.status === "published"));

async function modulesOf(courseIds: string[]) {
  if (!courseIds.length) return [];
  return all<ModuleRow>(`SELECT id, course_id, slug, position, status, content FROM course_modules WHERE course_id IN (${placeholders(courseIds.length)}) ORDER BY position`, ...courseIds);
}
async function lessonsOf(moduleIds: string[]) {
  if (!moduleIds.length) return [];
  return all<LessonRow>(
    `SELECT id, module_id, slug, position, type, status, minutes, video_media_id, video_url, content FROM lessons WHERE module_id IN (${placeholders(moduleIds.length)}) ORDER BY position`,
    ...moduleIds
  );
}
async function completedSet(userId: string, lessonIds: string[]) {
  if (!lessonIds.length) return new Set<string>();
  const rows = await all<{ lesson_id: string }>(
    `SELECT lesson_id FROM lesson_progress WHERE user_id = ? AND completed_at IS NOT NULL AND lesson_id IN (${placeholders(lessonIds.length)})`,
    userId,
    ...lessonIds
  );
  return new Set(rows.map((r) => r.lesson_id));
}

/* ------------------------------------------------------------------ */
/* Portal views                                                        */
/* ------------------------------------------------------------------ */

export interface PortalLesson {
  id: string;
  slug: string;
  title: string;
  type: LessonType;
  minutes: number | null;
  completed: boolean;
  draft: boolean;
}
export interface PortalModule {
  id: string;
  slug: string;
  title: string;
  summary: string;
  unlocked: boolean;
  draft: boolean;
  /** Empty for locked modules: their lessons are never sent to the browser. */
  lessons: PortalLesson[];
}
export interface PortalCourse {
  id: string;
  slug: string;
  title: string;
  summary: string;
  staff: boolean;
  expiresOn: string | null;
  modules: PortalModule[];
  lessonCount: number;
  completedCount: number;
}

type CourseContent = { title?: L<string>; outcome?: L<string> };
type ModuleContent = { title?: L<string>; summary?: L<string> };
type LessonContent = { title?: L<string>; body?: L<string>; summary?: L<string> };

async function buildCourses(user: SessionUser, courses: CourseRow[], locale: Locale): Promise<PortalCourse[]> {
  const modules = await modulesOf(courses.map((c) => c.id));
  const result: PortalCourse[] = [];
  const pending: { course: CourseRow; access: Access; mods: ModuleRow[] }[] = [];
  for (const course of courses) {
    const mods = modules.filter((m) => m.course_id === course.id);
    const access = await courseAccess(user, course, mods);
    if (access) pending.push({ course, access, mods: visibleModules(mods, access.staff) });
  }
  const unlockedIds = pending.flatMap((p) => p.mods.filter((m) => p.access.unlocked.has(m.id)).map((m) => m.id));
  const lessons = await lessonsOf(unlockedIds);
  const done = await completedSet(user.id, lessons.map((l) => l.id));
  for (const { course, access, mods } of pending) {
    const c = parse<CourseContent>(course.content);
    const portalModules = mods.map((m) => {
      const mc = parse<ModuleContent>(m.content);
      const open = access.unlocked.has(m.id);
      const ls = open ? visibleLessons(lessons.filter((l) => l.module_id === m.id), access.staff) : [];
      return {
        id: m.id,
        slug: m.slug,
        title: tr(mc.title, locale),
        summary: tr(mc.summary, locale),
        unlocked: open,
        draft: m.status !== "published",
        lessons: ls.map((l) => ({ id: l.id, slug: l.slug, title: tr(parse<LessonContent>(l.content).title, locale), type: l.type, minutes: l.minutes, completed: done.has(l.id), draft: l.status !== "published" })),
      };
    });
    const all = portalModules.flatMap((m) => m.lessons);
    result.push({
      id: course.id,
      slug: course.slug,
      title: tr(c.title, locale),
      summary: tr(c.outcome, locale),
      staff: access.staff,
      expiresOn: access.expiresOn,
      modules: portalModules,
      lessonCount: all.length,
      completedCount: all.filter((l) => l.completed).length,
    });
  }
  return result;
}

/** The courses on a person's portal dashboard. */
export async function portalCourses(user: SessionUser, locale: Locale): Promise<PortalCourse[]> {
  let courses: CourseRow[];
  if (user.role === "student") {
    courses = await all<CourseRow>(
      `SELECT c.id, c.slug, c.status, c.content, c.instructor_id FROM courses c JOIN enrollments e ON e.course_id = c.id
        WHERE e.user_id = ? AND e.status = 'active' AND (e.expires_on IS NULL OR e.expires_on >= ?) AND c.status = 'published' ORDER BY c.position`,
      user.id,
      today()
    );
  } else if (user.role === "owner" || user.role === "admin") {
    courses = await all<CourseRow>(`SELECT id, slug, status, content, instructor_id FROM courses WHERE status <> 'archived' ORDER BY position`);
  } else if (user.role === "instructor") {
    courses = await all<CourseRow>(`SELECT id, slug, status, content, instructor_id FROM courses WHERE instructor_id = ? AND status <> 'archived' ORDER BY position`, user.id);
  } else courses = [];
  return buildCourses(user, courses, locale);
}

export async function portalCourse(user: SessionUser, slug: string, locale: Locale): Promise<PortalCourse | null> {
  const course = await first<CourseRow>(`SELECT id, slug, status, content, instructor_id FROM courses WHERE slug = ?`, slug);
  if (!course) return null;
  return (await buildCourses(user, [course], locale))[0] ?? null;
}

/** The lesson the student was last working on, for "Continue". */
export async function recentLesson(user: SessionUser, courses: PortalCourse[]) {
  const ids = courses.flatMap((c) => c.modules.flatMap((m) => m.lessons.map((l) => l.id)));
  if (!ids.length) return null;
  const row = await first<{ lesson_id: string }>(
    `SELECT lesson_id FROM lesson_progress WHERE user_id = ? AND lesson_id IN (${placeholders(ids.length)}) ORDER BY updated_at DESC LIMIT 1`,
    user.id,
    ...ids
  );
  if (!row) return null;
  for (const c of courses) for (const m of c.modules) for (const l of m.lessons) if (l.id === row.lesson_id) return { course: c, module: m, lesson: l };
  return null;
}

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
}

/**
 * What the lesson plays. A Drive file id or YouTube id is only ever sent to
 * people who passed the access check above (lessonView runs it first).
 */
export type LessonVideo =
  | { kind: "none" }
  | { kind: "r2" }
  | { kind: "gdrive"; fileId: string; googleEmail: string | null; requested: string | null; shareState: "pending" | "granted" | "revoke_pending" | null }
  | { kind: "youtube"; id: string }
  | { kind: "external"; url: string; embed: string | null };

export interface LessonView {
  course: PortalCourse;
  module: PortalModule;
  lesson: PortalLesson & { body: string; summary: string; videoUrl: string | null; hasPrivateVideo: boolean; positionSeconds: number; video: LessonVideo };
  resources: LessonResource[];
  prev: { href: string; title: string } | null;
  next: { href: string; title: string } | null;
}

export async function lessonView(user: SessionUser, courseSlug: string, moduleSlug: string, lessonSlug: string, locale: Locale): Promise<LessonView | "locked" | null> {
  const course = await portalCourse(user, courseSlug, locale);
  if (!course) return null;
  const mod = course.modules.find((m) => m.slug === moduleSlug);
  if (!mod) return null;
  if (!mod.unlocked) return "locked";
  const summary = mod.lessons.find((l) => l.slug === lessonSlug);
  if (!summary) return null;
  const row = await first<LessonRow>(`SELECT id, module_id, slug, position, type, status, minutes, video_media_id, video_url, video_provider, video_ref, content FROM lessons WHERE id = ?`, summary.id);
  if (!row) return null;
  const content = parse<LessonContent>(row.content);
  const resources = await all<{ id: string; kind: "file" | "link"; title_en: string; title_az: string | null; url: string | null; filename: string | null; size: number | null }>(
    `SELECT r.id, r.kind, r.title_en, r.title_az, r.url, m.filename, m.size FROM lesson_resources r LEFT JOIN media m ON m.id = r.media_id WHERE r.lesson_id = ? ORDER BY r.position`,
    row.id
  );
  const progress = await first<{ position_seconds: number }>(`SELECT position_seconds FROM lesson_progress WHERE user_id = ? AND lesson_id = ?`, user.id, row.id);
  const flat = course.modules.filter((m) => m.unlocked).flatMap((m) => m.lessons.map((l) => ({ m, l })));
  const i = flat.findIndex((x) => x.l.id === row.id);
  const link = (x: (typeof flat)[number] | undefined) => (x ? { href: `/learn/${course.slug}/${x.m.slug}/${x.l.slug}`, title: x.l.title } : null);
  return {
    course,
    module: mod,
    lesson: {
      ...summary,
      body: tr(content.body, locale),
      summary: tr(content.summary, locale),
      videoUrl: row.video_url,
      hasPrivateVideo: !!row.video_media_id,
      positionSeconds: progress?.position_seconds ?? 0,
      video: row.type === "video" ? await videoFor(user, row, course.staff) : { kind: "none" },
    },
    resources: resources.map((r) => ({ id: r.id, kind: r.kind, title: (locale === "az" && r.title_az) || r.title_en, url: r.kind === "link" ? r.url : null, filename: r.filename, size: r.size })),
    prev: link(flat[i - 1]),
    next: link(flat[i + 1]),
  };
}

async function videoFor(user: SessionUser, row: LessonRow, staff: boolean): Promise<LessonVideo> {
  switch (row.video_provider) {
    case "r2":
      return row.video_media_id ? { kind: "r2" } : { kind: "none" };
    case "gdrive": {
      if (!row.video_ref) return { kind: "none" };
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
      if (row.video_media_id) return { kind: "r2" };
      if (row.video_url) return { kind: "external", url: row.video_url, embed: toEmbed(row.video_url) };
      return { kind: "none" };
  }
}

/**
 * The single check behind the video, download and progress endpoints:
 * the lesson exists, is visible to this person, and sits in a module they may open.
 */
export async function lessonAccess(user: SessionUser, lessonId: string): Promise<LessonRow | null> {
  const lesson = await first<LessonRow & { course_id: string }>(
    `SELECT l.id, l.module_id, l.slug, l.position, l.type, l.status, l.minutes, l.video_media_id, l.video_url, l.video_provider, l.video_ref, l.content, m.course_id
       FROM lessons l JOIN course_modules m ON m.id = l.module_id WHERE l.id = ?`,
    lessonId
  );
  if (!lesson) return null;
  const course = await first<CourseRow>(`SELECT id, slug, status, content, instructor_id FROM courses WHERE id = ?`, lesson.course_id);
  if (!course) return null;
  const modules = await all<ModuleRow>(`SELECT id, course_id, slug, position, status, content FROM course_modules WHERE course_id = ?`, course.id);
  const access = await courseAccess(user, course, modules);
  if (!access || !access.unlocked.has(lesson.module_id)) return null;
  if (!access.staff && lesson.status !== "published") return null;
  return lesson;
}

export async function resourceAccess(user: SessionUser, resourceId: string) {
  const r = await first<{ lesson_id: string; media_id: string | null }>(`SELECT lesson_id, media_id FROM lesson_resources WHERE id = ? AND kind = 'file'`, resourceId);
  if (!r?.media_id) return null;
  if (!(await lessonAccess(user, r.lesson_id))) return null;
  return r.media_id;
}
