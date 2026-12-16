"use server";

import { redirect } from "next/navigation";
import { requireCourse, requirePermission, revokeSessionsStmt, sendInvitation, type SessionUser } from "@/lib/server/auth";
import { all, batch, first, stmt, type SqlValue } from "@/lib/server/db";
import { newId } from "@/lib/server/crypto";
import { auditStmt } from "@/lib/server/audit";
import { ActionError, bool, guarded, optional, str, type ActionResult } from "@/lib/server/actions";
import { enTitle } from "@/lib/server/courses-admin";
import { resyncDrive } from "@/lib/server/drive";

/**
 * Students, enrollments and manual payments.
 *
 * Access is decided only by enrollments: an active enrollment, not expired,
 * with full access or explicitly granted modules. Payment records and the
 * enrollment's payment label never grant or remove access on their own.
 */

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const PAYMENT_STATUSES = ["paid", "pending", "complimentary", "not_recorded"] as const;
const label = (u: { name?: string | null; email: string }) => (u.name?.trim() ? u.name.trim() : u.email);

async function loadStudent(id: string) {
  const s = await first<{ id: string; email: string; name: string; status: string; last_login_at: number | null }>(`SELECT id, email, name, status, last_login_at FROM users WHERE id = ? AND role = 'student'`, id);
  if (!s) throw new ActionError("This student no longer exists.");
  return s;
}

function readProfile(fd: FormData) {
  const email = str(fd, "email").toLowerCase();
  const name = str(fd, "name").slice(0, 120);
  if (!EMAIL.test(email) || email.length > 200) throw new ActionError("Enter a valid email address.", { email: "Enter a valid email address." });
  const locale = str(fd, "locale") === "az" ? "az" : "en";
  return { email, name, locale, phone: optional(fd, "phone")?.slice(0, 40) ?? null, company: optional(fd, "company")?.slice(0, 120) ?? null };
}

/* ------------------------------------------------------------------ */
/* Students                                                            */
/* ------------------------------------------------------------------ */

type Created = { id: string; devUrl?: string; invited: boolean };
export async function createStudent(fd: FormData): Promise<ActionResult<Created>> {
  return guarded<Created>(async () => {
    const user = await requirePermission("students.manage");
    const p = readProfile(fd);
    if (await first(`SELECT 1 FROM users WHERE email = ?`, p.email)) throw new ActionError("Someone with this email address already exists.", { email: "Already in use." });
    const courseId = str(fd, "course_id");
    const id = newId();
    const now = Date.now();
    const statements = [
      stmt(`INSERT INTO users (id, email, name, role, status, locale, phone, company, created_at, updated_at, invited_by) VALUES (?, ?, ?, 'student', 'invited', ?, ?, ?, ?, ?, ?)`, id, p.email, p.name, p.locale, p.phone, p.company, now, now, user.id),
      auditStmt(user, { action: "student.created", entityType: "student", entityId: id, summary: `Added student ${label(p)}` }),
    ];
    if (courseId) {
      await requireCourse(user, courseId);
      const course = await first<{ content: string }>(`SELECT content FROM courses WHERE id = ?`, courseId);
      if (!course) throw new ActionError("Choose an existing course.");
      const full = bool(fd, "full_access");
      const pay = PAYMENT_STATUSES.find((s) => s === str(fd, "payment_status")) ?? "not_recorded";
      const eid = newId();
      statements.push(
        stmt(`INSERT INTO enrollments (id, user_id, course_id, status, full_access, payment_status, granted_by, created_at, updated_at) VALUES (?, ?, ?, 'active', ?, ?, ?, ?, ?)`, eid, id, courseId, full ? 1 : 0, pay, user.id, now, now),
        stmt(`INSERT INTO enrollment_events (enrollment_id, at, actor_id, action, summary) VALUES (?, ?, ?, 'enrolled', ?)`, eid, now, user.id, full ? "Enrolled with full course access" : "Enrolled. No modules granted yet")
      );
    }
    await batch(statements);
    if (courseId) await resyncDrive();
    let devUrl: string | undefined;
    let invited = false;
    if (bool(fd, "invite")) {
      const r = await sendInvitation(id);
      invited = r.ok;
      devUrl = r.devUrl;
      if (!r.ok) return { ok: true, message: "Student added, but the invitation email could not be sent. Use Resend invitation on their page.", data: { id, invited } };
    }
    return { ok: true, message: invited ? "Student added and invitation sent." : "Student added.", data: { id, devUrl, invited } };
  });
}

export async function updateStudent(id: string, fd: FormData): Promise<ActionResult> {
  return guarded(async () => {
    const user = await requirePermission("students.manage");
    const s = await loadStudent(id);
    const p = readProfile(fd);
    if (p.email !== s.email && (await first(`SELECT 1 FROM users WHERE email = ? AND id <> ?`, p.email, id))) throw new ActionError("Someone with this email address already exists.", { email: "Already in use." });
    await batch([
      stmt(`UPDATE users SET email = ?, name = ?, locale = ?, phone = ?, company = ?, updated_at = ? WHERE id = ?`, p.email, p.name, p.locale, p.phone, p.company, Date.now(), id),
      // A changed address must not keep working links issued to the old one.
      ...(p.email !== s.email ? [stmt(`UPDATE auth_tokens SET used_at = ? WHERE user_id = ? AND used_at IS NULL`, Date.now(), id)] : []),
      auditStmt(user, { action: "student.updated", entityType: "student", entityId: id, summary: `Updated the profile of ${label(p)}`, detail: p.email !== s.email ? { emailChanged: true } : undefined }),
    ]);
    // Drive videos are shared with the sign-in email unless another Google account is set.
    if (p.email !== s.email) await resyncDrive();
    return { ok: true, message: "Profile saved." };
  });
}

export async function setStudentStatus(id: string, status: "active" | "suspended"): Promise<ActionResult> {
  return guarded(async () => {
    const user = await requirePermission("students.manage");
    const s = await loadStudent(id);
    const next = status === "suspended" ? "suspended" : s.last_login_at ? "active" : "invited";
    await batch([
      stmt(`UPDATE users SET status = ?, updated_at = ? WHERE id = ?`, next, Date.now(), id),
      ...(status === "suspended" ? [revokeSessionsStmt(id), stmt(`UPDATE auth_tokens SET used_at = ? WHERE user_id = ? AND used_at IS NULL`, Date.now(), id)] : []),
      auditStmt(user, { action: status === "suspended" ? "student.suspended" : "student.restored", entityType: "student", entityId: id, summary: `${status === "suspended" ? "Suspended" : "Restored"} ${label(s)}` }),
    ]);
    await resyncDrive();
    return { ok: true, message: status === "suspended" ? "Suspended and signed out everywhere. Their enrollments are kept." : "Account restored." };
  });
}

export async function resendInvite(id: string): Promise<ActionResult<{ devUrl?: string }>> {
  return guarded(async () => {
    const user = await requirePermission("students.manage");
    const s = await loadStudent(id);
    if (s.status === "suspended") throw new ActionError("Restore the account before sending an invitation.");
    const r = await sendInvitation(id);
    await batch([auditStmt(user, { action: "student.invited", entityType: "student", entityId: id, summary: `Sent an invitation to ${label(s)}` })]);
    if (!r.ok) throw new ActionError("The invitation email could not be sent. Check Settings and status for email delivery.");
    return { ok: true, message: r.devUrl ? "Email is not set up locally: copy the link below." : `Invitation sent to ${s.email}. The link is valid for 7 days.`, data: { devUrl: r.devUrl } };
  });
}

export async function signOutStudent(id: string): Promise<ActionResult> {
  return guarded(async () => {
    const user = await requirePermission("students.manage");
    const s = await loadStudent(id);
    await batch([revokeSessionsStmt(id), auditStmt(user, { action: "student.signed_out", entityType: "student", entityId: id, summary: `Signed ${label(s)} out of every device` })]);
    return { ok: true, message: "Signed out of every device." };
  });
}

export async function addNote(id: string, fd: FormData): Promise<ActionResult> {
  return guarded(async () => {
    const user = await requirePermission("students.manage");
    await loadStudent(id);
    const body = str(fd, "body");
    if (!body) throw new ActionError("Write the note first.", { body: "Required." });
    if (body.length > 4000) throw new ActionError("Notes are limited to 4000 characters.");
    await batch([stmt(`INSERT INTO user_notes (id, user_id, body, author_id, created_at) VALUES (?, ?, ?, ?, ?)`, newId(), id, body, user.id, Date.now())]);
    return { ok: true, message: "Note added." };
  });
}

export async function deleteNote(noteId: string): Promise<ActionResult> {
  return guarded(async () => {
    await requirePermission("students.manage");
    await batch([stmt(`DELETE FROM user_notes WHERE id = ?`, noteId)]);
    return { ok: true, message: "Note deleted." };
  });
}

/**
 * Deletes the account and personal data: profile, notes, sessions, links,
 * enrollments and progress. Payment records are kept for accounting with
 * the payer name only (see docs/OPERATIONS.md, personal data).
 */
export async function deleteStudent(id: string, fd: FormData): Promise<ActionResult> {
  return guarded(async () => {
    const user = await requirePermission("data.delete");
    const s = await loadStudent(id);
    if (str(fd, "confirm").toLowerCase() !== s.email.toLowerCase()) throw new ActionError("Type the student's email address exactly to confirm.", { confirm: "Does not match." });
    await batch([
      // Remove the person from the activity log's wording before the account itself.
      stmt(`UPDATE audit_log SET summary = '[deleted student] ' || action, detail = NULL WHERE entity_type IN ('student', 'user') AND entity_id = ?`, id),
      stmt(`UPDATE audit_log SET actor_email = NULL WHERE actor_id = ? OR actor_email = ?`, id, s.email),
      stmt(`DELETE FROM users WHERE id = ?`, id),
      auditStmt(user, { action: "student.deleted", entityType: "student", entityId: id, summary: "Deleted a student account and its personal data" }),
    ]);
    // Their Drive access stays listed (without the person) until it is removed in Drive.
    await resyncDrive();
    redirect("/admin/students?flash=deleted");
  });
}

/* ------------------------------------------------------------------ */
/* Enrollments                                                         */
/* ------------------------------------------------------------------ */

async function loadEnrollment(id: string) {
  const e = await first<{ id: string; user_id: string; course_id: string; status: string; full_access: number; payment_status: string; expires_on: string | null; course: string; email: string; name: string }>(
    `SELECT e.id, e.user_id, e.course_id, e.status, e.full_access, e.payment_status, e.expires_on, c.content AS course, u.email, u.name FROM enrollments e JOIN courses c ON c.id = e.course_id JOIN users u ON u.id = e.user_id WHERE e.id = ?`,
    id
  );
  if (!e) throw new ActionError("This enrollment no longer exists.");
  return e;
}

async function forEnrollmentCourse(courseId: string): Promise<SessionUser> {
  const user = await requirePermission("access.manage");
  await requireCourse(user, courseId);
  return user;
}

const eventStmt = (enrollmentId: string, actor: SessionUser, action: string, summary: string) =>
  stmt(`INSERT INTO enrollment_events (enrollment_id, at, actor_id, action, summary) VALUES (?, ?, ?, ?, ?)`, enrollmentId, Date.now(), actor.id, action, summary.slice(0, 500));

export async function enrollStudent(userId: string, fd: FormData): Promise<ActionResult> {
  return guarded(async () => {
    const courseId = str(fd, "course_id");
    if (!courseId) throw new ActionError("Choose a course.", { course_id: "Required." });
    const user = await forEnrollmentCourse(courseId);
    const s = await loadStudent(userId);
    const course = await first<{ content: string; status: string }>(`SELECT content, status FROM courses WHERE id = ?`, courseId);
    if (!course || course.status === "archived") throw new ActionError("Choose an active course.");
    if (await first(`SELECT 1 FROM enrollments WHERE user_id = ? AND course_id = ?`, userId, courseId)) throw new ActionError("Already enrolled in this course. Change the existing enrollment below.");
    const full = bool(fd, "full_access");
    const pay = PAYMENT_STATUSES.find((x) => x === str(fd, "payment_status")) ?? "not_recorded";
    const id = newId();
    const now = Date.now();
    await batch([
      stmt(`INSERT INTO enrollments (id, user_id, course_id, status, full_access, payment_status, granted_by, created_at, updated_at) VALUES (?, ?, ?, 'active', ?, ?, ?, ?, ?)`, id, userId, courseId, full ? 1 : 0, pay, user.id, now, now),
      eventStmt(id, user, "enrolled", full ? "Enrolled with full course access" : "Enrolled. No modules granted yet"),
      auditStmt(user, { action: "enrollment.created", entityType: "student", entityId: userId, summary: `Enrolled ${label(s)} in "${enTitle(course.content)}"${full ? " with full access" : ""}` }),
    ]);
    await resyncDrive();
    return { ok: true, message: full ? "Enrolled with full access." : "Enrolled. Now choose the modules they can open." };
  });
}

/** Saves access for one enrollment: full access or selected modules, expiry and the payment label. */
export async function saveEnrollment(enrollmentId: string, fd: FormData): Promise<ActionResult> {
  return guarded(async () => {
    const e = await loadEnrollment(enrollmentId);
    const user = await forEnrollmentCourse(e.course_id);
    const full = bool(fd, "full_access");
    const expires = str(fd, "expires_on");
    if (expires && !DATE.test(expires)) throw new ActionError("Use a valid date for the expiry.", { expires_on: "Invalid date." });
    const pay = PAYMENT_STATUSES.find((x) => x === str(fd, "payment_status")) ?? "not_recorded";
    const modules = await all<{ id: string; content: string }>(`SELECT id, content FROM course_modules WHERE course_id = ? AND status <> 'archived'`, e.course_id);
    const valid = new Map(modules.map((m) => [m.id, enTitle(m.content)]));
    const wanted = new Set(fd.getAll("module").map(String).filter((m) => valid.has(m)));
    const current = new Set((await all<{ module_id: string }>(`SELECT module_id FROM enrollment_modules WHERE enrollment_id = ?`, enrollmentId)).map((r) => r.module_id));
    const add = [...wanted].filter((m) => !current.has(m));
    const remove = [...current].filter((m) => !wanted.has(m) && valid.has(m));
    const now = Date.now();
    const changes: string[] = [];
    if (!!e.full_access !== full) changes.push(full ? "Full course access granted" : "Full course access removed");
    if (add.length) changes.push(`Granted ${add.map((m) => `"${valid.get(m)}"`).join(", ")}`);
    if (remove.length) changes.push(`Removed ${remove.map((m) => `"${valid.get(m)}"`).join(", ")}`);
    if ((e.expires_on ?? "") !== expires) changes.push(expires ? `Access until ${expires}` : "No expiry");
    if (e.payment_status !== pay) changes.push(`Payment marked ${pay.replace("_", " ")}`);
    if (!changes.length) return { ok: true, message: "No changes." };
    const statements: D1PreparedStatement[] = [
      stmt(`UPDATE enrollments SET full_access = ?, expires_on = ?, payment_status = ?, updated_at = ? WHERE id = ?`, full ? 1 : 0, expires || null, pay, now, enrollmentId),
      ...add.map((m) => stmt(`INSERT OR IGNORE INTO enrollment_modules (enrollment_id, module_id, granted_at, granted_by) VALUES (?, ?, ?, ?)`, enrollmentId, m, now, user.id)),
      ...remove.map((m) => stmt(`DELETE FROM enrollment_modules WHERE enrollment_id = ? AND module_id = ?`, enrollmentId, m)),
      eventStmt(enrollmentId, user, "access", changes.join(". ")),
      auditStmt(user, { action: "enrollment.access", entityType: "student", entityId: e.user_id, summary: `${label(e)}, "${enTitle(e.course)}": ${changes.join(". ")}` }),
    ];
    await batch(statements);
    await resyncDrive();
    return { ok: true, message: "Access saved. It applies on their next page load." };
  });
}

export async function setEnrollmentStatus(enrollmentId: string, status: "active" | "suspended" | "revoked"): Promise<ActionResult> {
  return guarded(async () => {
    const e = await loadEnrollment(enrollmentId);
    const user = await forEnrollmentCourse(e.course_id);
    const word = status === "active" ? "Restored" : status === "suspended" ? "Paused" : "Revoked";
    await batch([
      stmt(`UPDATE enrollments SET status = ?, updated_at = ? WHERE id = ?`, status, Date.now(), enrollmentId),
      eventStmt(enrollmentId, user, status, `${word} access`),
      auditStmt(user, { action: `enrollment.${status}`, entityType: "student", entityId: e.user_id, summary: `${word} access of ${label(e)} to "${enTitle(e.course)}"` }),
    ]);
    await resyncDrive();
    return { ok: true, message: status === "active" ? "Access restored." : status === "suspended" ? "Access paused. Module choices are kept." : "Access revoked. Progress is kept in case you restore it." };
  });
}

/* ------------------------------------------------------------------ */
/* Payments                                                            */
/* ------------------------------------------------------------------ */

/** "1 200,50" or "1200.5" in major units to minor units. */
function parseAmount(raw: string): number | null {
  const s = raw.replace(/[\s ']/g, "");
  if (!/^\d+([.,]\d{1,2})?$/.test(s)) return null;
  const [whole, frac = ""] = s.split(/[.,]/);
  const n = Number(whole) * 100 + Number(frac.padEnd(2, "0"));
  return Number.isSafeInteger(n) && n <= 100_000_000_00 ? n : null;
}

export async function recordPayment(fd: FormData): Promise<ActionResult> {
  return guarded(async () => {
    const user = await requirePermission("payments.manage");
    const userId = str(fd, "user_id") || null;
    let payer = str(fd, "payer_label").slice(0, 160);
    if (userId) {
      const s = await loadStudent(userId);
      payer ||= label(s);
    }
    if (!payer) throw new ActionError("Enter who paid.", { payer_label: "Required." });
    const amount = parseAmount(str(fd, "amount"));
    if (amount === null) throw new ActionError("Enter the amount as a number, for example 1200 or 1200.50.", { amount: "Invalid amount." });
    const currency = str(fd, "currency").toUpperCase();
    if (!/^[A-Z]{3}$/.test(currency)) throw new ActionError("Choose the currency.", { currency: "Required." });
    const paidOn = str(fd, "paid_on");
    if (!DATE.test(paidOn)) throw new ActionError("Enter the payment date.", { paid_on: "Required." });
    const status = ["received", "pending", "refunded"].includes(str(fd, "status")) ? str(fd, "status") : "received";
    const courseId = str(fd, "course_id") || null;
    if (courseId && !(await first(`SELECT 1 FROM courses WHERE id = ?`, courseId))) throw new ActionError("Choose an existing course.");
    const id = newId();
    const statements: D1PreparedStatement[] = [
      stmt(
        `INSERT INTO payments (id, user_id, payer_label, course_id, amount_minor, currency, paid_on, method, reference, status, notes, recorded_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        id, userId, payer, courseId, amount, currency, paidOn, optional(fd, "method")?.slice(0, 60) ?? null, optional(fd, "reference")?.slice(0, 120) ?? null, status, optional(fd, "notes")?.slice(0, 1000) ?? null, user.id, Date.now()
      ),
      auditStmt(user, { action: "payment.recorded", entityType: userId ? "student" : "payment", entityId: userId ?? id, summary: `Recorded a payment of ${(amount / 100).toFixed(2)} ${currency} from ${payer}` }),
    ];
    // Optional and explicit: update the enrollment's payment label. Never changes access.
    if (userId && courseId && bool(fd, "mark_paid") && status === "received") {
      const e = await first<{ id: string; payment_status: string }>(`SELECT id, payment_status FROM enrollments WHERE user_id = ? AND course_id = ?`, userId, courseId);
      if (e && e.payment_status !== "paid") statements.push(stmt(`UPDATE enrollments SET payment_status = 'paid', updated_at = ? WHERE id = ?`, Date.now(), e.id), eventStmt(e.id, user, "payment", "Payment marked paid"));
    }
    await batch(statements);
    return { ok: true, message: "Payment recorded. Access is unchanged: grant modules in the enrollment." };
  });
}

export async function setPaymentStatus(id: string, status: "received" | "pending" | "refunded"): Promise<ActionResult> {
  return guarded(async () => {
    const user = await requirePermission("payments.manage");
    const p = await first<{ payer_label: string; user_id: string | null }>(`SELECT payer_label, user_id FROM payments WHERE id = ?`, id);
    if (!p) throw new ActionError("This payment no longer exists.");
    await batch([stmt(`UPDATE payments SET status = ? WHERE id = ?`, status, id), auditStmt(user, { action: "payment.status", entityType: p.user_id ? "student" : "payment", entityId: p.user_id ?? id, summary: `Marked a payment from ${p.payer_label} as ${status}` })]);
    return { ok: true, message: `Marked as ${status}.` };
  });
}

export async function deletePayment(id: string): Promise<ActionResult> {
  return guarded(async () => {
    const user = await requirePermission("payments.manage");
    if (user.role !== "owner" && user.role !== "admin") throw new ActionError("Only an owner or administrator can delete payments.");
    const p = await first<{ payer_label: string; amount_minor: number; currency: string; user_id: string | null }>(`SELECT payer_label, amount_minor, currency, user_id FROM payments WHERE id = ?`, id);
    if (!p) return { ok: true };
    const values: SqlValue[] = [id];
    await batch([
      stmt(`DELETE FROM payments WHERE id = ?`, ...values),
      auditStmt(user, { action: "payment.deleted", entityType: p.user_id ? "student" : "payment", entityId: p.user_id ?? id, summary: `Deleted a payment record of ${(p.amount_minor / 100).toFixed(2)} ${p.currency} from ${p.payer_label}` }),
    ]);
    return { ok: true, message: "Payment record deleted." };
  });
}
