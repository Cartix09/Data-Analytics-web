import type { Metadata } from "next";
import Link from "@/components/ui/DynamicLink";
import { Users } from "lucide-react";
import { requireStaffPage } from "@/lib/server/auth";
import { can } from "@/lib/auth/roles";
import { bootcampCourse, bootcampModules, bootcampSections, bootcampStudents, liveOffer } from "@/lib/server/bootcamp-admin";
import { BootcampNav } from "@/components/admin/bootcamp/BootcampNav";
import { EnrolForm } from "@/components/admin/bootcamp/EnrolForm";
import { Badge, Card, EmptyState, LinkButton, PageHeader, Table, Td, Th, fmtDate, statusTone } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Bootcamp students" };

const PAYMENT: Record<string, string> = { paid: "Paid", pending: "Payment pending", complimentary: "Free", not_recorded: "Not recorded" };

export default async function BootcampStudentsPage() {
  const user = await requireStaffPage("students.view");
  const course = await bootcampCourse();
  const header = (
    <PageHeader
      crumbs={[{ href: "/admin/bootcamp", label: "Bootcamp 2027" }]}
      title="Students"
      description="Everyone enrolled in the bootcamp course. Enrol a student once their payment has arrived: access to the course is only ever given here or by converting an application, never by the website on its own."
    />
  );
  if (!course || course.status === "archived") {
    return (
      <>
        {header}
        <BootcampNav active="/admin/bootcamp/students" />
        <Card>
          <EmptyState icon={<Users className="h-5 w-5" />} title="Set up the bootcamp course first" body="Students are enrolled in the bootcamp course, which is created under Modules." action={<LinkButton href="/admin/bootcamp/modules">Go to Modules</LinkButton>} />
        </Card>
      </>
    );
  }
  const [students, modules, { published }] = await Promise.all([bootcampStudents(course.id), bootcampModules(course.id), bootcampSections()]);
  const { offer } = await liveOffer(published, course.id);
  const titles = new Map(modules.map((m) => [m.id, m.title]));
  const canEnrol = can(user.role, "students.manage") && can(user.role, "access.manage");
  const paid = students.filter((s) => s.status === "active" && s.payment_status === "paid" && s.full_access).length;

  return (
    <>
      {header}
      <BootcampNav active="/admin/bootcamp/students" />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_26rem]">
        <Card
          title={`${students.length} ${students.length === 1 ? "student" : "students"}`}
          description={`${paid} paid for the whole bootcamp: the number the automatic place count uses. Single-module students do not take a place.`}
          padded={false}
        >
          {students.length ? (
            <Table>
              <thead>
                <tr>
                  <Th>Student</Th>
                  <Th>Access</Th>
                  <Th>Payment</Th>
                  <Th>Enrolled</Th>
                </tr>
              </thead>
              <tbody data-testid="bc-admin-students">
                {students.map((s) => (
                  <tr key={s.enrollment_id} className="hover:bg-paper/50">
                    <Td>
                      <Link href={`/admin/students/${s.user_id}`} className="font-medium underline-offset-4 hover:underline">
                        {s.name || s.email}
                      </Link>
                      <span className="block text-[12.5px] text-fg-subtle">{[s.email, s.phone].filter(Boolean).join(" · ")}</span>
                    </Td>
                    <Td>
                      {s.status !== "active" ? <Badge tone={statusTone(s.status)} className="mb-1">{s.status === "suspended" ? "Paused" : "Revoked"}</Badge> : null}
                      <span className="block text-[13.5px]">{s.full_access ? "Whole bootcamp" : s.moduleIds.length ? s.moduleIds.map((id) => titles.get(id) ?? "Archived module").join(", ") : "No modules yet"}</span>
                    </Td>
                    <Td>
                      <Badge tone={statusTone(s.payment_status)}>{PAYMENT[s.payment_status] ?? s.payment_status}</Badge>
                      {s.paid.length ? <span className="mt-1 block text-[12.5px] text-fg-subtle">{s.paid.join(", ")} received</span> : null}
                    </Td>
                    <Td className="whitespace-nowrap text-fg-muted">{fmtDate(s.created_at)}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          ) : (
            <EmptyState icon={<Users className="h-5 w-5" />} title="No students yet" body="Enrol the first one with the form, or convert an application." />
          )}
        </Card>
        {canEnrol ? (
          <Card title="Enrol a paying student" description="Creates their learning portal account (or uses the one with this email) and gives access. Nothing is charged here.">
            <EnrolForm
              modules={modules.map((m) => ({ id: m.id, title: m.title, free: m.free, published: m.status === "published" }))}
              price={{ amount: String(offer.price), currency: offer.currency }}
              canRecordPayment={can(user.role, "payments.manage")}
            />
          </Card>
        ) : null}
      </div>
    </>
  );
}
