import type { Metadata } from "next";
import Link from "@/components/ui/DynamicLink";
import { Download, UserPlus, Users } from "lucide-react";
import { requireStaffPage } from "@/lib/server/auth";
import { can } from "@/lib/auth/roles";
import { enrollableCourses, listStudents, PAGE_SIZE } from "@/lib/server/students-admin";
import { FilterSelect, SearchBox } from "@/components/admin/client";
import { FlashToast } from "@/components/admin/toast";
import { Badge, Card, EmptyState, LinkButton, PageHeader, Pagination, SortTh, Table, Td, Th, relTime, statusTone } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Students" };

type SP = { q?: string; status?: string; course?: string; sort?: string; dir?: string; page?: string; flash?: string };

export default async function StudentsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const user = await requireStaffPage("students.view");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const sort = sp.sort ? `${sp.dir === "desc" ? "-" : ""}${sp.sort}` : undefined;
  const [{ rows, total }, courses] = await Promise.all([listStudents(user, { q: sp.q, status: sp.status, course: sp.course, sort, page }), enrollableCourses(user)]);
  const params = { q: sp.q, status: sp.status, course: sp.course, sort: sp.sort, dir: sp.dir };
  const manage = can(user.role, "students.manage");
  return (
    <>
      <FlashToast message={sp.flash === "deleted" ? "Student and their personal data deleted." : undefined} />
      <PageHeader
        title="Students"
        description={user.role === "instructor" ? "Students enrolled in your courses." : "Everyone with a learning portal account."}
        actions={
          manage ? (
            <>
              <LinkButton href="/api/admin/students/export" size="sm">
                <Download className="h-3.5 w-3.5" aria-hidden /> Export CSV
              </LinkButton>
              <LinkButton href="/admin/students/new" variant="primary" size="sm">
                <UserPlus className="h-3.5 w-3.5" aria-hidden /> Add student
              </LinkButton>
            </>
          ) : null
        }
      />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <SearchBox placeholder="Search name, email or company" />
        <FilterSelect
          param="status"
          label="Any status"
          options={[
            { value: "active", label: "Active" },
            { value: "invited", label: "Invited, not signed in yet" },
            { value: "suspended", label: "Suspended" },
          ]}
        />
        <FilterSelect param="course" label="Any course" options={courses} />
      </div>
      <Card padded={false}>
        {rows.length ? (
          <>
            <Table>
              <thead>
                <tr>
                  <SortTh label="Student" field="name" params={params} base="/admin/students" />
                  <Th>Status</Th>
                  <Th>Courses</Th>
                  <SortTh label="Last learning activity" field="active" params={params} base="/admin/students" />
                  <SortTh label="Added" field="created" params={params} base="/admin/students" />
                </tr>
              </thead>
              <tbody>
                {rows.map((s) => (
                  <tr key={s.id} className="hover:bg-paper/50">
                    <Td>
                      <Link href={`/admin/students/${s.id}`} className="font-medium hover:underline underline-offset-4">
                        {s.name || s.email}
                      </Link>
                      <span className="block text-[12.5px] text-fg-subtle">
                        {s.name ? s.email : ""}
                        {s.company ? `${s.name ? " · " : ""}${s.company}` : ""}
                      </span>
                    </Td>
                    <Td>
                      <Badge tone={statusTone(s.status)}>{s.status === "invited" ? "Invited" : s.status === "suspended" ? "Suspended" : "Active"}</Badge>
                    </Td>
                    <Td className="tabular">{s.courses}</Td>
                    <Td className="text-fg-muted">{s.last_activity ? relTime(s.last_activity) : "None yet"}</Td>
                    <Td className="whitespace-nowrap text-fg-muted">{relTime(s.created_at)}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <Pagination page={page} pageSize={PAGE_SIZE} total={total} params={params} base="/admin/students" />
          </>
        ) : (
          <EmptyState
            icon={<Users className="h-5 w-5" />}
            title={sp.q || sp.status || sp.course ? "No students match" : "No students yet"}
            body={sp.q || sp.status || sp.course ? "Try another search or filter." : manage ? "Add a student to give them access to the learning portal." : undefined}
            action={manage && !sp.q ? <LinkButton href="/admin/students/new" variant="primary">Add student</LinkButton> : undefined}
          />
        )}
      </Card>
    </>
  );
}
