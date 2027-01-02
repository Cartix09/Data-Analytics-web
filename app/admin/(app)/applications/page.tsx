import type { Metadata } from "next";
import Link from "@/components/ui/DynamicLink";
import { ClipboardList, Download } from "lucide-react";
import { requireStaffPage } from "@/lib/server/auth";
import { can } from "@/lib/auth/roles";
import { APPLICATION_PAGE_SIZE, applicationCourses, listApplications } from "@/lib/server/applications";
import { STAGES, STAGE_SHORT, STAGE_LABELS, stageTone } from "@/lib/applications";
import { FilterSelect, SearchBox } from "@/components/admin/client";
import { FlashToast } from "@/components/admin/toast";
import { Badge, Card, EmptyState, LinkButton, PageHeader, Pagination, Table, Td, Th, fmtDate, relTime } from "@/components/admin/ui";
import { enTitle } from "@/lib/server/courses-admin";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Course applications" };

type SP = { q?: string; stage?: string; course?: string; kind?: string; page?: string; flash?: string };

export default async function ApplicationsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const user = await requireStaffPage("enquiries.view");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const [{ rows, total, counts }, courses] = await Promise.all([listApplications({ ...sp, page }), applicationCourses()]);
  const keep = { q: sp.q, course: sp.course, kind: sp.kind };
  const qs = (extra: Record<string, string | undefined>) => new URLSearchParams(Object.entries({ ...keep, ...extra }).filter(([, v]) => v) as [string, string][]).toString();
  const open = STAGES.filter((s) => s !== "enrolled" && s !== "closed").reduce((n, s) => n + (counts[s] ?? 0), 0);
  const exportQs = qs({ stage: sp.stage });
  return (
    <>
      <FlashToast message={sp.flash === "deleted" ? "Application deleted." : undefined} />
      <PageHeader
        title="Course applications"
        description="Applications and waiting-list sign-ups from the course pages. Move each one through the stages, then convert it into a student with access to the course."
        actions={
          can(user.role, "enquiries.export") ? (
            <LinkButton href={`/api/admin/applications/export${exportQs ? `?${exportQs}` : ""}`} size="sm">
              <Download className="h-3.5 w-3.5" aria-hidden /> Export CSV
            </LinkButton>
          ) : null
        }
      />
      <nav aria-label="Stage" className="mb-4 flex gap-1 overflow-x-auto border-b border-line">
        {[{ key: undefined as string | undefined, label: "In progress", n: open as number | undefined }, ...STAGES.map((s) => ({ key: s as string, label: STAGE_SHORT[s], n: counts[s] ?? 0 })), { key: "all", label: "All", n: undefined }].map((t) => {
          const active = (sp.stage ?? undefined) === t.key;
          const q = qs({ stage: t.key });
          return (
            <Link key={t.label} href={`/admin/applications${q ? `?${q}` : ""}`} aria-current={active ? "page" : undefined} className={cn("-mb-px whitespace-nowrap border-b-2 px-3 py-2.5 text-[13.5px] font-medium", active ? "border-ink text-fg" : "border-transparent text-fg-muted hover:text-fg")}>
              {t.label}
              {t.n !== undefined ? <span className="tabular ml-1.5 text-fg-subtle">{t.n}</span> : null}
            </Link>
          );
        })}
      </nav>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <SearchBox placeholder="Search name, email, phone, reference" />
        <FilterSelect param="course" label="Any course" options={[...courses.map((c) => ({ value: c.id, label: c.title })), { value: "none", label: "Course not found" }]} />
        <FilterSelect param="kind" label="Applications and waitlist" options={[{ value: "application", label: "Applications" }, { value: "waitlist", label: "Waiting list" }]} />
      </div>
      <Card padded={false}>
        {rows.length ? (
          <>
            <Table>
              <thead>
                <tr>
                  <Th>Applicant</Th>
                  <Th>Course</Th>
                  <Th>Stage</Th>
                  <Th>Received</Th>
                </tr>
              </thead>
              <tbody>
                {rows.map((a) => (
                  <tr key={a.id} className={cn("hover:bg-paper/50", a.stage === "new" && "bg-accent-wash/30")}>
                    <Td>
                      <Link href={`/admin/applications/${a.id}`} className="font-medium underline-offset-4 hover:underline">
                        {a.name || a.email || a.ref}
                      </Link>
                      <span className="block max-w-md truncate text-[12.5px] text-fg-subtle">{[a.email, a.phone, a.ref].filter(Boolean).join(" · ")}</span>
                    </Td>
                    <Td className="text-fg-muted">
                      {a.course_content ? enTitle(a.course_content) : a.service || a.course_slug || "Unknown course"}
                      {a.kind === "waitlist" ? (
                        <Badge tone="neutral" className="ml-2">
                          Waiting list
                        </Badge>
                      ) : null}
                    </Td>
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
                ))}
              </tbody>
            </Table>
            <Pagination page={page} pageSize={APPLICATION_PAGE_SIZE} total={total} params={{ ...keep, stage: sp.stage }} base="/admin/applications" />
          </>
        ) : (
          <EmptyState
            icon={<ClipboardList className="h-5 w-5" />}
            title="No applications here"
            body={sp.q || sp.course || sp.kind ? "Try another search or filter." : sp.stage ? "Nothing at this stage." : "Applications sent from the course pages appear here as soon as they are submitted."}
          />
        )}
      </Card>
    </>
  );
}
