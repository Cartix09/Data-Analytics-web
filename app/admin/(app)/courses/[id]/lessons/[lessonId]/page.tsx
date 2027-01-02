import type { Metadata } from "next";
import { cache } from "react";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { canManageCourse, requireStaffPage } from "@/lib/server/auth";
import { captionFiles, enTitle, getCourse, getLesson as readLesson, getModule, lessonCaptions, lessonResources, parseJson, privateFiles } from "@/lib/server/courses-admin";
import { acceptFor, getMedia } from "@/lib/server/media";
import { deleteLesson, setLessonStatus } from "@/app/admin/actions/courses";
import { LessonEditor } from "@/components/admin/courses/LessonEditor";
import { can } from "@/lib/auth/roles";
import { fileSharing } from "@/lib/server/drive";
import { driveApiStatus, explainStreamError, lastStreamError } from "@/lib/server/drive-api";
import { parseExercise, parseQuiz } from "@/lib/quiz";
import { ActionButton } from "@/components/admin/client";
import { Badge, LinkButton, PageHeader, statusTone } from "@/components/admin/ui";

// Read once for the title and the page in the same request.
const getLesson = cache(readLesson);

export async function generateMetadata({ params }: { params: Promise<{ lessonId: string }> }): Promise<Metadata> {
  const l = await getLesson((await params).lessonId);
  return { title: l ? enTitle(l.content) : "Lesson" };
}

export default async function LessonPage({ params }: { params: Promise<{ id: string; lessonId: string }> }) {
  const user = await requireStaffPage("courses.view");
  const { id, lessonId } = await params;
  const lesson = await getLesson(lessonId);
  if (!lesson || lesson.course_id !== id || !(await canManageCourse(user, id))) notFound();
  const [course, mod, resources, video, videos, files, captions, captionLibrary, streamError] = await Promise.all([
    getCourse(id),
    getModule(lesson.module_id),
    lessonResources(lessonId),
    lesson.video_media_id ? getMedia(lesson.video_media_id) : null,
    privateFiles("video"),
    privateFiles(),
    lessonCaptions(lessonId),
    captionFiles(),
    lastStreamError(),
  ]);
  if (!course || !mod) notFound();
  // The Picker belongs to the person who connected Drive: owners and administrators.
  const canPick = can(user.role, "students.manage");
  const api = await driveApiStatus();
  const title = enTitle(lesson.content);
  const videoExt = ".mp4,.m4v,.mov,.webm";
  return (
    <>
      <PageHeader
        crumbs={[
          { href: "/admin/courses", label: "Courses" },
          { href: `/admin/courses/${id}?tab=curriculum`, label: enTitle(course.content) },
        ]}
        title={
          <span className="inline-flex flex-wrap items-center gap-3">
            {title}
            <Badge tone={statusTone(lesson.status)}>{lesson.status === "published" ? "Published" : lesson.status === "archived" ? "Archived" : "Draft"}</Badge>
          </span>
        }
        description={`Module: ${enTitle(mod.content)}${mod.status !== "published" ? " (module not published yet)" : ""}`}
        actions={
          <>
            <LinkButton href={`/learn/${course.slug}/${mod.slug}/${lesson.slug}`} external size="sm">
              <ExternalLink className="h-3.5 w-3.5" aria-hidden /> Preview in portal
            </LinkButton>
            {lesson.status !== "published" ? (
              <ActionButton action={setLessonStatus.bind(null, lessonId, "published")} variant="primary">
                Publish lesson
              </ActionButton>
            ) : (
              <ActionButton action={setLessonStatus.bind(null, lessonId, "draft")} confirm={{ title: "Unpublish this lesson?", body: "Students no longer see it. Their progress on it is kept.", confirmLabel: "Unpublish" }}>
                Unpublish
              </ActionButton>
            )}
            {lesson.status !== "archived" && lesson.status !== "published" ? (
              <ActionButton action={setLessonStatus.bind(null, lessonId, "archived")}>Archive</ActionButton>
            ) : null}
            {lesson.status !== "published" ? (
              <ActionButton action={deleteLesson.bind(null, lessonId)} variant="danger" confirm={{ title: "Delete this lesson?", body: "The lesson, its material list and students' progress on it are deleted. Uploaded files stay in the media library.", confirmLabel: "Delete lesson", danger: true }}>
                Delete
              </ActionButton>
            ) : null}
          </>
        }
      />
      <LessonEditor
        lesson={{ id: lesson.id, slug: lesson.slug, type: lesson.type, minutes: lesson.minutes, videoUrl: lesson.video_url, updatedAt: lesson.updated_at, activity: lesson.activity, preview: !!lesson.preview, published: lesson.status === "published" }}
        activity={{ quiz: lesson.activity === "quiz" ? parseQuiz(lesson.activity_data) : null, exercise: lesson.activity === "exercise" ? parseExercise(lesson.activity_data) : null }}
        captions={{
          list: captions.map((c) => ({ id: c.id, lang: c.lang, filename: c.filename, size: c.size })),
          files: captionLibrary,
          // The website's player shows them; Drive's and YouTube's own players do not.
          applies: lesson.video_provider === "r2" || (lesson.video_provider === "gdrive" && lesson.video_delivery === "stream"),
        }}
        initial={parseJson(lesson.content)}
        resources={resources}
        videoSource={{
          lessonId: lesson.id,
          provider: lesson.video_provider,
          videoRef: lesson.video_ref,
          videoUrl: lesson.video_url,
          upload: video && video.status === "ready" ? { id: video.id, filename: video.filename, size: video.size } : null,
          privateVideos: videos,
          accept: videoExt,
          sharing: lesson.video_provider === "gdrive" && lesson.video_ref ? await fileSharing(lesson.video_ref) : null,
          picker: canPick ? api.picker : null,
          published: lesson.status === "published",
          delivery: lesson.video_delivery,
          driveConnected: api.connected,
          // Only an error about this lesson's file, from the last two days.
          streamError: streamError && streamError.fileId === lesson.video_ref && Date.now() - streamError.at < 2 * 86_400_000 ? { at: streamError.at, message: explainStreamError(streamError) } : null,
        }}
        privateFiles={files}
        accept={{ files: acceptFor("private").split(",").filter((e) => !videoExt.includes(e)).join(",") }}
      />
    </>
  );
}
