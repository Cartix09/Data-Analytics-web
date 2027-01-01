"use server";

import { redirect } from "next/navigation";
import { requireCourse, requirePermission, type SessionUser } from "@/lib/server/auth";
import { all, batch, first, run, stmt } from "@/lib/server/db";
import { newId } from "@/lib/server/crypto";
import { auditStmt } from "@/lib/server/audit";
import { ActionError, guarded, str, type ActionResult } from "@/lib/server/actions";
import { enTitle, getCourse, getLesson, getModule, parseJson } from "@/lib/server/courses-admin";
import { courseDef, isBootcampCourse, lessonDef, moduleDefFor, SLUG } from "@/lib/cms/course-schema";
import { validateSection } from "@/lib/cms/validate";
import { slugify } from "@/lib/cms/seed";
import { getMedia } from "@/lib/server/media";
import { resyncDrive } from "@/lib/server/drive";
import { parseDriveFileId, parseYouTubeId, VIDEO_PROVIDERS, type VideoProvider } from "@/lib/video";
import { moduleAccessProblem, parsePrice, type ModuleAccessInput } from "@/lib/learn-format";
import { parseQuiz, quizProblem } from "@/lib/quiz";

/** Lesson types offered in the editor. Quizzes and exercises are written lessons with an activity. */
const EDITOR_TYPES = ["video", "text", "download", "external", "quiz", "exercise"] as const;
const storedType = (t: string) => (t === "quiz" || t === "exercise" ? "text" : t);
const activityOf = (t: string) => (t === "quiz" || t === "exercise" ? t : null);

/**
 * Courses, modules, lessons and lesson files.
 *
 * updated_at on courses and lessons records the last save from the editor
 * and doubles as its conflict check (someone else saved meanwhile). Status
 * changes, moves and attachments do not touch it, so they never make an
 * open editor's next save look like a conflict. Every action checks the
 * permission and, for instructors, that the course is assigned to them.
 * Course and module changes bump content_version: the public course pages
 * update on the next request.
 */

type Obj = Record<string, unknown>;
const bump = () => stmt(`UPDATE app_meta SET value = CAST(CAST(value AS INTEGER) + 1 AS TEXT) WHERE key = 'content_version'`);
const nextPos = async (sql: string, ...p: string[]) => ((await first<{ n: number | null }>(sql, ...p))?.n ?? 0) + 10;

function parsePayload(json: string): Obj {
  if (json.length > 400_000) throw new ActionError("Too much content to save at once.");
  try {
    const v = JSON.parse(json);
    if (v && typeof v === "object" && !Array.isArray(v)) return v as Obj;
  } catch {}
  throw new ActionError("The changes could not be read. Reload and try again.");
}

async function forCourse(courseId: string, permission: "courses.edit" | "courses.publish" | "courses.create" = "courses.edit"): Promise<SessionUser> {
  const user = await requirePermission(permission);
  await requireCourse(user, courseId);
  return user;
}

async function uniqueSlug(base: string, exists: (s: string) => Promise<boolean>) {
  let slug = slugify(base);
  for (let i = 2; await exists(slug); i++) slug = `${slugify(base).slice(0, 55)}-${i}`;
  return slug;
}

/* ------------------------------------------------------------------ */
/* Courses                                                             */
/* ------------------------------------------------------------------ */

export async function createCourse(fd: FormData): Promise<ActionResult> {
  return guarded(async () => {
    const user = await requirePermission("courses.create");
    const titleEn = str(fd, "title_en");
    const titleAz = str(fd, "title_az");
    if (titleEn.length < 2) throw new ActionError("Enter the English course title.", { title_en: "Required." });
    const slug = await uniqueSlug(titleEn, async (s) => !!(await first(`SELECT 1 FROM courses WHERE slug = ?`, s)));
    const id = newId();
    const now = Date.now();
    await batch([
      stmt(
        `INSERT INTO courses (id, slug, status, position, content, instructor_id, created_at, updated_at) VALUES (?, ?, 'draft', ?, ?, ?, ?, ?)`,
        id,
        slug,
        await nextPos(`SELECT MAX(position) AS n FROM courses`),
        JSON.stringify({ title: { en: titleEn, az: titleAz } }),
        user.role === "instructor" ? user.id : null,
        now,
        now
      ),
      auditStmt(user, { action: "course.created", entityType: "course", entityId: id, summary: `Created course "${titleEn}"` }),
    ]);
    redirect(`/admin/courses/${id}?flash=created`);
  });
}

export async function saveCourse(courseId: string, json: string, since: number): Promise<ActionResult<{ savedAt: number }>> {
  return guarded(async () => {
    const user = await forCourse(courseId);
    const course = await getCourse(courseId);
    if (!course) throw new ActionError("This course no longer exists.");
    if (course.updated_at > since) throw new ActionError("Someone else saved this course after you opened it. Reload to see their changes; your edits are still on screen.");
    const data = parsePayload(json);
    const settings = (data.settings ?? {}) as Obj;
    const content = (data.content ?? {}) as Obj;
    const check = validateSection(courseDef([]), data);
    if (check.errors.length) return { ok: false, error: `Not saved: ${check.errors.length} ${check.errors.length === 1 ? "problem needs" : "problems need"} fixing.`, fields: Object.fromEntries(check.errors.map((e) => [e.path, e.message])) };
    const slug = String(settings.slug ?? "").trim();
    if (!SLUG.test(slug)) return { ok: false, error: "The web address may only contain lowercase letters, numbers and single hyphens.", fields: { "settings.slug": "Lowercase letters, numbers and hyphens only." } };
    if (isBootcampCourse(course.slug) && slug !== course.slug) return { ok: false, error: "This is the bootcamp course: the campaign page finds it by its web address, so it cannot change.", fields: { "settings.slug": "Fixed for the bootcamp course." } };
    const pick = <T extends string>(v: unknown, allowed: T[], fb: T) => (allowed.includes(v as T) ? (v as T) : fb);
    let instructorId = typeof settings.instructorId === "string" && settings.instructorId ? settings.instructorId : null;
    if (user.role === "instructor") instructorId = course.instructor_id; // instructors cannot reassign courses
    if (instructorId && !(await first(`SELECT 1 FROM users WHERE id = ? AND role IN ('owner', 'admin', 'instructor')`, instructorId))) instructorId = null;
    let imageId = typeof settings.imageId === "string" && settings.imageId ? settings.imageId : null;
    if (imageId) {
      const m = await getMedia(imageId);
      if (!m || m.bucket !== "public" || m.kind !== "image") imageId = null;
    }
    const now = Date.now();
    await batch([
      stmt(
        `UPDATE courses SET slug = ?, level = ?, format = ?, audience = ?, category = ?, featured = ?, enrolling = ?, listed = ?, instructor_id = ?, image_id = ?, content = ?, updated_at = ? WHERE id = ?`,
        slug,
        pick(settings.level, ["Beginner", "Intermediate", "Advanced"], "Beginner"),
        pick(settings.format, ["Cohort", "Self-paced", "Hybrid"], "Cohort"),
        pick(settings.audience, ["B2C", "B2B", "Both"], "Both"),
        String(settings.category ?? "").trim().slice(0, 60) || null,
        settings.featured === true ? 1 : 0,
        settings.enrolling === true ? 1 : 0,
        settings.listed === false ? 0 : 1,
        instructorId,
        imageId,
        JSON.stringify(content),
        now,
        courseId
      ),
      bump(),
      auditStmt(user, { action: "course.saved", entityType: "course", entityId: courseId, summary: `Saved course "${enTitle(JSON.stringify(content))}"` }),
    ]);
    return { ok: true, message: course.status === "published" ? "Saved. The live course page shows the change now." : "Saved. The course is still a draft.", data: { savedAt: now } };
  });
}

export async function setCourseStatus(courseId: string, status: "draft" | "published" | "archived"): Promise<ActionResult> {
  return guarded(async () => {
    const user = await forCourse(courseId, status === "published" ? "courses.publish" : "courses.edit");
    if (user.role === "instructor" && status === "published") throw new ActionError("Only an owner or administrator can publish a course.");
    const course = await getCourse(courseId);
    if (!course) throw new ActionError("This course no longer exists.");
    if (status === "published") {
      const c = parseJson<{ title?: { en?: string }; outcome?: { en?: string } }>(course.content);
      if (!c.title?.en?.trim() || !c.outcome?.en?.trim()) throw new ActionError("Add an English title and short description before publishing.");
    }
    const now = Date.now();
    await batch([
      // updated_at tracks editor saves only (it is the editor's conflict check), so status changes leave it alone.
      stmt(`UPDATE courses SET status = ?, published_at = CASE WHEN ? = 'published' THEN ? ELSE published_at END WHERE id = ?`, status, status, now, courseId),
      bump(),
      auditStmt(user, { action: `course.${status}`, entityType: "course", entityId: courseId, summary: `${status === "published" ? "Published" : status === "archived" ? "Archived" : "Unpublished"} course "${enTitle(course.content)}"` }),
    ]);
    await resyncDrive();
    return { ok: true, message: status === "published" ? "Published. The course is now on the website." : status === "archived" ? "Archived. Students keep any access they already have." : "Unpublished. The course is no longer on the website; enrolled students cannot open it." };
  });
}

export async function moveCourse(courseId: string, dir: -1 | 1): Promise<ActionResult> {
  return guarded(async () => {
    const user = await requirePermission("courses.publish");
    const list = await all<{ id: string; position: number }>(`SELECT id, position FROM courses WHERE status <> 'archived' ORDER BY position, created_at`);
    const i = list.findIndex((c) => c.id === courseId);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= list.length) return { ok: true };
    [list[i], list[j]] = [list[j], list[i]];
    await batch([...list.map((c, k) => stmt(`UPDATE courses SET position = ? WHERE id = ?`, (k + 1) * 10, c.id)), bump(), auditStmt(user, { action: "course.reordered", entityType: "course", entityId: courseId, summary: "Changed the course order" })]);
    return { ok: true };
  });
}

/** A complete copy as a new draft: modules and lessons as drafts, files shared (not duplicated in storage). */
export async function duplicateCourse(courseId: string): Promise<ActionResult> {
  return guarded(async () => {
    const user = await forCourse(courseId, "courses.create");
    const course = await getCourse(courseId);
    if (!course) throw new ActionError("This course no longer exists.");
    const id = newId();
    const now = Date.now();
    const content = parseJson<{ title?: { en?: string; az?: string } }>(course.content);
    content.title = { en: `${content.title?.en ?? "Course"} (copy)`, az: content.title?.az ? `${content.title.az} (surət)` : "" };
    const slug = await uniqueSlug(`${course.slug}-copy`, async (s) => !!(await first(`SELECT 1 FROM courses WHERE slug = ?`, s)));
    const modules = await all<{ id: string; slug: string; position: number; content: string; release_on: string | null; free: number; price_minor: number | null }>(`SELECT id, slug, position, content, release_on, free, price_minor FROM course_modules WHERE course_id = ? AND status <> 'archived'`, courseId);
    const statements = [
      stmt(
        `INSERT INTO courses (id, slug, status, position, level, format, audience, category, featured, enrolling, instructor_id, image_id, content, created_at, updated_at, price_minor, currency) VALUES (?, ?, 'draft', ?, ?, ?, ?, ?, 0, 0, ?, ?, ?, ?, ?, ?, ?)`,
        id, slug, course.position + 1, course.level, course.format, course.audience, course.category, course.instructor_id, course.image_id, JSON.stringify(content), now, now, course.price_minor, course.currency
      ),
    ];
    for (const m of modules) {
      const mid = newId();
      statements.push(stmt(`INSERT INTO course_modules (id, course_id, slug, position, status, content, release_on, free, price_minor, created_at, updated_at) VALUES (?, ?, ?, ?, 'draft', ?, ?, ?, ?, ?, ?)`, mid, id, m.slug, m.position, m.content, m.release_on, m.free, m.price_minor, now, now));
      const lessons = await all<{ id: string; slug: string; position: number; type: string; minutes: number | null; video_media_id: string | null; video_url: string | null; video_provider: string; video_ref: string | null; content: string; activity: string | null; activity_data: string | null; preview: number; video_delivery: string }>(
        `SELECT id, slug, position, type, minutes, video_media_id, video_url, video_provider, video_ref, content, activity, activity_data, preview, video_delivery FROM lessons WHERE module_id = ? AND status <> 'archived'`,
        m.id
      );
      for (const l of lessons) {
        const lid = newId();
        statements.push(
          stmt(
            `INSERT INTO lessons (id, module_id, slug, position, type, status, minutes, video_media_id, video_url, video_provider, video_ref, content, activity, activity_data, preview, video_delivery, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 'draft', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            lid, mid, l.slug, l.position, l.type, l.minutes, l.video_media_id, l.video_url, l.video_provider, l.video_ref, l.content, l.activity, l.activity_data, l.preview, l.video_delivery, now, now
          )
        );
        statements.push(stmt(`INSERT INTO lesson_captions (id, lesson_id, lang, media_id, created_at) SELECT lower(hex(randomblob(16))), ?, lang, media_id, ? FROM lesson_captions WHERE lesson_id = ?`, lid, now, l.id));
        statements.push(stmt(`INSERT INTO lesson_resources (id, lesson_id, position, kind, media_id, url, title_en, title_az, solution, created_at) SELECT lower(hex(randomblob(16))), ?, position, kind, media_id, url, title_en, title_az, solution, ? FROM lesson_resources WHERE lesson_id = ?`, lid, now, l.id));
      }
    }
    statements.push(auditStmt(user, { action: "course.duplicated", entityType: "course", entityId: id, summary: `Duplicated course "${enTitle(course.content)}"` }));
    await batch(statements);
    redirect(`/admin/courses/${id}?flash=duplicated`);
  });
}

/** Deletes a course only if nobody was ever enrolled; otherwise archive it. */
export async function deleteCourse(courseId: string): Promise<ActionResult> {
  return guarded(async () => {
    const user = await forCourse(courseId, "courses.publish");
    if (user.role === "instructor") throw new ActionError("Only an owner or administrator can delete a course.");
    const course = await getCourse(courseId);
    if (!course) throw new ActionError("This course no longer exists.");
    if (course.status === "published") throw new ActionError("Unpublish or archive the course before deleting it.");
    const enrolled = await first<{ n: number }>(`SELECT COUNT(*) AS n FROM enrollments WHERE course_id = ?`, courseId);
    if (enrolled?.n) throw new ActionError(`${enrolled.n} ${enrolled.n === 1 ? "student has" : "students have"} been enrolled in this course, so it cannot be deleted. Archive it instead.`);
    await batch([
      stmt(`DELETE FROM lessons WHERE module_id IN (SELECT id FROM course_modules WHERE course_id = ?)`, courseId),
      stmt(`DELETE FROM course_modules WHERE course_id = ?`, courseId),
      stmt(`DELETE FROM courses WHERE id = ?`, courseId),
      bump(),
      auditStmt(user, { action: "course.deleted", entityType: "course", entityId: courseId, summary: `Deleted course "${enTitle(course.content)}"` }),
    ]);
    redirect("/admin/courses?flash=deleted");
  });
}

/* ------------------------------------------------------------------ */
/* Modules                                                             */
/* ------------------------------------------------------------------ */

export async function saveModule(courseId: string, moduleId: string | null, json: string, slugInput: string, access?: ModuleAccessInput): Promise<ActionResult> {
  return guarded(async () => {
    const user = await forCourse(courseId);
    const data = parsePayload(json);
    const problem = access ? moduleAccessProblem(access) : null;
    if (problem) throw new ActionError(problem);
    const acc = access ? { releaseOn: access.releaseOn || null, free: access.free ? 1 : 0, price: parsePrice(access.price) ?? null } : null;
    const course = await getCourse(courseId);
    if (!course) throw new ActionError("This course no longer exists.");
    const check = validateSection(moduleDefFor(course.slug), data);
    if (check.errors.length) return { ok: false, error: check.errors[0] ? `${check.errors[0].label}: ${check.errors[0].message}` : "Check the fields.", fields: Object.fromEntries(check.errors.map((e) => [e.path, e.message])) };
    const title = ((data.title ?? {}) as { en?: string }).en ?? "module";
    const now = Date.now();
    if (moduleId) {
      const m = await getModule(moduleId);
      if (!m || m.course_id !== courseId) throw new ActionError("This module no longer exists.");
      const slug = slugInput.trim() || m.slug;
      if (!SLUG.test(slug)) throw new ActionError("The module web address may only contain lowercase letters, numbers and hyphens.");
      await batch([
        stmt(`UPDATE course_modules SET content = ?, slug = ?, updated_at = ? WHERE id = ?`, JSON.stringify(data), slug, now, moduleId),
        ...(acc ? [stmt(`UPDATE course_modules SET release_on = ?, free = ?, price_minor = ? WHERE id = ?`, acc.releaseOn, acc.free, acc.price, moduleId)] : []),
        bump(),
        auditStmt(user, { action: "module.saved", entityType: "module", entityId: moduleId, summary: `Saved module "${title}"${acc?.free ? " (free)" : ""}${acc?.releaseOn ? `, opens ${acc.releaseOn}` : ""}` }),
      ]);
      // A free module or a new release date changes who may open its Drive videos.
      if (acc && (acc.free !== m.free || acc.releaseOn !== m.release_on)) await resyncDrive();
      return { ok: true, message: "Module saved." };
    }
    const id = newId();
    const slug = await uniqueSlug(slugInput || title, async (s) => !!(await first(`SELECT 1 FROM course_modules WHERE course_id = ? AND slug = ?`, courseId, s)));
    await batch([
      stmt(
        `INSERT INTO course_modules (id, course_id, slug, position, status, content, release_on, free, price_minor, created_at, updated_at) VALUES (?, ?, ?, ?, 'draft', ?, ?, ?, ?, ?, ?)`,
        id, courseId, slug, await nextPos(`SELECT MAX(position) AS n FROM course_modules WHERE course_id = ?`, courseId), JSON.stringify(data), acc?.releaseOn ?? null, acc?.free ?? 0, acc?.price ?? null, now, now
      ),
      // A draft module can already be announced on /bootcamp.
      bump(),
      auditStmt(user, { action: "module.created", entityType: "module", entityId: id, summary: `Added module "${title}"` }),
    ]);
    return { ok: true, message: "Module added as a draft. Publish it when its lessons are ready." };
  });
}

export async function setModuleStatus(moduleId: string, status: "draft" | "published" | "archived"): Promise<ActionResult> {
  return guarded(async () => {
    const m = await getModule(moduleId);
    if (!m) throw new ActionError("This module no longer exists.");
    const user = await forCourse(m.course_id);
    await batch([
      stmt(`UPDATE course_modules SET status = ? WHERE id = ?`, status, moduleId),
      bump(),
      auditStmt(user, { action: `module.${status}`, entityType: "module", entityId: moduleId, summary: `${status === "published" ? "Published" : status === "archived" ? "Archived" : "Unpublished"} module "${enTitle(m.content)}"` }),
    ]);
    await resyncDrive();
    return { ok: true, message: status === "published" ? "Module published: students with access can open it." : status === "archived" ? "Module archived: hidden from students and the curriculum." : "Module unpublished: hidden from students and the curriculum." };
  });
}

export async function moveModule(moduleId: string, dir: -1 | 1): Promise<ActionResult> {
  return guarded(async () => {
    const m = await getModule(moduleId);
    if (!m) throw new ActionError("This module no longer exists.");
    const user = await forCourse(m.course_id);
    const list = await all<{ id: string }>(`SELECT id FROM course_modules WHERE course_id = ? ORDER BY position`, m.course_id);
    const i = list.findIndex((x) => x.id === moduleId);
    const j = i + dir;
    if (j < 0 || j >= list.length) return { ok: true };
    [list[i], list[j]] = [list[j], list[i]];
    await batch([...list.map((x, k) => stmt(`UPDATE course_modules SET position = ? WHERE id = ?`, (k + 1) * 10, x.id)), bump(), auditStmt(user, { action: "module.reordered", entityType: "module", entityId: moduleId, summary: `Moved module "${enTitle(m.content)}"` })]);
    return { ok: true };
  });
}

export async function deleteModule(moduleId: string): Promise<ActionResult> {
  return guarded(async () => {
    const m = await getModule(moduleId);
    if (!m) throw new ActionError("This module no longer exists.");
    const user = await forCourse(m.course_id);
    const lessons = await first<{ n: number }>(`SELECT COUNT(*) AS n FROM lessons WHERE module_id = ?`, moduleId);
    if (lessons?.n) throw new ActionError("Move or delete its lessons first, or archive the module.");
    const grants = await first<{ n: number }>(`SELECT COUNT(*) AS n FROM enrollment_modules WHERE module_id = ?`, moduleId);
    if (grants?.n) throw new ActionError(`${grants.n} ${grants.n === 1 ? "student has" : "students have"} access to this module. Archive it instead.`);
    await batch([stmt(`DELETE FROM course_modules WHERE id = ?`, moduleId), bump(), auditStmt(user, { action: "module.deleted", entityType: "module", entityId: moduleId, summary: `Deleted module "${enTitle(m.content)}"` })]);
    return { ok: true, message: "Module deleted." };
  });
}

/* ------------------------------------------------------------------ */
/* Lessons                                                             */
/* ------------------------------------------------------------------ */

export async function createLesson(moduleId: string, fd: FormData): Promise<ActionResult> {
  return guarded(async () => {
    const m = await getModule(moduleId);
    if (!m) throw new ActionError("This module no longer exists.");
    const user = await forCourse(m.course_id);
    const title = str(fd, "title");
    const type = str(fd, "type");
    if (title.length < 2) throw new ActionError("Enter a lesson title.", { title: "Required." });
    if (!(EDITOR_TYPES as readonly string[]).includes(type)) throw new ActionError("Choose the lesson type.");
    const id = newId();
    const slug = await uniqueSlug(title, async (s) => !!(await first(`SELECT 1 FROM lessons WHERE module_id = ? AND slug = ?`, moduleId, s)));
    const now = Date.now();
    await batch([
      stmt(
        `INSERT INTO lessons (id, module_id, slug, position, type, status, content, activity, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 'draft', ?, ?, ?, ?)`,
        id, moduleId, slug, await nextPos(`SELECT MAX(position) AS n FROM lessons WHERE module_id = ?`, moduleId), storedType(type), JSON.stringify({ title: { en: title, az: "" } }), activityOf(type), now, now
      ),
      auditStmt(user, { action: "lesson.created", entityType: "lesson", entityId: id, summary: `Added lesson "${title}"` }),
    ]);
    redirect(`/admin/courses/${m.course_id}/lessons/${id}`);
  });
}

async function forLesson(lessonId: string) {
  const l = await getLesson(lessonId);
  if (!l) throw new ActionError("This lesson no longer exists.");
  const user = await forCourse(l.course_id);
  return { user, lesson: l };
}

export async function saveLesson(lessonId: string, json: string, meta: { slug: string; type: string; minutes: string; videoUrl: string }, since: number): Promise<ActionResult<{ savedAt: number }>> {
  return guarded(async () => {
    const { user, lesson } = await forLesson(lessonId);
    if (lesson.updated_at > since) throw new ActionError("Someone else saved this lesson after you opened it. Reload to see their changes; your edits are still on screen.");
    const data = parsePayload(json);
    const check = validateSection(lessonDef, data, { dashes: false });
    if (check.errors.length) return { ok: false, error: `${check.errors[0].label}: ${check.errors[0].message}`, fields: Object.fromEntries(check.errors.map((e) => [e.path, e.message])) };
    const slug = meta.slug.trim();
    if (!SLUG.test(slug)) throw new ActionError("The lesson web address may only contain lowercase letters, numbers and hyphens.");
    if (!(EDITOR_TYPES as readonly string[]).includes(meta.type)) throw new ActionError("Choose the lesson type.");
    if (lesson.status === "published" && activityOf(meta.type) === "quiz" && lesson.activity !== "quiz") throw new ActionError("Unpublish the lesson before turning it into a quiz, then add its questions.");
    const minutes = meta.minutes.trim() ? Math.round(Number(meta.minutes)) : null;
    if (minutes !== null && (!Number.isFinite(minutes) || minutes < 0 || minutes > 1000)) throw new ActionError("Duration must be a number of minutes.");
    const url = meta.videoUrl.trim();
    if (url && !/^https:\/\/[^\s]+$/.test(url)) throw new ActionError("Links must start with https://");
    if (meta.type === "external" && !url) throw new ActionError("An external lesson needs a link.");
    const now = Date.now();
    await batch([
      // The link field belongs to external lessons; a video lesson's source is set in the Video panel (setLessonVideoSource).
      // Switching away from a quiz or exercise keeps its questions or solution, so switching back restores them.
      stmt(
        `UPDATE lessons SET content = ?, slug = ?, type = ?, activity = ?, minutes = ?, video_url = CASE WHEN ? = 'external' THEN ? ELSE video_url END, updated_at = ? WHERE id = ?`,
        JSON.stringify(data), slug, storedType(meta.type), activityOf(meta.type), minutes, meta.type, url || null, now, lessonId
      ),
      auditStmt(user, { action: "lesson.saved", entityType: "lesson", entityId: lessonId, summary: `Saved lesson "${enTitle(JSON.stringify(data))}"` }),
    ]);
    return { ok: true, message: "Lesson saved.", data: { savedAt: now } };
  });
}

export async function setLessonStatus(lessonId: string, status: "draft" | "published" | "archived"): Promise<ActionResult> {
  return guarded(async () => {
    const { user, lesson } = await forLesson(lessonId);
    if (status === "published") {
      const c = parseJson<{ title?: { en?: string }; body?: { en?: string } }>(lesson.content);
      if (!c.title?.en?.trim()) throw new ActionError("Add an English title before publishing.");
      if (lesson.type === "video") {
        const ready =
          (lesson.video_provider === "gdrive" || lesson.video_provider === "youtube") ? !!lesson.video_ref : lesson.video_provider === "r2" ? !!lesson.video_media_id : lesson.video_provider === "external" ? !!lesson.video_url : false;
        if (!ready) throw new ActionError("Choose the video in the Video panel (Google Drive, YouTube, an upload or a player link) before publishing this video lesson.");
      }
      if (lesson.type === "external" && !lesson.video_url) throw new ActionError("Add the external link before publishing.");
      if (lesson.activity === "quiz") {
        const problem = quizProblem(parseQuiz(lesson.activity_data));
        if (problem) throw new ActionError(`Finish the quiz before publishing. ${problem}`);
      } else if (lesson.activity === "exercise") {
        if (!c.body?.en?.trim()) throw new ActionError("Write the exercise instructions (the lesson text) before publishing.");
      } else if (lesson.type === "text" && !c.body?.en?.trim()) throw new ActionError("Write the lesson text before publishing.");
      if (lesson.type === "download" && !(await first(`SELECT 1 FROM lesson_resources WHERE lesson_id = ?`, lessonId))) throw new ActionError("Attach at least one file before publishing this download lesson.");
    }
    await batch([
      stmt(`UPDATE lessons SET status = ? WHERE id = ?`, status, lessonId),
      auditStmt(user, { action: `lesson.${status}`, entityType: "lesson", entityId: lessonId, summary: `${status === "published" ? "Published" : status === "archived" ? "Archived" : "Unpublished"} lesson "${enTitle(lesson.content)}"` }),
    ]);
    if (lesson.video_provider === "gdrive") await resyncDrive();
    return { ok: true, message: status === "published" ? "Lesson published." : status === "archived" ? "Lesson archived." : "Lesson unpublished." };
  });
}

export async function moveLesson(lessonId: string, dir: -1 | 1): Promise<ActionResult> {
  return guarded(async () => {
    const { user, lesson } = await forLesson(lessonId);
    const list = await all<{ id: string }>(`SELECT id FROM lessons WHERE module_id = ? ORDER BY position`, lesson.module_id);
    const i = list.findIndex((x) => x.id === lessonId);
    const j = i + dir;
    if (j < 0 || j >= list.length) return { ok: true };
    [list[i], list[j]] = [list[j], list[i]];
    await batch([...list.map((x, k) => stmt(`UPDATE lessons SET position = ? WHERE id = ?`, (k + 1) * 10, x.id)), auditStmt(user, { action: "lesson.reordered", entityType: "lesson", entityId: lessonId, summary: `Moved lesson "${enTitle(lesson.content)}"` })]);
    return { ok: true };
  });
}

export async function moveLessonToModule(lessonId: string, moduleId: string): Promise<ActionResult> {
  return guarded(async () => {
    const { user, lesson } = await forLesson(lessonId);
    const target = await getModule(moduleId);
    if (!target || target.course_id !== lesson.course_id) throw new ActionError("Choose a module of the same course.");
    const slug = await uniqueSlug(lesson.slug, async (s) => !!(await first(`SELECT 1 FROM lessons WHERE module_id = ? AND slug = ? AND id <> ?`, moduleId, s, lessonId)));
    await batch([
      stmt(`UPDATE lessons SET module_id = ?, slug = ?, position = ? WHERE id = ?`, moduleId, slug, await nextPos(`SELECT MAX(position) AS n FROM lessons WHERE module_id = ?`, moduleId), lessonId),
      auditStmt(user, { action: "lesson.moved", entityType: "lesson", entityId: lessonId, summary: `Moved lesson "${enTitle(lesson.content)}" to module "${enTitle(target.content)}"` }),
    ]);
    if (lesson.video_provider === "gdrive") await resyncDrive();
    return { ok: true, message: `Moved to "${enTitle(target.content)}".` };
  });
}

export async function deleteLesson(lessonId: string): Promise<ActionResult> {
  return guarded(async () => {
    const { user, lesson } = await forLesson(lessonId);
    if (lesson.status === "published") throw new ActionError("Unpublish or archive the lesson before deleting it.");
    await batch([stmt(`DELETE FROM lessons WHERE id = ?`, lessonId), auditStmt(user, { action: "lesson.deleted", entityType: "lesson", entityId: lessonId, summary: `Deleted lesson "${enTitle(lesson.content)}"` })]);
    redirect(`/admin/courses/${lesson.course_id}?tab=curriculum&flash=lesson-deleted`);
  });
}

export async function setLessonVideo(lessonId: string, mediaId: string | null): Promise<ActionResult> {
  return guarded(async () => {
    const { user, lesson } = await forLesson(lessonId);
    if (mediaId) {
      const m = await getMedia(mediaId);
      if (!m || m.bucket !== "private" || m.kind !== "video" || m.status !== "ready") throw new ActionError("Choose a finished video upload from the private library.");
    }
    await batch([
      // Attaching an upload makes it the lesson's video; removing it leaves no video (other sources are kept).
      stmt(`UPDATE lessons SET video_media_id = ?, video_provider = CASE WHEN ? IS NOT NULL THEN 'r2' WHEN video_provider = 'r2' THEN 'none' ELSE video_provider END WHERE id = ?`, mediaId, mediaId, lessonId),
      auditStmt(user, { action: mediaId ? "lesson.video_set" : "lesson.video_removed", entityType: "lesson", entityId: lessonId, summary: `${mediaId ? "Attached a video to" : "Removed the video from"} "${enTitle(lesson.content)}"` }),
    ]);
    if (lesson.video_provider === "gdrive") await resyncDrive();
    return { ok: true, message: mediaId ? "Video attached." : "Video removed from the lesson (the file stays in the library)." };
  });
}

const PROVIDER_LABELS: Record<VideoProvider, string> = { none: "no video", gdrive: "Google Drive", youtube: "YouTube", r2: "private upload", external: "player link" };

/**
 * Chooses where a video lesson plays from. Google Drive and YouTube links
 * are reduced to their file or video id; other players keep the https link.
 * Sources not chosen are kept, so switching back needs no new upload.
 */
export async function setLessonVideoSource(lessonId: string, provider: VideoProvider, input: string): Promise<ActionResult> {
  return guarded(async () => {
    const { user, lesson } = await forLesson(lessonId);
    if (!VIDEO_PROVIDERS.includes(provider)) throw new ActionError("Choose where the video is stored.");
    let update: D1PreparedStatement;
    if (provider === "gdrive" || provider === "youtube") {
      const parsed = provider === "gdrive" ? parseDriveFileId(input) : parseYouTubeId(input);
      if (!parsed.ok) throw new ActionError(parsed.error, { video: parsed.error });
      update = stmt(`UPDATE lessons SET video_provider = ?, video_ref = ? WHERE id = ?`, provider, parsed.id, lessonId);
    } else if (provider === "external") {
      const url = input.trim();
      if (!/^https:\/\/[^\s]+$/.test(url) || url.length > 1000) throw new ActionError("Player links must start with https://", { video: "Must start with https://" });
      update = stmt(`UPDATE lessons SET video_provider = 'external', video_url = ? WHERE id = ?`, url, lessonId);
    } else if (provider === "r2") {
      if (!lesson.video_media_id) throw new ActionError("Upload the video first, or choose one from the library.");
      update = stmt(`UPDATE lessons SET video_provider = 'r2' WHERE id = ?`, lessonId);
    } else {
      if (lesson.status === "published" && lesson.type === "video") throw new ActionError("Unpublish the lesson before removing its video.");
      update = stmt(`UPDATE lessons SET video_provider = 'none' WHERE id = ?`, lessonId);
    }
    await batch([
      update,
      auditStmt(user, { action: "lesson.video_source", entityType: "lesson", entityId: lessonId, summary: `Set the video of "${enTitle(lesson.content)}" to ${PROVIDER_LABELS[provider]}` }),
    ]);
    if (provider === "gdrive" || lesson.video_provider === "gdrive") await resyncDrive();
    return { ok: true, message: provider === "none" ? "Video removed from the lesson." : `Video saved (${PROVIDER_LABELS[provider]}).` };
  });
}

export async function addLessonFile(lessonId: string, mediaId: string, titleEn: string, titleAz: string): Promise<ActionResult> {
  return guarded(async () => {
    const { user, lesson } = await forLesson(lessonId);
    const m = await getMedia(mediaId);
    if (!m || m.bucket !== "private" || m.status !== "ready") throw new ActionError("Choose a finished upload from the private library.");
    const pos = await nextPos(`SELECT MAX(position) AS n FROM lesson_resources WHERE lesson_id = ?`, lessonId);
    await batch([
      stmt(`INSERT INTO lesson_resources (id, lesson_id, position, kind, media_id, title_en, title_az, created_at) VALUES (?, ?, ?, 'file', ?, ?, ?, ?)`, newId(), lessonId, pos, mediaId, (titleEn || m.filename).slice(0, 140), titleAz.slice(0, 140) || null, Date.now()),
      auditStmt(user, { action: "lesson.file_added", entityType: "lesson", entityId: lessonId, summary: `Attached ${m.filename} to "${enTitle(lesson.content)}"` }),
    ]);
    return { ok: true, message: "File attached." };
  });
}

export async function addLessonLink(lessonId: string, fd: FormData): Promise<ActionResult> {
  return guarded(async () => {
    const { user, lesson } = await forLesson(lessonId);
    const url = str(fd, "url");
    const titleEn = str(fd, "title_en");
    if (!/^https:\/\/[^\s]+$/.test(url)) throw new ActionError("Links must start with https://", { url: "Use a full https:// link." });
    if (!titleEn) throw new ActionError("Give the link a title.", { title_en: "Required." });
    const pos = await nextPos(`SELECT MAX(position) AS n FROM lesson_resources WHERE lesson_id = ?`, lessonId);
    await batch([
      stmt(`INSERT INTO lesson_resources (id, lesson_id, position, kind, url, title_en, title_az, created_at) VALUES (?, ?, ?, 'link', ?, ?, ?, ?)`, newId(), lessonId, pos, url, titleEn.slice(0, 140), str(fd, "title_az").slice(0, 140) || null, Date.now()),
      auditStmt(user, { action: "lesson.link_added", entityType: "lesson", entityId: lessonId, summary: `Added a link to "${enTitle(lesson.content)}"` }),
    ]);
    return { ok: true, message: "Link added." };
  });
}

export async function removeResource(resourceId: string): Promise<ActionResult> {
  return guarded(async () => {
    const r = await first<{ lesson_id: string; title_en: string }>(`SELECT lesson_id, title_en FROM lesson_resources WHERE id = ?`, resourceId);
    if (!r) return { ok: true };
    const { user } = await forLesson(r.lesson_id);
    await batch([stmt(`DELETE FROM lesson_resources WHERE id = ?`, resourceId), auditStmt(user, { action: "lesson.resource_removed", entityType: "lesson", entityId: r.lesson_id, summary: `Removed "${r.title_en}" from a lesson` })]);
    return { ok: true, message: "Removed from the lesson (a file stays in the library)." };
  });
}

export async function moveResource(resourceId: string, dir: -1 | 1): Promise<ActionResult> {
  return guarded(async () => {
    const r = await first<{ lesson_id: string }>(`SELECT lesson_id FROM lesson_resources WHERE id = ?`, resourceId);
    if (!r) return { ok: true };
    await forLesson(r.lesson_id);
    const list = await all<{ id: string }>(`SELECT id FROM lesson_resources WHERE lesson_id = ? ORDER BY position`, r.lesson_id);
    const i = list.findIndex((x) => x.id === resourceId);
    const j = i + dir;
    if (j < 0 || j >= list.length) return { ok: true };
    [list[i], list[j]] = [list[j], list[i]];
    await batch(list.map((x, k) => stmt(`UPDATE lesson_resources SET position = ? WHERE id = ?`, (k + 1) * 10, x.id)));
    return { ok: true };
  });
}

export async function renameResource(resourceId: string, titleEn: string, titleAz: string): Promise<ActionResult> {
  return guarded(async () => {
    const r = await first<{ lesson_id: string }>(`SELECT lesson_id FROM lesson_resources WHERE id = ?`, resourceId);
    if (!r) throw new ActionError("This file is no longer attached.");
    await forLesson(r.lesson_id);
    if (!titleEn.trim()) throw new ActionError("The English title is required.");
    await run(`UPDATE lesson_resources SET title_en = ?, title_az = ? WHERE id = ?`, titleEn.trim().slice(0, 140), titleAz.trim().slice(0, 140) || null, resourceId);
    return { ok: true, message: "Renamed." };
  });
}
