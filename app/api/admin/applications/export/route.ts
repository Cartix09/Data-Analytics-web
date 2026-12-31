import { assertNotCrossSite, requirePermission } from "@/lib/server/auth";
import { api } from "@/lib/server/api";
import { audit } from "@/lib/server/audit";
import { csvResponse, isoDate, toCsv } from "@/lib/server/csv";
import { exportApplications } from "@/lib/server/applications";
import { enTitle } from "@/lib/server/courses-admin";
import { EXPERIENCE, FORMATS, STAGE_LABELS } from "@/lib/applications";
import { getDict } from "@/lib/i18n";

export const dynamic = "force-dynamic";

/** Applications as CSV, with the same filters as the list (open in Excel or Google Sheets). */
export const GET = api(async (req: Request) => {
  assertNotCrossSite(req);
  const user = await requirePermission("enquiries.export");
  const u = new URL(req.url).searchParams;
  const get = (k: string) => u.get(k) ?? undefined;
  const rows = await exportApplications({ q: get("q"), stage: get("stage"), course: get("course"), kind: get("kind"), from: get("from"), to: get("to") });
  const en = getDict("en").forms.application;
  const label = <T extends string>(list: readonly T[], map: Record<T, string>, v: string | null) => (v && (list as readonly string[]).includes(v) ? map[v as T] : (v ?? ""));
  const body = toCsv(
    ["Reference", "Received", "Type", "Stage", "Course", "Name", "Email", "WhatsApp or phone", "Experience", "Preferred format", "Questions or information", "Language", "Assigned to", "Student account", "Stage changed"],
    rows.map((a) => [
      a.ref,
      isoDate(a.created_at),
      a.kind === "waitlist" ? "Waiting list" : "Application",
      STAGE_LABELS[a.stage] ?? a.stage,
      a.course_content ? enTitle(a.course_content) : (a.service ?? a.course_slug ?? ""),
      a.name,
      a.email,
      a.phone,
      label(EXPERIENCE, en.experiences, a.experience),
      label(FORMATS, en.formats, a.learning_format),
      a.message,
      a.locale,
      a.assignee,
      a.app_user_id ? "Yes" : "",
      a.stage_changed_at ? isoDate(a.stage_changed_at) : "",
    ])
  );
  await audit(user, { action: "applications.exported", summary: `Exported ${rows.length} course applications` });
  return csvResponse(`anlytics-applications-${new Date().toISOString().slice(0, 10)}.csv`, body);
});
