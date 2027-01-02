import type { Metadata } from "next";
import { cache } from "react";
import Link from "@/components/ui/DynamicLink";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { canManageCourse, requireStaffPage } from "@/lib/server/auth";
import { can } from "@/lib/auth/roles";
import { curriculum, enTitle, getCourse as readCourse, instructorOptions, moduleCount, parseJson } from "@/lib/server/courses-admin";
import { publicImages } from "@/lib/server/content-admin";
import { publicMediaUrl } from "@/lib/cms/store";
import { courseDef } from "@/lib/cms/course-schema";
import { deleteCourse, duplicateCourse, setCourseStatus } from "@/app/admin/actions/courses";
import { CourseEditor } from "@/components/admin/courses/CourseEditor";
import { CurriculumEditor } from "@/components/admin/courses/CurriculumEditor";
import { CourseProgress } from "@/components/admin/courses/CourseProgress";
import { CoursePrice } from "@/components/admin/courses/CoursePrice";
import { courseAnalytics } from "@/lib/server/learning-stats";
import { ActionButton } from "@/components/admin/client";
import { FlashToast } from "@/components/admin/toast";
import { Badge, LinkButton, PageHeader, statusTone } from "@/components/admin/ui";
import { cn } from "@/lib/cn";

// Read once for the title and the page in the same request.
const getCourse = cache(readCourse);

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const c = await getCourse((await params).id);
  return { title: c ? enTitle(c.content) : "Course" };
}

const FLASH: Record<string, string> = { created: "Course created as a draft.", duplicated: "Copy created as a draft.", "lesson-deleted": "Lesson deleted." };

export default async function CoursePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string; flash?: string; page?: string }> }) {
  const user = await requireStaffPage("courses.view");
  const [{ id }, { tab = "details", flash, page }] = await Promise.all([params, searchParams]);
  const course = await getCourse(id);
  if (!course || !(await canManageCourse(user, id))) notFound();
  const content = parseJson(course.content);
  const title = enTitle(course.content);
  const canSeeStudents = can(user.role, "students.view");
  // Each tab loads only what it shows.
  const students = tab === "students" && canSeeStudents;
  const details = !students && tab !== "curriculum";
  const [mods, count, instructors, images, analytics] = await Promise.all([
    tab === "curriculum" ? curriculum(id) : [],
    tab === "curriculum" ? 0 : moduleCount(id),
    details ? instructorOptions() : [],
    details ? publicImages() : [],
    students ? courseAnalytics(id) : null,
  ]);
  const canPublish = can(user.role, "courses.publish") && user.role !== "instructor";
  const initial = {
    content,
    settings: {
      slug: course.slug,
      level: course.level,
      format: course.format,
      audience: course.audience,
      category: course.category ?? "",
      instructorId: course.instructor_id ?? "",
      featured: !!course.featured,
      enrolling: !!course.enrolling,
      listed: course.listed !== 0,
      imageId: course.image_id,
    },
  };
  const tabs = [
    { key: "details", label: "Details and course page" },
    { key: "curriculum", label: `Modules and lessons (${tab === "curriculum" ? mods.length : count})` },
    ...(canSeeStudents ? [{ key: "students", label: "Students and progress" }] : []),
  ];
  return (
    <>
      <FlashToast message={flash ? FLASH[flash] : undefined} />
      <PageHeader
        crumbs={[{ href: "/admin/courses", label: "Courses" }]}
        title={
          <span className="inline-flex flex-wrap items-center gap-3">
            {title}
            <Badge tone={statusTone(course.status)}>{course.status === "published" ? "Published" : course.status === "archived" ? "Archived" : "Draft"}</Badge>
          </span>
        }
        actions={
          <>
            {course.status === "published" ? (
              <LinkButton href={`/courses/${course.slug}`} external size="sm">
                <ExternalLink className="h-3.5 w-3.5" aria-hidden /> View live
              </LinkButton>
            ) : (
              <LinkButton href={`/admin/preview?path=${encodeURIComponent(`/courses/${course.slug}`)}`} external size="sm">
                <ExternalLink className="h-3.5 w-3.5" aria-hidden /> Preview
              </LinkButton>
            )}
            <LinkButton href={`/learn/${course.slug}`} external size="sm">
              Open in portal
            </LinkButton>
            {can(user.role, "courses.create") ? (
              <ActionButton action={duplicateCourse.bind(null, id)} confirm={{ title: "Duplicate this course?", body: "A complete copy is created as a draft, with its modules and lessons as drafts. Students and enrollments are not copied.", confirmLabel: "Duplicate" }}>
                Duplicate
              </ActionButton>
            ) : null}
            {canPublish && course.status !== "published" ? (
              <ActionButton action={setCourseStatus.bind(null, id, "published")} variant="primary" confirm={{ title: "Publish this course?", body: "It appears on the website's courses page immediately. Enrolled students can open their modules in the portal.", confirmLabel: "Publish" }}>
                Publish
              </ActionButton>
            ) : null}
            {canPublish && course.status === "published" ? (
              <ActionButton action={setCourseStatus.bind(null, id, "draft")} confirm={{ title: "Unpublish this course?", body: "It disappears from the website, and enrolled students can no longer open it until you publish again. Their access and progress are kept.", confirmLabel: "Unpublish", danger: true }}>
                Unpublish
              </ActionButton>
            ) : null}
          </>
        }
      />
      <div role="tablist" aria-label="Course sections" className="mb-6 flex gap-1 border-b border-line">
        {tabs.map((t) => (
          <Link
            key={t.key}
            role="tab"
            aria-selected={tab === t.key}
            href={`/admin/courses/${id}?tab=${t.key}`}
            className={cn("-mb-px border-b-2 px-3 py-2.5 text-[14px] font-medium", tab === t.key ? "border-ink text-fg" : "border-transparent text-fg-muted hover:text-fg")}
          >
            {t.label}
          </Link>
        ))}
      </div>
      {tab === "students" && analytics ? (
        <CourseProgress data={analytics} courseId={id} page={Number(page) || 1} />
      ) : tab === "curriculum" ? (
        <CurriculumEditor
          courseId={id}
          courseSlug={course.slug}
          currency={course.currency || "AZN"}
          modules={mods.map((m) => ({
            id: m.id,
            slug: m.slug,
            status: m.status,
            title: enTitle(m.content),
            grants: m.grants,
            content: parseJson(m.content),
            releaseOn: m.release_on,
            free: !!m.free,
            priceMinor: m.price_minor,
            lessons: m.lessons.map((l) => ({ id: l.id, slug: l.slug, status: l.status, title: enTitle(l.content), type: l.activity ?? l.type, minutes: l.minutes, hasVideo: !!l.video_media_id || !!l.video_ref || !!l.video_url, resources: (l as { resources?: number }).resources ?? 0, preview: !!l.preview })),
          }))}
        />
      ) : (
        <>
          <CourseEditor courseId={id} def={courseDef(instructors)} initial={initial} since={course.updated_at} images={images.map((i) => ({ id: i.id, url: publicMediaUrl(i.storage_key), filename: i.filename, alt: i.alt_en ?? "" }))} />
          <div className="mt-8">
            <CoursePrice courseId={id} priceMinor={course.price_minor} currency={course.currency} />
          </div>
          {canPublish ? (
            <div className="mt-10 flex flex-wrap items-center gap-3 border-t border-line pt-6">
              {course.status !== "archived" ? (
                <ActionButton action={setCourseStatus.bind(null, id, "archived")} confirm={{ title: "Archive this course?", body: "It is removed from the website and moved to the end of the list. Students who already have access keep it.", confirmLabel: "Archive" }}>
                  Archive course
                </ActionButton>
              ) : (
                <ActionButton action={setCourseStatus.bind(null, id, "draft")}>Restore as draft</ActionButton>
              )}
              {course.status !== "published" ? (
                <ActionButton action={deleteCourse.bind(null, id)} variant="danger" confirm={{ title: "Delete this course permanently?", body: "Its modules and lessons are deleted too. Uploaded files stay in the media library. This is only possible if no student was ever enrolled.", confirmLabel: "Delete permanently", danger: true }}>
                  Delete course
                </ActionButton>
              ) : null}
            </div>
          ) : null}
        </>
      )}
    </>
  );
}
