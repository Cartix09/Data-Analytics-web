import type { Metadata } from "next";
import { requireStaffPage } from "@/lib/server/auth";
import { enrollableCourses } from "@/lib/server/students-admin";
import { StudentCreateForm } from "@/components/admin/students/StudentForms";
import { Card, PageHeader } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Add student" };

export default async function NewStudentPage() {
  const user = await requireStaffPage("students.manage");
  const courses = await enrollableCourses(user);
  return (
    <>
      <PageHeader crumbs={[{ href: "/admin/students", label: "Students" }]} title="Add student" description="Students sign in with a one-time link sent to their email. No passwords." />
      <Card className="max-w-3xl">
        <StudentCreateForm courses={courses} />
      </Card>
    </>
  );
}
