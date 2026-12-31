import { assertNotCrossSite, requirePermission } from "@/lib/server/auth";
import { api } from "@/lib/server/api";
import { all } from "@/lib/server/db";
import { audit } from "@/lib/server/audit";
import { csvResponse, isoDate, toCsv } from "@/lib/server/csv";
import { enquiryQuery, KIND_LABELS, STATUS_LABELS, type EnquiryRow, type EnquiryStatus } from "@/lib/server/enquiries";

export const dynamic = "force-dynamic";

export const GET = api(async (req: Request) => {
  assertNotCrossSite(req);
  const user = await requirePermission("enquiries.export");
  const u = new URL(req.url).searchParams;
  const get = (k: string) => u.get(k) ?? undefined;
  const q = enquiryQuery({ q: get("q"), status: get("status"), kind: get("kind"), assigned: get("assigned"), from: get("from"), to: get("to") });
  const rows = await all<EnquiryRow & { assignee: string | null }>(`SELECT e.*, COALESCE(NULLIF(u.name, ''), u.email) AS assignee ${q.sql} ORDER BY e.created_at`, ...q.params);
  const body = toCsv(
    ["Reference", "Received", "Type", "Status", "Name", "Email", "Company", "Position", "Service", "Company size", "Timeline", "Tools", "Message", "Language", "Page", "Assigned to", "Notification"],
    rows.map((e) => [e.ref, isoDate(e.created_at), KIND_LABELS[e.kind] ?? e.kind, STATUS_LABELS[e.status as EnquiryStatus] ?? e.status, e.name, e.email, e.company, e.position, e.service, e.size, e.timeline, e.tools, e.message, e.locale, e.page, e.assignee, e.notify_status])
  );
  await audit(user, { action: "enquiries.exported", summary: `Exported ${rows.length} enquiries` });
  return csvResponse(`anlytics-enquiries-${new Date().toISOString().slice(0, 10)}.csv`, body);
});
