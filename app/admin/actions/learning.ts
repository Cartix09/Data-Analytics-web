"use server";

import { requireCourse, requirePermission } from "@/lib/server/auth";
import { batch, first, stmt } from "@/lib/server/db";
import { newId } from "@/lib/server/crypto";
import { auditStmt } from "@/lib/server/audit";
import { ActionError, guarded, type ActionResult } from "@/lib/server/actions";
import { enTitle, getCourse, getLesson } from "@/lib/server/courses-admin";
import { getMedia, isCaptionFile } from "@/lib/server/media";
import { resyncDrive } from "@/lib/server/drive";
import { driveApiConnected, driveFileInfo, type DriveFileInfo } from "@/lib/server/drive-api";
import { parseExercise, parseQuiz, quizProblem } from "@/lib/quiz";
import { CURRENCIES, parsePrice } from "@/lib/learn-format";

/**
 * The learning platform's course settings: quizzes and exercises, free
 * previews, captions, how a Drive video reaches students, module release
 * dates, free modules and prices. Every action checks the permission and,
 * for instructors, that the course is theirs. Prices are shown to students
 * for information only: nothing here takes a payment or grants access.
 */

const bump = () => stmt(`UPDATE app_meta SET value = CAST(CAST(value AS INTEGER) + 1 AS TEXT) WHERE key = 'content_version'`);

async function lessonFor(lessonId: string) {
  const lesson = await getLesson(lessonId);
  if (!lesson) throw new ActionError("This lesson no longer exists.");
  const user = await requirePermission("courses.edit");
  await requireCourse(user, lesson.course_id);
  return { user, lesson };
}

/** The questions of a quiz, or the solution of an exercise. A draft quiz may be saved unfinished. */
export async function saveLessonActivity(lessonId: string, json: string): Promise<ActionResult<{ problem: string | null }>> {
  return guarded(async () => {
    const { user, lesson } = await lessonFor(lessonId);
    if (json.length > 400_000) throw new ActionError("Too much content to save at once.");
    if (lesson.activity === "quiz") {
      const quiz = parseQuiz(json);
      const problem = quizProblem(quiz);
      if (problem && lesson.status === "published") throw new ActionError(`Students can see this quiz, so it must be complete. ${problem}`);
      await batch([
        stmt(`UPDATE lessons SET activity_data = ? WHERE id = ?`, JSON.stringify(quiz), lessonId),
        auditStmt(user, { action: "lesson.quiz_saved", entityType: "lesson", entityId: lessonId, summary: `Saved the quiz of "${enTitle(lesson.content)}" (${quiz.questions.length} questions)` }),
      ]);
      return { ok: true, message: problem ? `Quiz saved. Before publishing: ${problem}` : "Quiz saved.", data: { problem } };
    }
    if (lesson.activity === "exercise") {
      const ex = parseExercise(json);
      await batch([
        stmt(`UPDATE lessons SET activity_data = ? WHERE id = ?`, JSON.stringify(ex), lessonId),
        auditStmt(user, { action: "lesson.solution_saved", entityType: "lesson", entityId: lessonId, summary: `Saved the solution of "${enTitle(lesson.content)}"` }),
      ]);
      return { ok: true, message: "Solution saved.", data: { problem: null } };
    }
    throw new ActionError("Change the lesson type to Quiz or Exercise first, and save the lesson.");
  });
}

/** A free preview: open to every enrolled student, also in modules they do not have. */
export async function setLessonPreview(lessonId: string, preview: boolean): Promise<ActionResult> {
  return guarded(async () => {
    const { user, lesson } = await lessonFor(lessonId);
    await batch([
      stmt(`UPDATE lessons SET preview = ? WHERE id = ?`, preview ? 1 : 0, lessonId),
      auditStmt(user, { action: preview ? "lesson.preview_on" : "lesson.preview_off", entityType: "lesson", entityId: lessonId, summary: `${preview ? "Made" : "Stopped"} "${enTitle(lesson.content)}" ${preview ? "a" : "being a"} free preview` }),
    ]);
    if (lesson.video_provider === "gdrive") await resyncDrive();
    return { ok: true, message: preview ? "Free preview on: every enrolled student can open this lesson." : "Free preview off." };
  });
}

/** A solution file stays hidden until the student chooses to see the solution. */
export async function setResourceSolution(resourceId: string, solution: boolean): Promise<ActionResult> {
  return guarded(async () => {
    const r = await first<{ lesson_id: string; title_en: string }>(`SELECT lesson_id, title_en FROM lesson_resources WHERE id = ?`, resourceId);
    if (!r) throw new ActionError("This file is no longer attached.");
    const { user } = await lessonFor(r.lesson_id);
    await batch([
      stmt(`UPDATE lesson_resources SET solution = ? WHERE id = ?`, solution ? 1 : 0, resourceId),
      auditStmt(user, { action: "lesson.resource_solution", entityType: "lesson", entityId: r.lesson_id, summary: `${solution ? "Marked" : "Unmarked"} "${r.title_en}" as a solution file` }),
    ]);
    return { ok: true, message: solution ? "Marked as a solution file: hidden until the student asks for the solution." : "Now shown with the other materials." };
  });
}

/** Captions in English or Azerbaijani from an uploaded .vtt or .srt file. One file per language. */
export async function setLessonCaption(lessonId: string, lang: "en" | "az", mediaId: string): Promise<ActionResult> {
  return guarded(async () => {
    const { user, lesson } = await lessonFor(lessonId);
    if (lang !== "en" && lang !== "az") throw new ActionError("Choose English or Azerbaijani.");
    const m = await getMedia(mediaId);
    if (!m || m.bucket !== "private" || m.status !== "ready" || !isCaptionFile(m.filename)) throw new ActionError("Upload a caption file (.vtt or .srt).");
    await batch([
      stmt(
        `INSERT INTO lesson_captions (id, lesson_id, lang, media_id, created_at) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT (lesson_id, lang) DO UPDATE SET media_id = excluded.media_id, created_at = excluded.created_at`,
        newId(), lessonId, lang, mediaId, Date.now()
      ),
      auditStmt(user, { action: "lesson.captions_set", entityType: "lesson", entityId: lessonId, summary: `Added ${lang === "az" ? "Azerbaijani" : "English"} captions to "${enTitle(lesson.content)}"` }),
    ]);
    return { ok: true, message: `${lang === "az" ? "Azerbaijani" : "English"} captions added.` };
  });
}

export async function removeLessonCaption(captionId: string): Promise<ActionResult> {
  return guarded(async () => {
    const c = await first<{ lesson_id: string; lang: string }>(`SELECT lesson_id, lang FROM lesson_captions WHERE id = ?`, captionId);
    if (!c) return { ok: true };
    const { user, lesson } = await lessonFor(c.lesson_id);
    await batch([
      stmt(`DELETE FROM lesson_captions WHERE id = ?`, captionId),
      auditStmt(user, { action: "lesson.captions_removed", entityType: "lesson", entityId: c.lesson_id, summary: `Removed ${c.lang === "az" ? "Azerbaijani" : "English"} captions from "${enTitle(lesson.content)}"` }),
    ]);
    return { ok: true, message: "Captions removed (the file stays in the library)." };
  });
}

/**
 * How a Google Drive video reaches students. "stream": through the website,
 * so students need no Google account and never see Drive. "embed": Drive's
 * own player, which needs each student's Google account to be shared on the file.
 */
export async function setVideoDelivery(lessonId: string, delivery: "stream" | "embed"): Promise<ActionResult> {
  return guarded(async () => {
    const { user, lesson } = await lessonFor(lessonId);
    if (delivery !== "stream" && delivery !== "embed") throw new ActionError("Choose how the video plays.");
    if (delivery === "stream" && !(await driveApiConnected())) throw new ActionError("Connect Google Drive on the Video sharing page first: the website streams the video with that connection.");
    await batch([
      stmt(`UPDATE lessons SET video_delivery = ? WHERE id = ?`, delivery, lessonId),
      auditStmt(user, { action: "lesson.video_delivery", entityType: "lesson", entityId: lessonId, summary: `"${enTitle(lesson.content)}" now plays ${delivery === "stream" ? "through the website" : "in the Google Drive player"}` }),
    ]);
    await resyncDrive();
    return {
      ok: true,
      message: delivery === "stream" ? "The video now plays in the website's player. Students no longer need access in Google Drive." : "The video now plays in the Google Drive player. Students need their Google account shared on the file.",
    };
  });
}

/** What the website can see of the lesson's Drive file: name, size, length and whether anyone with the link can open it. */
export async function checkDriveVideo(lessonId: string): Promise<ActionResult<DriveFileInfo>> {
  return guarded(async () => {
    const { lesson } = await lessonFor(lessonId);
    if (lesson.video_provider !== "gdrive" || !lesson.video_ref) throw new ActionError("Choose the Google Drive file first.");
    const r = await driveFileInfo(lesson.video_ref);
    if (!r.ok) throw new ActionError(r.error);
    if (!r.info.mimeType.startsWith("video/")) throw new ActionError(`This file is not a video (${r.info.mimeType || "unknown type"}).`);
    return { ok: true, data: r.info };
  });
}

/* ------------------------------------------------------------------ */
/* Courses: price                                                      */
/* ------------------------------------------------------------------ */

/** The full-course price students see beside modules they do not have. Information only: no payment is taken. */
export async function saveCoursePrice(courseId: string, price: string, currency: string): Promise<ActionResult> {
  return guarded(async () => {
    const user = await requirePermission("courses.edit");
    await requireCourse(user, courseId);
    const course = await getCourse(courseId);
    if (!course) throw new ActionError("This course no longer exists.");
    const minor = parsePrice(price);
    if (minor === undefined) throw new ActionError("Enter the price as a number, for example 390 or 390.50.", { price: "A number" });
    if (!CURRENCIES.includes(currency as (typeof CURRENCIES)[number])) throw new ActionError("Choose a currency.");
    await batch([
      stmt(`UPDATE courses SET price_minor = ?, currency = ? WHERE id = ?`, minor, currency, courseId),
      bump(),
      auditStmt(user, { action: "course.price", entityType: "course", entityId: courseId, summary: `Set the price of "${enTitle(course.content)}" to ${minor === null ? "none" : `${(minor / 100).toFixed(2)} ${currency}`}` }),
    ]);
    return { ok: true, message: minor === null ? "Price removed." : "Price saved." };
  });
}
