import type { Metadata } from "next";
import { BookOpen } from "lucide-react";
import { canManageCourse, requireStaffPage } from "@/lib/server/auth";
import { can } from "@/lib/auth/roles";
import { curriculum, enTitle, parseJson } from "@/lib/server/courses-admin";
import { bootcampCourse } from "@/lib/server/bootcamp-admin";
import { setCourseListed, setupBootcampCourse } from "@/app/admin/actions/bootcamp";
import { BootcampNav } from "@/components/admin/bootcamp/BootcampNav";
import { CurriculumEditor } from "@/components/admin/courses/CurriculumEditor";
import { ActionButton } from "@/components/admin/client";
import { Badge, Card, EmptyState, LinkButton, PageHeader } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Bootcamp modules" };

export default async function BootcampModulesPage() {
  const user = await requireStaffPage("courses.view");
  const course = await bootcampCourse();
  const header = (
    <PageHeader
      crumbs={[{ href: "/admin/bootcamp", label: "Bootcamp 2027" }]}
      title="Modules"
      description="The bootcamp's modules are the modules of the bootcamp course: what the page lists, what you sell one by one, and what students open in the learning portal. Add, edit, reorder or archive them here."
      actions={course ? <LinkButton href={`/admin/courses/${course.id}`} size="sm">Course settings and lessons</LinkButton> : null}
    />
  );

  if (!course || course.status === "archived") {
    return (
      <>
        {header}
        <BootcampNav active="/admin/bootcamp/modules" />
        <Card>
          <EmptyState
            icon={<BookOpen className="h-5 w-5" />}
            title={course ? "The bootcamp course is archived" : "Set up the bootcamp course"}
            body={
              course
                ? "Restore it under Courses to edit its modules and give students access."
                : "One click creates the course with the seven modules from the page, Module 0 free. It is not listed on the courses page; students you enrol open it in the learning portal. Modules start as drafts for students until their lessons are added, and appear on /bootcamp straight away."
            }
            action={
              !course && can(user.role, "courses.create") && can(user.role, "courses.publish") ? (
                <ActionButton action={setupBootcampCourse} variant="primary" size="md">
                  Set up the bootcamp course
                </ActionButton>
              ) : null
            }
          />
        </Card>
      </>
    );
  }

  const editable = can(user.role, "courses.edit") && (await canManageCourse(user, course.id));
  const mods = editable ? await curriculum(course.id) : [];
  return (
    <>
      {header}
      <BootcampNav active="/admin/bootcamp/modules" />
      <div className="mb-6 flex flex-wrap items-center gap-3 rounded-lg border border-line bg-white px-4 py-3 text-[13.5px]">
        <span className="font-medium">{enTitle(course.content)}</span>
        <Badge tone={course.status === "published" ? "success" : "neutral"}>{course.status === "published" ? "Students can open it" : "Draft course"}</Badge>
        <Badge tone={course.listed ? "warning" : "neutral"}>{course.listed ? "Also on the courses page" : "Not on the courses page"}</Badge>
        {can(user.role, "courses.publish") ? (
          <ActionButton action={setCourseListed.bind(null, course.id, !course.listed)} variant="ghost">
            {course.listed ? "Take it off the courses page" : "Show it on the courses page too"}
          </ActionButton>
        ) : null}
      </div>
      {editable ? (
        <CurriculumEditor
          courseId={course.id}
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
        <p className="text-[14px] text-fg-muted">You can see the bootcamp but not edit its course. Ask an owner or administrator.</p>
      )}
    </>
  );
}
