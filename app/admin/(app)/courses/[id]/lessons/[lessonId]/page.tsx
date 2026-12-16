import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { canManageCourse, requireStaffPage } from "@/lib/server/auth";
import { enTitle, getCourse, getLesson, getModule, lessonResources, parseJson, privateFiles } from "@/lib/server/courses-admin";
import { acceptFor, getMedia } from "@/lib/server/media";
import { deleteLesson, setLessonStatus } from "@/app/admin/actions/courses";
import { LessonEditor } from "@/components/admin/courses/LessonEditor";
import { can } from "@/lib/auth/roles";
import { fileSharing } from "@/lib/server/drive";
import { driveApiStatus } from "@/lib/server/drive-api";
import { ActionButton } from "@/components/admin/client";
import { Badge, LinkButton, PageHeader, statusTone } from "@/components/admin/ui";

export async function generateMetadata({ params }: { params: Promise<{ lessonId: string }> }): Promise<Metadata> {
  const l = await getLesson((await params).lessonId);
  return { title: l ? enTitle(l.content) : "Lesson" };
}

export default async function LessonPage({ params }: { params: Promise<{ id: string; lessonId: string }> }) {
  const user = await requireStaffPage("courses.view");
  const { id, lessonId } = await params;
  const lesson = await getLesson(lessonId);
  if (!lesson || lesson.course_id !== id || !(await canManageCourse(user, id))) notFound();
  const [course, mod, resources, video, videos, files] = await Promise.all([
    getCourse(id),
    getModule(lesson.module_id),
    lessonResources(lessonId),
    lesson.video_media_id ? getMedia(lesson.video_media_id) : null,
    privateFiles("video"),
    privateFiles(),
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
        lesson={{ id: lesson.id, slug: lesson.slug, type: lesson.type, minutes: lesson.minutes, videoUrl: lesson.video_url, updatedAt: lesson.updated_at }}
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
        }}
        privateFiles={files}
        accept={{ files: acceptFor("private").split(",").filter((e) => !videoExt.includes(e)).join(",") }}
      />
    </>
  );
}
