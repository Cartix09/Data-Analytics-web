import type { Metadata } from "next";
import { History } from "lucide-react";
import { requireStaffPage } from "@/lib/server/auth";
import { all, first, type SqlValue } from "@/lib/server/db";
import { likeParam } from "@/lib/server/students-admin";
import { FilterSelect, SearchBox } from "@/components/admin/client";
import { Card, EmptyState, PageHeader, Pagination, Table, Td, Th, fmtDate } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Activity log" };

const PAGE = 50;
const AREAS: Record<string, string> = {
  auth: "Sign-ins",
  content: "Website content",
  course: "Courses",
  module: "Modules",
  lesson: "Lessons",
  student: "Students",
  enrollment: "Access",
  payment: "Payments",
  enquiry: "Enquiries",
  media: "Media",
  team: "Team",
  exports: "Data exports",
};

type SP = { q?: string; area?: string; actor?: string; page?: string };

export default async function ActivityPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireStaffPage("audit.view");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const where: string[] = [];
  const params: SqlValue[] = [];
  if (sp.q) { where.push(`(a.summary LIKE ? ESCAPE '\\' OR COALESCE(a.actor_email, '') LIKE ? ESCAPE '\\')`); params.push(likeParam(sp.q), likeParam(sp.q)); }
  if (sp.area === "exports") where.push(`a.action LIKE '%.exported'`);
  else if (sp.area && sp.area in AREAS) { where.push(`a.action LIKE ?`); params.push(`${sp.area}.%`); }
  if (sp.actor) { where.push(`a.actor_id = ?`); params.push(sp.actor); }
  const sql = `FROM audit_log a LEFT JOIN users u ON u.id = a.actor_id${where.length ? ` WHERE ${where.join(" AND ")}` : ""}`;
  const [rows, total, actors] = await Promise.all([
    all<{ id: number; at: number; action: string; summary: string; actor: string | null }>(`SELECT a.id, a.at, a.action, a.summary, COALESCE(NULLIF(u.name, ''), u.email, a.actor_email) AS actor ${sql} ORDER BY a.at DESC, a.id DESC LIMIT ? OFFSET ?`, ...params, PAGE, (page - 1) * PAGE),
    first<{ n: number }>(`SELECT COUNT(*) AS n ${sql}`, ...params),
    all<{ id: string; label: string }>(`SELECT id, COALESCE(NULLIF(name, ''), email) AS label FROM users WHERE role <> 'student' ORDER BY label`),
  ]);
  return (
    <>
      <PageHeader title="Activity log" description="Who changed what, and when. Entries cannot be edited or deleted from the panel." />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <SearchBox placeholder="Search activity" />
        <FilterSelect param="area" label="All areas" options={Object.entries(AREAS).map(([value, label]) => ({ value, label }))} />
        <FilterSelect param="actor" label="Anyone" options={actors.map((a) => ({ value: a.id, label: a.label }))} />
      </div>
      <Card padded={false}>
        {rows.length ? (
          <>
            <Table>
              <thead>
                <tr>
                  <Th>When</Th>
                  <Th>Who</Th>
                  <Th>What</Th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <Td className="tabular whitespace-nowrap text-fg-muted">{fmtDate(r.at, true)}</Td>
                    <Td className="whitespace-nowrap">{r.actor ?? <span className="text-fg-subtle">System or visitor</span>}</Td>
                    <Td>{r.summary}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <Pagination page={page} pageSize={PAGE} total={total?.n ?? 0} params={{ q: sp.q, area: sp.area, actor: sp.actor }} base="/admin/activity" />
          </>
        ) : (
          <EmptyState icon={<History className="h-5 w-5" />} title="No activity found" />
        )}
      </Card>
    </>
  );
}
