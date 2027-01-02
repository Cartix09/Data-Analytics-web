import type { Metadata } from "next";
import Link from "@/components/ui/DynamicLink";
import { ClipboardList } from "lucide-react";
import { requireStaffPage } from "@/lib/server/auth";
import { bootcampApplicationCounts, listBootcampApplications } from "@/lib/server/bootcamp-admin";
import { STAGES, STAGE_LABELS, STAGE_SHORT, stageTone } from "@/lib/applications";
import { BootcampNav } from "@/components/admin/bootcamp/BootcampNav";
import { FilterSelect, SearchBox } from "@/components/admin/client";
import { Badge, Card, EmptyState, PageHeader, Table, Td, Th, fmtDate, relTime } from "@/components/admin/ui";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Bootcamp applications" };

const INTENT: Record<string, string> = { join: "Join the bootcamp", free: "Free module", modules: "Single modules" };
type SP = { stage?: string; intent?: string; q?: string };

export default async function BootcampApplicationsPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireStaffPage("enquiries.view");
  const sp = await searchParams;
  const stage = sp.stage ?? "open";
  const [rows, counts] = await Promise.all([listBootcampApplications({ ...sp, stage }), bootcampApplicationCounts()]);
  const qs = (extra: Record<string, string | undefined>) => new URLSearchParams(Object.entries({ intent: sp.intent, q: sp.q, ...extra }).filter(([, v]) => v) as [string, string][]).toString();
  const tabs = [{ key: "open", label: "In progress", n: counts.open as number | undefined }, ...STAGES.map((s) => ({ key: s as string, label: STAGE_SHORT[s], n: counts.byStage[s] ?? 0 })), { key: "all", label: "All", n: counts.total }];
  return (
    <>
      <PageHeader
        crumbs={[{ href: "/admin/bootcamp", label: "Bootcamp 2027" }]}
        title="Applications"
        description="Applications sent with the form on /bootcamp, kept apart from consulting enquiries and other course applications. Applying never gives access: open one to reply, then convert it into an enrolled student once they have paid."
      />
      <BootcampNav active="/admin/bootcamp/applications" />
      <nav aria-label="Stage" className="mb-4 flex gap-1 overflow-x-auto border-b border-line">
        {tabs.map((t) => {
          const q = qs({ stage: t.key === "open" ? undefined : t.key });
          return (
            <Link
              key={t.key}
              href={`/admin/bootcamp/applications${q ? `?${q}` : ""}`}
              aria-current={stage === t.key ? "page" : undefined}
              className={cn("-mb-px whitespace-nowrap border-b-2 px-3 py-2.5 text-[13.5px] font-medium", stage === t.key ? "border-ink text-fg" : "border-transparent text-fg-muted hover:text-fg")}
            >
              {t.label}
              {t.n !== undefined ? <span className="tabular ml-1.5 text-fg-subtle">{t.n}</span> : null}
            </Link>
          );
        })}
      </nav>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <SearchBox placeholder="Search name, email, phone, reference" />
        <FilterSelect param="intent" label="Every request" options={Object.entries(INTENT).map(([value, label]) => ({ value, label: `${label} (${counts.byIntent[value] ?? 0})` }))} />
      </div>
      <Card padded={false}>
        {rows.length ? (
          <Table>
            <thead>
              <tr>
                <Th>Applicant</Th>
                <Th>Asked for</Th>
                <Th>Came from</Th>
                <Th>Stage</Th>
                <Th>Received</Th>
              </tr>
            </thead>
            <tbody data-testid="bc-admin-applications">
              {rows.map((a) => {
                const c = a.campaign;
                const src = c?.source ? [c.source.source, c.source.medium, c.source.campaign].filter(Boolean).join(" / ") : "";
                return (
                  <tr key={a.id} className={cn("hover:bg-paper/50", a.stage === "new" && "bg-accent-wash/30")}>
                    <Td>
                      <Link href={`/admin/applications/${a.id}`} className="font-medium underline-offset-4 hover:underline">
                        {a.name || a.email || a.ref}
                      </Link>
                      <span className="block max-w-md truncate text-[12.5px] text-fg-subtle">{[a.email, a.phone, a.ref].filter(Boolean).join(" · ")}</span>
                    </Td>
                    <Td>
                      <span className="block">{c ? (INTENT[c.intent] ?? c.intent) : "Application"}</span>
                      {c?.intent === "modules" && c.modules.length ? <span className="block max-w-xs truncate text-[12.5px] text-fg-subtle">{c.modules.map((m) => `${m.n}. ${m.title}`).join(", ")}</span> : null}
                      {c?.price && c.intent === "join" ? <span className="block text-[12.5px] text-fg-subtle">Page showed {c.price}</span> : null}
                    </Td>
                    <Td className="text-fg-muted">{src || "Direct or unknown"}</Td>
                    <Td>
                      <span className="flex flex-wrap gap-1.5">
                        <Badge tone={stageTone(a.stage)}>{STAGE_LABELS[a.stage]}</Badge>
                        {a.notify_status === "failed" ? <Badge tone="danger">Email failed</Badge> : null}
                      </span>
                    </Td>
                    <Td className="whitespace-nowrap text-fg-muted">
                      <span title={fmtDate(a.created_at, true)}>{relTime(a.created_at)}</span>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        ) : (
          <EmptyState
            icon={<ClipboardList className="h-5 w-5" />}
            title="No applications here"
            body={sp.q || sp.intent ? "Try another search or filter." : "Applications sent with the form on /bootcamp appear here as soon as they arrive. Most visitors write on WhatsApp or Instagram instead: those are counted under Analytics."}
          />
        )}
      </Card>
    </>
  );
}
