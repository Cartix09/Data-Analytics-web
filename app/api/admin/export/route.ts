import { assertNotCrossSite, currentUser, AccessDeniedError } from "@/lib/server/auth";
import { api } from "@/lib/server/api";
import { all } from "@/lib/server/db";
import { audit } from "@/lib/server/audit";

export const dynamic = "force-dynamic";

/** Sessions, sign-in links and rate limits hold only transient secrets and are not exported. */
const TABLES = [
  "users", "user_notes", "audit_log", "media", "courses", "course_modules", "lessons", "lesson_resources",
  "enrollments", "enrollment_modules", "enrollment_events", "payments", "lesson_progress",
  "content_entries", "content_revisions", "app_meta", "enquiries", "enquiry_activity",
  // Added with the bootcamp and the learning platform: applications, Drive sharing, captions,
  // students' notes, quiz answers, study days and campaign events were missing from backups.
  "course_applications", "drive_grants", "lesson_captions", "lesson_notes", "quiz_attempts", "study_days", "campaign_events",
] as const;

export const GET = api(async (req: Request) => {
  assertNotCrossSite(req);
  const user = await currentUser();
  if (!user || user.role !== "owner") throw new AccessDeniedError("Only an owner can download a full backup.");
  const data: Record<string, unknown[]> = {};
  // One query per table, run together (D1 allows 50 queries per request on the Free plan).
  const rows = await Promise.all(TABLES.map((t) => all(`SELECT * FROM ${t}`)));
  TABLES.forEach((t, i) => (data[t] = rows[i]));
  await audit(user, { action: "data.exported", summary: "Downloaded a full JSON backup" });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  return new Response(JSON.stringify({ format: "anlytics-backup", version: 1, exportedAt: new Date().toISOString(), tables: data }), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": `attachment; filename="anlytics-backup-${stamp}.json"`, "Cache-Control": "private, no-store" },
  });
});
