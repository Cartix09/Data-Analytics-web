import type { Metadata } from "next";
import Link from "@/components/ui/DynamicLink";
import { Download, Wallet } from "lucide-react";
import { requireStaffPage } from "@/lib/server/auth";
import { can } from "@/lib/auth/roles";
import { enrollableCourses, listPayments, PAGE_SIZE } from "@/lib/server/students-admin";
import { deletePayment, setPaymentStatus } from "@/app/admin/actions/students";
import { PaymentForm } from "@/components/admin/students/PaymentForm";
import { ActionButton, FilterSelect, SearchBox } from "@/components/admin/client";
import { Badge, Card, EmptyState, LinkButton, PageHeader, Pagination, Table, Td, Th, fmtMoney, statusTone } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Payments" };

type SP = { q?: string; status?: string; course?: string; from?: string; to?: string; page?: string };

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const user = await requireStaffPage("payments.view");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const [{ rows, total, totals }, courses] = await Promise.all([listPayments({ ...sp, page }), enrollableCourses(user)]);
  const manage = can(user.role, "payments.manage");
  const received = totals.filter((t) => t.status === "received");
  const qs = new URLSearchParams(Object.entries({ q: sp.q, status: sp.status, course: sp.course, from: sp.from, to: sp.to }).filter(([, v]) => v) as [string, string][]).toString();
  return (
    <>
      <PageHeader
        title="Payments"
        description="Manual payment records (bank transfers, invoices, cash). There is no online checkout. Recording a payment never changes anyone's access."
        actions={
          <LinkButton href={`/api/admin/payments/export${qs ? `?${qs}` : ""}`} size="sm">
            <Download className="h-3.5 w-3.5" aria-hidden /> Export CSV
          </LinkButton>
        }
      />
      {received.length ? (
        <div className="mb-6 grid gap-3 sm:grid-cols-3">
          {received.map((t) => (
            <div key={t.currency} className="rounded-xl border border-line bg-white p-5">
              <p className="text-[13px] text-fg-muted">Received{sp.from || sp.to || sp.q || sp.course ? " (filtered)" : ""}, {t.currency}</p>
              <p className="tabular mt-1 text-[1.6rem] font-semibold tracking-[-0.02em]">{fmtMoney(t.total, t.currency)}</p>
            </div>
          ))}
        </div>
      ) : null}
      {manage ? (
        <div className="mb-6">
          <PaymentForm courses={courses} />
        </div>
      ) : null}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <SearchBox placeholder="Search payer, email or reference" />
        <FilterSelect
          param="status"
          label="Any status"
          options={[
            { value: "received", label: "Received" },
            { value: "pending", label: "Pending" },
            { value: "refunded", label: "Refunded" },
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
                  <Th>Date</Th>
                  <Th>Paid by</Th>
                  <Th>Course</Th>
                  <Th className="text-right">Amount</Th>
                  <Th>Status</Th>
                  <Th>Method and reference</Th>
                  {manage ? <Th className="text-right">Actions</Th> : null}
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.id} className="hover:bg-paper/50">
                    <Td className="tabular whitespace-nowrap">{p.paid_on}</Td>
                    <Td>
                      {p.user_id ? (
                        <Link href={`/admin/students/${p.user_id}`} className="font-medium hover:underline underline-offset-4">
                          {p.payer_label}
                        </Link>
                      ) : (
                        <span className="font-medium">{p.payer_label}</span>
                      )}
                      {p.notes ? <span className="block max-w-xs truncate text-[12.5px] text-fg-subtle">{p.notes}</span> : null}
                    </Td>
                    <Td className="text-fg-muted">{p.course ?? "Not linked"}</Td>
                    <Td className="tabular whitespace-nowrap text-right font-medium">{fmtMoney(p.amount_minor, p.currency)}</Td>
                    <Td>
                      <Badge tone={statusTone(p.status)}>{p.status === "received" ? "Received" : p.status === "pending" ? "Pending" : "Refunded"}</Badge>
                    </Td>
                    <Td className="text-[13px] text-fg-muted">
                      {[p.method, p.reference].filter(Boolean).join(" · ") || "Not given"}
                      {p.recorded_by ? <span className="block text-[12px] text-fg-subtle">Recorded by {p.recorded_by}</span> : null}
                    </Td>
                    {manage ? (
                      <Td className="whitespace-nowrap text-right">
                        {p.status === "pending" ? <ActionButton action={setPaymentStatus.bind(null, p.id, "received")} variant="ghost">Mark received</ActionButton> : null}
                        {p.status === "received" ? (
                          <ActionButton action={setPaymentStatus.bind(null, p.id, "refunded")} variant="ghost" confirm={{ title: "Mark as refunded?", body: "Access does not change. Pause or revoke the enrollment separately if needed.", confirmLabel: "Mark refunded" }}>
                            Refunded
                          </ActionButton>
                        ) : null}
                        <ActionButton action={deletePayment.bind(null, p.id)} variant="ghost" confirm={{ title: "Delete this payment record?", body: "Use this only for a record entered by mistake. Mark real refunds as refunded instead.", confirmLabel: "Delete record", danger: true }}>
                          Delete
                        </ActionButton>
                      </Td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </Table>
            <Pagination page={page} pageSize={PAGE_SIZE} total={total} params={{ ...sp, page: undefined }} base="/admin/payments" />
          </>
        ) : (
          <EmptyState icon={<Wallet className="h-5 w-5" />} title="No payments recorded" body="Record bank transfers and invoices here, or from a student's page." />
        )}
      </Card>
    </>
  );
}
