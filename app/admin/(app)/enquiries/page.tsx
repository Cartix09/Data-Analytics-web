import type { Metadata } from "next";
import Link from "@/components/ui/DynamicLink";
import { Download, Inbox } from "lucide-react";
import { requireStaffPage } from "@/lib/server/auth";
import { can } from "@/lib/auth/roles";
import { ENQUIRY_PAGE_SIZE, ENQUIRY_STATUSES, KIND_LABELS, STATUS_LABELS, enquiryAssignees, listEnquiries } from "@/lib/server/enquiries";
import { FilterSelect, SearchBox } from "@/components/admin/client";
import { FlashToast } from "@/components/admin/toast";
import { Badge, Card, EmptyState, LinkButton, PageHeader, Pagination, Table, Td, Th, fmtDate, relTime, statusTone } from "@/components/admin/ui";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Enquiries" };

type SP = { q?: string; status?: string; kind?: string; assigned?: string; page?: string; flash?: string };

export default async function EnquiriesPage({ searchParams }: { searchParams: Promise<SP> }) {
  const user = await requireStaffPage("enquiries.view");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const [{ rows, total, counts }, assignees] = await Promise.all([listEnquiries({ ...sp, page }), enquiryAssignees()]);
  const keep = { q: sp.q, kind: sp.kind, assigned: sp.assigned };
  const tab = (status?: string) => `/admin/enquiries?${new URLSearchParams(Object.entries({ ...keep, status }).filter(([, v]) => v) as [string, string][])}`;
  const open = ENQUIRY_STATUSES.filter((s) => s !== "archived").reduce((n, s) => n + (counts[s] ?? 0), 0);
  const exportQs = new URLSearchParams(Object.entries({ ...keep, status: sp.status }).filter(([, v]) => v) as [string, string][]).toString();
  return (
    <>
      <FlashToast message={sp.flash === "deleted" ? "Enquiry deleted." : undefined} />
      <PageHeader
        title="Enquiries"
        description="Project enquiries, corporate training requests and messages sent from the website. Each is stored before the visitor sees a confirmation. Course applications are under Applications."
        actions={
          can(user.role, "enquiries.export") ? (
            <LinkButton href={`/api/admin/enquiries/export${exportQs ? `?${exportQs}` : ""}`} size="sm">
              <Download className="h-3.5 w-3.5" aria-hidden /> Export CSV
            </LinkButton>
          ) : null
        }
      />
      <nav aria-label="Status" className="mb-4 flex gap-1 overflow-x-auto border-b border-line">
        {[{ key: undefined, label: "Open", n: open }, ...ENQUIRY_STATUSES.map((s) => ({ key: s as string, label: STATUS_LABELS[s], n: counts[s] ?? 0 })), { key: "all", label: "All", n: undefined }].map((t) => {
          const active = (sp.status ?? undefined) === t.key;
          return (
            <Link key={t.label} href={tab(t.key)} aria-current={active ? "page" : undefined} className={cn("-mb-px whitespace-nowrap border-b-2 px-3 py-2.5 text-[13.5px] font-medium", active ? "border-ink text-fg" : "border-transparent text-fg-muted hover:text-fg")}>
              {t.label}
              {t.n !== undefined ? <span className="tabular ml-1.5 text-fg-subtle">{t.n}</span> : null}
            </Link>
          );
        })}
      </nav>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <SearchBox placeholder="Search name, email, company, reference" />
        <FilterSelect param="kind" label="Any type" options={Object.entries(KIND_LABELS)
            .filter(([value]) => value !== "application" && value !== "waitlist")
            .map(([value, label]) => ({ value, label }))} />
        <FilterSelect param="assigned" label="Anyone" options={[{ value: "none", label: "Not assigned" }, ...assignees]} />
      </div>
      <Card padded={false}>
        {rows.length ? (
          <>
            <Table>
              <thead>
                <tr>
                  <Th>From</Th>
                  <Th>Type</Th>
                  <Th>Status</Th>
                  <Th>Assigned</Th>
                  <Th>Received</Th>
                </tr>
              </thead>
              <tbody>
                {rows.map((e) => (
                  <tr key={e.id} className={cn("hover:bg-paper/50", e.status === "new" && "bg-accent-wash/30")}>
                    <Td>
                      <Link href={`/admin/enquiries/${e.id}`} className="font-medium hover:underline underline-offset-4">
                        {e.name || e.email || e.ref}
                      </Link>
                      <span className="block max-w-md truncate text-[12.5px] text-fg-subtle">
                        {[e.company, e.email, e.ref].filter(Boolean).join(" · ")}
                      </span>
                    </Td>
                    <Td className="text-fg-muted">{KIND_LABELS[e.kind] ?? e.kind}</Td>
                    <Td>
                      <span className="flex flex-wrap gap-1.5">
                        <Badge tone={statusTone(e.status)}>{STATUS_LABELS[e.status]}</Badge>
                        {e.notify_status === "failed" ? <Badge tone="danger">Email failed</Badge> : null}
                      </span>
                    </Td>
                    <Td className="text-fg-muted">{e.assignee ?? "Nobody"}</Td>
                    <Td className="whitespace-nowrap text-fg-muted" >
                      <span title={fmtDate(e.created_at, true)}>{relTime(e.created_at)}</span>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <Pagination page={page} pageSize={ENQUIRY_PAGE_SIZE} total={total} params={{ ...keep, status: sp.status }} base="/admin/enquiries" />
          </>
        ) : (
          <EmptyState icon={<Inbox className="h-5 w-5" />} title="No enquiries here" body={sp.q || sp.kind || sp.assigned ? "Try another search or filter." : "New website enquiries appear here as soon as they are sent."} />
        )}
      </Card>
    </>
  );
}
