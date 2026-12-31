import { assertNotCrossSite, requirePermission } from "@/lib/server/auth";
import { api } from "@/lib/server/api";
import { all } from "@/lib/server/db";
import { audit } from "@/lib/server/audit";
import { csvResponse, isoDate, toCsv } from "@/lib/server/csv";
import { enTitle } from "@/lib/server/courses-admin";
import { paymentQuery, type PaymentRow } from "@/lib/server/students-admin";

export const dynamic = "force-dynamic";

export const GET = api(async (req: Request) => {
  assertNotCrossSite(req);
  const user = await requirePermission("payments.view");
  const u = new URL(req.url).searchParams;
  const q = paymentQuery({ q: u.get("q") ?? undefined, status: u.get("status") ?? undefined, course: u.get("course") ?? undefined, from: u.get("from") ?? undefined, to: u.get("to") ?? undefined });
  const rows = await all<PaymentRow & { email: string | null }>(`${q.select} ${q.sql} ORDER BY p.paid_on, p.created_at`, ...q.params);
  const body = toCsv(
    ["Date paid", "Paid by", "Student email", "Course", "Amount", "Currency", "Status", "Method", "Reference", "Notes", "Recorded by", "Recorded at"],
    rows.map((r) => [r.paid_on, r.payer_label, r.email, r.course ? enTitle(r.course) : "", (r.amount_minor / 100).toFixed(2), r.currency, r.status, r.method, r.reference, r.notes, r.recorded_by, isoDate(r.created_at)])
  );
  await audit(user, { action: "payments.exported", summary: `Exported ${rows.length} payment records` });
  return csvResponse(`anlytics-payments-${new Date().toISOString().slice(0, 10)}.csv`, body);
});
