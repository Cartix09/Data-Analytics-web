import type { Metadata } from "next";
import Link from "@/components/ui/DynamicLink";
import { KeyRound } from "lucide-react";
import { requireStaffPage } from "@/lib/server/auth";
import { enrollableCourses, listEnrollments, PAGE_SIZE, today } from "@/lib/server/students-admin";
import { FilterSelect, SearchBox } from "@/components/admin/client";
import { Badge, Card, EmptyState, PageHeader, Pagination, Table, Td, Th, relTime, statusTone } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Enrollments and access" };

type SP = { q?: string; course?: string; status?: string; payment?: string; expiring?: string; page?: string };
const PAY: Record<string, string> = { paid: "Paid", pending: "Pending", complimentary: "Complimentary", not_recorded: "Not recorded" };

export default async function AccessPage({ searchParams }: { searchParams: Promise<SP> }) {
  const user = await requireStaffPage("access.manage");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const [{ rows, total }, courses] = await Promise.all([listEnrollments(user, { ...sp, page }), enrollableCourses(user)]);
  const t = today();
  return (
    <>
      <PageHeader
        title="Enrollments and access"
        description="Who can open which course. To change someone's modules, open the student. Access comes only from these enrollments, never from payments."
      />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <SearchBox placeholder="Search student" />
        <FilterSelect param="course" label="Any course" options={courses} />
        <FilterSelect
          param="status"
          label="Any access state"
          options={[
            { value: "active", label: "Active" },
            { value: "suspended", label: "Paused" },
            { value: "revoked", label: "Revoked" },
          ]}
        />
        <FilterSelect param="payment" label="Any payment" options={Object.entries(PAY).map(([value, label]) => ({ value, label }))} />
        <FilterSelect
          param="expiring"
          label="Any expiry"
          options={[
            { value: "soon", label: "Expires within 30 days" },
            { value: "expired", label: "Expired" },
          ]}
        />
      </div>
      <Card padded={false}>
        {rows.length ? (
          <>
            <Table>
              <thead>
                <tr>
                  <Th>Student</Th>
                  <Th>Course</Th>
                  <Th>Access</Th>
                  <Th>State</Th>
                  <Th>Until</Th>
                  <Th>Payment</Th>
                  <Th>Changed</Th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const expired = !!r.expires_on && r.expires_on < t;
                  return (
                    <tr key={r.id} className="hover:bg-paper/50">
                      <Td>
                        <Link href={`/admin/students/${r.user_id}`} className="font-medium hover:underline underline-offset-4">
                          {r.name || r.email}
                        </Link>
                        {r.name ? <span className="block text-[12.5px] text-fg-subtle">{r.email}</span> : null}
                      </Td>
                      <Td>{r.course}</Td>
                      <Td className="tabular whitespace-nowrap">{r.full_access ? "Full course" : `${r.granted} of ${r.modules} modules`}</Td>
                      <Td>
                        {expired ? <Badge tone="danger">Expired</Badge> : <Badge tone={statusTone(r.status)}>{r.status === "active" ? "Active" : r.status === "suspended" ? "Paused" : "Revoked"}</Badge>}
                      </Td>
                      <Td className="whitespace-nowrap text-fg-muted">{r.expires_on ?? "No end date"}</Td>
                      <Td>
                        <Badge tone={statusTone(r.payment_status)}>{PAY[r.payment_status]}</Badge>
                      </Td>
                      <Td className="whitespace-nowrap text-fg-muted">{relTime(r.updated_at)}</Td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
            <Pagination page={page} pageSize={PAGE_SIZE} total={total} params={{ ...sp, page: undefined }} base="/admin/access" />
          </>
        ) : (
          <EmptyState icon={<KeyRound className="h-5 w-5" />} title="No enrollments match" body="Enroll a student from their page under Students." />
        )}
      </Card>
    </>
  );
}
