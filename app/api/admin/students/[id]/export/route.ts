import { NextResponse } from "next/server";
import { assertNotCrossSite, requirePermission } from "@/lib/server/auth";
import { api } from "@/lib/server/api";
import { all, first, titleOnly } from "@/lib/server/db";
import { audit } from "@/lib/server/audit";
import { enTitle } from "@/lib/server/courses-admin";

export const dynamic = "force-dynamic";

/** Everything stored about one student, as JSON (a data subject access request). */
export const GET = api(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  assertNotCrossSite(req);
  const user = await requirePermission("data.export");
  const { id } = await params;
  const profile = await first<Record<string, unknown>>(`SELECT id, email, name, role, status, locale, phone, company, google_email, google_email_requested, created_at, updated_at, last_login_at FROM users WHERE id = ? AND role = 'student'`, id);
  if (!profile) return NextResponse.json({ ok: false, error: "Not found." }, { status: 404 });
  const [enrollments, modules, events, progress, payments, notes, sessions, driveAccess, applications] = await Promise.all([
    all<{ id: string; course: string; status: string; full_access: number; payment_status: string; expires_on: string | null; created_at: number; updated_at: number }>(
      `SELECT e.id, ${titleOnly("c.content")} AS course, e.status, e.full_access, e.payment_status, e.expires_on, e.created_at, e.updated_at FROM enrollments e JOIN courses c ON c.id = e.course_id WHERE e.user_id = ?`,
      id
    ),
    all<{ enrollment_id: string; module: string; granted_at: number }>(`SELECT g.enrollment_id, m.content AS module, g.granted_at FROM enrollment_modules g JOIN course_modules m ON m.id = g.module_id JOIN enrollments e ON e.id = g.enrollment_id WHERE e.user_id = ?`, id),
    all<{ enrollment_id: string; at: number; summary: string }>(`SELECT ev.enrollment_id, ev.at, ev.summary FROM enrollment_events ev JOIN enrollments e ON e.id = ev.enrollment_id WHERE e.user_id = ?`, id),
    all<{ lesson: string; completed_at: number | null; position_seconds: number; updated_at: number }>(`SELECT ${titleOnly("l.content")} AS lesson, p.completed_at, p.position_seconds, p.updated_at FROM lesson_progress p JOIN lessons l ON l.id = p.lesson_id WHERE p.user_id = ?`, id),
    all<Record<string, unknown>>(`SELECT payer_label, amount_minor, currency, paid_on, method, reference, status, notes, created_at FROM payments WHERE user_id = ?`, id),
    all<Record<string, unknown>>(`SELECT body, created_at FROM user_notes WHERE user_id = ?`, id),
    all<Record<string, unknown>>(`SELECT created_at, last_seen_at, expires_at, revoked_at, user_agent FROM sessions WHERE user_id = ?`, id),
    all<Record<string, unknown>>(`SELECT file_id, google_email, state, method, created_at, updated_at FROM drive_grants WHERE user_id = ?`, id),
    all<Record<string, unknown>>(
      `SELECT e.ref, e.kind, e.created_at, a.course_slug, a.phone, a.experience, a.learning_format, a.stage, e.message FROM course_applications a JOIN enquiries e ON e.id = a.enquiry_id WHERE a.user_id = ? OR lower(e.email) = lower(?)`,
      id,
      String(profile.email)
    ),
  ]);
  const iso = (ms: unknown) => (typeof ms === "number" ? new Date(ms).toISOString() : ms ?? null);
  const data = {
    exportedAt: new Date().toISOString(),
    controller: "ANLYTICS (anlytics.pl)",
    profile: { ...profile, created_at: iso(profile.created_at), updated_at: iso(profile.updated_at), last_login_at: iso(profile.last_login_at) },
    enrollments: enrollments.map((e) => ({
      course: enTitle(e.course),
      status: e.status,
      fullAccess: !!e.full_access,
      paymentLabel: e.payment_status,
      accessUntil: e.expires_on,
      created: iso(e.created_at),
      updated: iso(e.updated_at),
      modules: modules.filter((m) => m.enrollment_id === e.id).map((m) => ({ module: enTitle(m.module), granted: iso(m.granted_at) })),
      history: events.filter((v) => v.enrollment_id === e.id).map((v) => ({ at: iso(v.at), summary: v.summary })),
    })),
    progress: progress.map((p) => ({ lesson: enTitle(p.lesson), completed: iso(p.completed_at), videoPositionSeconds: p.position_seconds, updated: iso(p.updated_at) })),
    payments: payments.map((p) => ({ ...p, amount: Number(p.amount_minor) / 100, amount_minor: undefined, created_at: iso(p.created_at) })),
    internalNotes: notes.map((n) => ({ ...n, created_at: iso(n.created_at) })),
    signIns: sessions.map((s) => ({ started: iso(s.created_at), lastSeen: iso(s.last_seen_at), expires: iso(s.expires_at), ended: iso(s.revoked_at), device: s.user_agent })),
    // Which Google account the course videos in Google Drive are shared with.
    googleDriveAccess: driveAccess.map((g) => ({ driveFileId: g.file_id, googleAccount: g.google_email, state: g.state, method: g.method, created: iso(g.created_at), updated: iso(g.updated_at) })),
    courseApplications: applications.map((a) => ({ ...a, created_at: iso(a.created_at) })),
  };
  await audit(user, { action: "student.exported", entityType: "student", entityId: id, summary: "Exported a student's personal data" });
  return new Response(JSON.stringify(data, null, 2), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": `attachment; filename="student-data-${id.slice(0, 8)}.json"`, "Cache-Control": "private, no-store" },
  });
});
