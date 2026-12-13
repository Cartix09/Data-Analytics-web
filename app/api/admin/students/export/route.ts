import { assertNotCrossSite, requirePermission } from "@/lib/server/auth";
import { api } from "@/lib/server/api";
import { all } from "@/lib/server/db";
import { audit } from "@/lib/server/audit";
import { csvResponse, isoDate, toCsv } from "@/lib/server/csv";
import { enTitle } from "@/lib/server/courses-admin";

export const dynamic = "force-dynamic";

export const GET = api(async (req: Request) => {
  assertNotCrossSite(req);
  const user = await requirePermission("students.manage");
  const rows = await all<{ id: string; email: string; name: string; status: string; company: string | null; phone: string | null; locale: string; created_at: number; last_login_at: number | null; courses: string | null }>(
    `SELECT u.id, u.email, u.name, u.status, u.company, u.phone, u.locale, u.created_at, u.last_login_at,
       (SELECT json_group_array(json_object('c', c.content, 's', e.status, 'f', e.full_access, 'p', e.payment_status, 'x', e.expires_on)) FROM enrollments e JOIN courses c ON c.id = e.course_id WHERE e.user_id = u.id) AS courses
     FROM users u WHERE u.role = 'student' ORDER BY u.created_at`
  );
  const body = toCsv(
    ["Name", "Email", "Status", "Company", "Phone", "Language", "Added", "Last sign-in", "Enrollments"],
    rows.map((r) => {
      const list = (JSON.parse(r.courses ?? "[]") as { c: string; s: string; f: number; p: string; x: string | null }[])
        .map((e) => `${enTitle(e.c)} (${e.s}${e.f ? ", full access" : ""}, ${e.p.replace("_", " ")}${e.x ? `, until ${e.x}` : ""})`)
        .join("; ");
      return [r.name, r.email, r.status, r.company, r.phone, r.locale, isoDate(r.created_at), isoDate(r.last_login_at), list];
    })
  );
  await audit(user, { action: "students.exported", summary: `Exported the student list (${rows.length} students)` });
  return csvResponse(`anlytics-students-${new Date().toISOString().slice(0, 10)}.csv`, body);
});
