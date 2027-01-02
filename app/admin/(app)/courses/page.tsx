import type { Metadata } from "next";
import Link from "@/components/ui/DynamicLink";
import { BookOpen } from "lucide-react";
import { requireStaffPage } from "@/lib/server/auth";
import { can } from "@/lib/auth/roles";
import { enTitle, listCourses } from "@/lib/server/courses-admin";
import { createCourse, moveCourse } from "@/app/admin/actions/courses";
import { ActionButton, ActionForm, SubmitButton } from "@/components/admin/client";
import { FlashToast } from "@/components/admin/toast";
import { Badge, Card, EmptyState, PageHeader, Table, Td, Th, inputCls, relTime, statusTone } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Courses" };

const FLASH: Record<string, string> = { deleted: "Course deleted." };

export default async function CoursesPage({ searchParams }: { searchParams: Promise<{ flash?: string }> }) {
  const user = await requireStaffPage("courses.view");
  const { flash } = await searchParams;
  const courses = await listCourses(user);
  const canCreate = can(user.role, "courses.create");
  const canOrder = can(user.role, "courses.publish");
  const active = courses.filter((c) => c.status !== "archived");
  return (
    <>
      <FlashToast message={flash ? FLASH[flash] : undefined} />
      <PageHeader title="Courses" description={user.role === "instructor" ? "The courses assigned to you." : "Courses on the website and in the learning portal. The order here is the order on the courses page."} />
      {canCreate ? (
        <Card title="New course" className="mb-6">
          <ActionForm action={createCourse} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end" guard={false}>
            <div>
              <label htmlFor="title_en" className="mb-1.5 block text-[13.5px] font-medium">
                Title in English
              </label>
              <input id="title_en" name="title_en" required className={inputCls} placeholder="Power BI for Finance Teams" />
            </div>
            <div>
              <label htmlFor="title_az" className="mb-1.5 block text-[13.5px] font-medium">
                Title in Azerbaijani <span className="font-normal text-fg-subtle">(optional)</span>
              </label>
              <input id="title_az" name="title_az" className={inputCls} />
            </div>
            <SubmitButton pendingLabel="Creating...">Create draft</SubmitButton>
          </ActionForm>
        </Card>
      ) : null}
      <Card padded={false}>
        {courses.length ? (
          <Table>
            <thead>
              <tr>
                <Th>Course</Th>
                <Th>Status</Th>
                <Th>Modules</Th>
                <Th>Lessons</Th>
                <Th>Students</Th>
                <Th>Instructor</Th>
                <Th>Updated</Th>
                {canOrder ? <Th className="text-right">Order</Th> : null}
              </tr>
            </thead>
            <tbody>
              {courses.map((c) => {
                const i = active.findIndex((x) => x.id === c.id);
                return (
                  <tr key={c.id} className="hover:bg-paper/50">
                    <Td>
                      <Link href={`/admin/courses/${c.id}`} prefetch={false} className="font-medium hover:underline underline-offset-4">
                        {enTitle(c.content)}
                      </Link>
                      <span className="block text-[12.5px] text-fg-subtle">/courses/{c.slug}</span>
                    </Td>
                    <Td>
                      <Badge tone={statusTone(c.status)}>{c.status === "published" ? "Published" : c.status === "archived" ? "Archived" : "Draft"}</Badge>
                    </Td>
                    <Td className="tabular">{c.modules}</Td>
                    <Td className="tabular">{c.lessons}</Td>
                    <Td className="tabular">{c.students}</Td>
                    <Td className="text-fg-muted">{c.instructor ?? "Not assigned"}</Td>
                    <Td className="whitespace-nowrap text-fg-muted">{relTime(c.updated_at)}</Td>
                    {canOrder ? (
                      <Td className="text-right">
                        {c.status !== "archived" ? (
                          <span className="inline-flex gap-1">
                            <ActionButton action={moveCourse.bind(null, c.id, -1)} variant="ghost" className={i === 0 ? "invisible" : ""}>
                              <span aria-label="Move up">↑</span>
                            </ActionButton>
                            <ActionButton action={moveCourse.bind(null, c.id, 1)} variant="ghost" className={i === active.length - 1 ? "invisible" : ""}>
                              <span aria-label="Move down">↓</span>
                            </ActionButton>
                          </span>
                        ) : null}
                      </Td>
                    ) : null}
                  </tr>
                );
              })}
            </tbody>
          </Table>
        ) : (
          <EmptyState icon={<BookOpen className="h-5 w-5" />} title="No courses yet" body={canCreate ? "Create the first course above." : "No courses are assigned to you yet."} />
        )}
      </Card>
    </>
  );
}
