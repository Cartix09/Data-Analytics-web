import "server-only";
import { all, first, titleOnly } from "./db";
import type { SessionUser } from "./auth";

export interface CourseRow {
  id: string;
  slug: string;
  status: "draft" | "published" | "archived";
  position: number;
  level: string;
  format: string;
  audience: string;
  category: string | null;
  featured: number;
  enrolling: number;
  /** 0: kept off the public courses page (migration 0003). */
  listed: number;
  instructor_id: string | null;
  image_id: string | null;
  content: string;
  created_at: number;
  updated_at: number;
  published_at: number | null;
  /** Full-course price for students' information (migration 0004); no payment is taken. */
  price_minor: number | null;
  currency: string;
}
export interface ModuleRow {
  id: string;
  course_id: string;
  slug: string;
  position: number;
  status: "draft" | "published" | "archived";
  content: string;
  /** Opens to students on this day (YYYY-MM-DD, UTC); null: as soon as it is published. */
  release_on: string | null;
  /** Open to every enrolled student of the course. */
  free: number;
  price_minor: number | null;
}
export interface LessonRow {
  id: string;
  module_id: string;
  slug: string;
  position: number;
  type: "video" | "text" | "download" | "external";
  status: "draft" | "published" | "archived";
  minutes: number | null;
  video_media_id: string | null;
  video_url: string | null;
  video_provider: "none" | "gdrive" | "youtube" | "r2" | "external";
  video_ref: string | null;
  content: string;
  updated_at: number;
  /** A written lesson can be a quiz or an exercise (migration 0004). */
  activity: "quiz" | "exercise" | null;
  activity_data: string | null;
  preview: number;
  video_delivery: "embed" | "stream";
}

export const parseJson = <T = Record<string, unknown>>(s: string | null | undefined): T => {
  try {
    return (JSON.parse(s || "{}") ?? {}) as T;
  } catch {
    return {} as T;
  }
};
export const enTitle = (content: string) => {
  const c = parseJson<{ title?: { en?: string; az?: string } }>(content);
  return c.title?.en?.trim() || c.title?.az?.trim() || "Untitled";
};

/** Courses this person may see in the admin panel. */
export async function listCourses(user: SessionUser) {
  const scope = user.role === "instructor" ? `WHERE c.instructor_id = ?` : "";
  // The list shows the title only: the course page content stays in the database.
  return all<Pick<CourseRow, "id" | "slug" | "status" | "position" | "content" | "updated_at" | "created_at" | "instructor_id"> & { modules: number; lessons: number; students: number; instructor: string | null }>(
    `SELECT c.id, c.slug, c.status, c.position, ${titleOnly("c.content")} AS content, c.updated_at, c.created_at, c.instructor_id,
       (SELECT COUNT(*) FROM course_modules m WHERE m.course_id = c.id AND m.status <> 'archived') AS modules,
       (SELECT COUNT(*) FROM lessons l JOIN course_modules m ON m.id = l.module_id WHERE m.course_id = c.id AND l.status <> 'archived') AS lessons,
       (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id AND e.status = 'active') AS students,
       (SELECT COALESCE(NULLIF(u.name, ''), u.email) FROM users u WHERE u.id = c.instructor_id) AS instructor
     FROM courses c ${scope} ORDER BY CASE c.status WHEN 'archived' THEN 1 ELSE 0 END, c.position, c.created_at`,
    ...(user.role === "instructor" ? [user.id] : [])
  );
}

export const getCourse = (id: string) => first<CourseRow>(`SELECT * FROM courses WHERE id = ?`, id);
const MODULE_COLS = `m.id, m.course_id, m.slug, m.position, m.status, m.content, m.release_on, m.free, m.price_minor`;
export const getModule = (id: string) => first<ModuleRow>(`SELECT ${MODULE_COLS} FROM course_modules m WHERE m.id = ?`, id);
export const getLesson = (id: string) =>
  first<LessonRow & { course_id: string }>(
    `SELECT l.id, l.module_id, l.slug, l.position, l.type, l.status, l.minutes, l.video_media_id, l.video_url, l.video_provider, l.video_ref, l.content, l.updated_at, l.activity, l.activity_data, l.preview, l.video_delivery, m.course_id FROM lessons l JOIN course_modules m ON m.id = l.module_id WHERE l.id = ?`,
    id
  );

export async function curriculum(courseId: string) {
  const modules = await all<ModuleRow & { grants: number }>(
    `SELECT ${MODULE_COLS}, (SELECT COUNT(*) FROM enrollment_modules g WHERE g.module_id = m.id) AS grants FROM course_modules m WHERE m.course_id = ? ORDER BY m.position`,
    courseId
  );
  // The list needs each lesson's title only: the written lesson (up to
  // 30,000 characters in each language) stays in the database.
  const lessons = modules.length
    ? await all<LessonRow & { resources: number }>(
        `SELECT l.id, l.module_id, l.slug, l.position, l.type, l.status, l.minutes, l.video_media_id, l.video_url, l.video_provider, l.video_ref,
                CASE WHEN json_valid(l.content) THEN json_object('title', json_extract(l.content, '$.title')) ELSE '{}' END AS content,
                l.updated_at, l.activity, l.preview, (SELECT COUNT(*) FROM lesson_resources r WHERE r.lesson_id = l.id) AS resources
           FROM lessons l WHERE l.module_id IN (SELECT id FROM course_modules WHERE course_id = ?) ORDER BY l.position`,
        courseId
      )
    : [];
  const byModule = new Map<string, typeof lessons>();
  for (const l of lessons) byModule.set(l.module_id, [...(byModule.get(l.module_id) ?? []), l]);
  return modules.map((m) => ({ ...m, lessons: byModule.get(m.id) ?? [] }));
}

/** How many modules a course has, for the tab label (the curriculum loads on its own tab). */
export async function moduleCount(courseId: string) {
  return (await first<{ n: number }>(`SELECT COUNT(*) AS n FROM course_modules WHERE course_id = ?`, courseId))?.n ?? 0;
}

export async function instructorOptions() {
  const rows = await all<{ id: string; name: string; email: string; role: string }>(`SELECT id, name, email, role FROM users WHERE role IN ('owner', 'admin', 'instructor') AND status <> 'suspended' ORDER BY name, email`);
  return rows.map((r) => ({ value: r.id, label: r.name ? `${r.name} (${r.email})` : r.email }));
}

export async function lessonResources(lessonId: string) {
  return all<{ id: string; kind: "file" | "link"; title_en: string; title_az: string | null; url: string | null; media_id: string | null; filename: string | null; size: number | null; position: number; solution: number }>(
    `SELECT r.id, r.kind, r.title_en, r.title_az, r.url, r.media_id, m.filename, m.size, r.position, r.solution FROM lesson_resources r LEFT JOIN media m ON m.id = r.media_id WHERE r.lesson_id = ? ORDER BY r.position`,
    lessonId
  );
}

export async function privateFiles(kind?: "video") {
  return all<{ id: string; filename: string; size: number; kind: string; created_at: number }>(
    `SELECT id, filename, size, kind, created_at FROM media WHERE bucket = 'private' AND status = 'ready' ${kind ? "AND kind = 'video'" : "AND kind <> 'video'"} ORDER BY created_at DESC LIMIT 300`
  );
}

/** A lesson's captions, one per language. */
export const lessonCaptions = (lessonId: string) =>
  all<{ id: string; lang: "en" | "az"; media_id: string; filename: string; size: number }>(
    `SELECT c.id, c.lang, c.media_id, m.filename, m.size FROM lesson_captions c JOIN media m ON m.id = c.media_id WHERE c.lesson_id = ? ORDER BY c.lang`,
    lessonId
  );

/** Caption files in the private library, to attach again. */
export const captionFiles = () =>
  all<{ id: string; filename: string; size: number }>(`SELECT id, filename, size FROM media WHERE bucket = 'private' AND status = 'ready' AND (filename LIKE '%.vtt' OR filename LIKE '%.srt') ORDER BY created_at DESC LIMIT 100`);
