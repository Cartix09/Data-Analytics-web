"use server";

import { redirect } from "next/navigation";
import { requireCourse, requirePermission, sendInvitation } from "@/lib/server/auth";
import { all, batch, bumpContentVersion, first, stmt } from "@/lib/server/db";
import { newId } from "@/lib/server/crypto";
import { auditStmt } from "@/lib/server/audit";
import { ActionError, bool, guarded, str, type ActionResult } from "@/lib/server/actions";
import { enTitle } from "@/lib/server/courses-admin";
import { getApplication } from "@/lib/server/applications";
import { resyncDrive } from "@/lib/server/drive";
import { STAGES, STAGE_LABELS, STAGE_TO_ENQUIRY_STATUS, type Stage } from "@/lib/applications";
import { paymentStatements, readPayment } from "@/lib/server/enrol";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const PAYMENT_STATUSES = ["paid", "pending", "complimentary", "not_recorded"] as const;

async function load(id: string) {
  const a = await getApplication(id);
  if (!a) throw new ActionError("This application no longer exists.");
  return a;
}

const activity = (id: string, actorId: string, kind: string, body: string) =>
  stmt(`INSERT INTO enquiry_activity (enquiry_id, at, actor_id, kind, body) VALUES (?, ?, ?, ?, ?)`, id, Date.now(), actorId, kind, body.slice(0, 4000));

/** Writes the stage, creating the application row if it is missing (never loses one). */
const stageStmt = (id: string, courseSlug: string, stage: Stage, now: number) =>
  stmt(
    `INSERT INTO course_applications (enquiry_id, course_slug, stage, stage_changed_at) VALUES (?, ?, ?, ?)
     ON CONFLICT (enquiry_id) DO UPDATE SET stage = excluded.stage, stage_changed_at = excluded.stage_changed_at`,
    id, courseSlug, stage, now
  );

export async function setApplicationStage(id: string, stage: Stage): Promise<ActionResult> {
  return guarded(async () => {
    const user = await requirePermission("enquiries.manage");
    if (!STAGES.includes(stage)) throw new ActionError("Choose a valid stage.");
    const a = await load(id);
    if (a.stage === stage) return { ok: true };
    if (stage === "enrolled" && !a.enrollment_id) throw new ActionError("Use Convert to student to enroll the applicant. That creates their access; this stage alone would not.");
    const now = Date.now();
    await batch([
      stageStmt(id, a.course_slug ?? "", stage, now),
      stmt(`UPDATE enquiries SET status = ?, updated_at = ? WHERE id = ?`, STAGE_TO_ENQUIRY_STATUS[stage], now, id),
      activity(id, user.id, "status", `Stage changed from ${STAGE_LABELS[a.stage]} to ${STAGE_LABELS[stage]}`),
      auditStmt(user, { action: "application.stage", entityType: "enquiry", entityId: id, summary: `Application ${a.ref}: ${STAGE_LABELS[stage]}` }),
    ]);
    return { ok: true, message: `Marked as ${STAGE_LABELS[stage]}.` };
  });
}

type Converted = { userId: string; devUrl?: string };

/**
 * Turns an application into a student with access to the course.
 *
 * Never duplicates: an existing student account with the applicant's
 * email is reused, and so is their enrollment in the course (one per
 * student and course). Modules chosen here are added to any access they
 * already have; nothing is removed. Staff accounts are refused, so an
 * application can never change a team member's role.
 */
export async function convertApplication(id: string, fd: FormData): Promise<ActionResult<Converted>> {
  return guarded<Converted>(async () => {
    const user = await requirePermission("students.manage");
    await requirePermission("access.manage");
    const a = await load(id);
    const email = (a.email ?? "").trim().toLowerCase();
    if (!email) throw new ActionError("This application has no email address, so no account can be created.");

    const courseId = str(fd, "course_id") || a.course_id || "";
    if (!courseId) throw new ActionError("Choose the course to enroll them in.", { course_id: "Required." });
    await requireCourse(user, courseId);
    const course = await first<{ id: string; slug: string; status: string; content: string }>(`SELECT id, slug, status, content FROM courses WHERE id = ?`, courseId);
    if (!course || course.status === "archived") throw new ActionError("Choose an active course.", { course_id: "Not available." });

    const full = bool(fd, "full_access");
    const pay = PAYMENT_STATUSES.find((s) => s === str(fd, "payment_status")) ?? "not_recorded";
    // Optional: the payment received outside the site, recorded with the enrolment.
    const payment = readPayment(fd);
    if (payment) await requirePermission("payments.manage");
    const expires = str(fd, "expires_on");
    if (expires && !DATE.test(expires)) throw new ActionError("Use a valid date for the expiry.", { expires_on: "Invalid date." });
    const modules = await all<{ id: string; content: string }>(`SELECT id, content FROM course_modules WHERE course_id = ? AND status <> 'archived'`, courseId);
    const valid = new Map(modules.map((m) => [m.id, enTitle(m.content)]));
    const picked = [...new Set(fd.getAll("module").map(String))].filter((m) => valid.has(m));

    const now = Date.now();
    const statements: D1PreparedStatement[] = [];
    const notes: string[] = [];

    // 1. The account: reuse by email, or create.
    const existing = await first<{ id: string; name: string; role: string; status: string; phone: string | null }>(`SELECT id, name, role, status, phone FROM users WHERE email = ?`, email);
    if (existing && existing.role !== "student") throw new ActionError("This email address belongs to a team member. Enroll them from the Students page with a separate student email instead.");
    if (existing?.status === "suspended") throw new ActionError("A suspended student account uses this email. Restore it on the student's page first.");
    const userId = existing?.id ?? newId();
    if (existing) {
      notes.push("Linked to the existing student account");
      if (!existing.phone && a.phone) statements.push(stmt(`UPDATE users SET phone = ?, updated_at = ? WHERE id = ?`, a.phone.slice(0, 40), now, userId));
    } else {
      statements.push(
        stmt(
          `INSERT INTO users (id, email, name, role, status, locale, phone, created_at, updated_at, invited_by) VALUES (?, ?, ?, 'student', 'invited', ?, ?, ?, ?, ?)`,
          userId, email, (a.name ?? "").slice(0, 120), a.locale === "az" ? "az" : "en", a.phone?.slice(0, 40) ?? null, now, now, user.id
        ),
        auditStmt(user, { action: "student.created", entityType: "student", entityId: userId, summary: `Added student ${a.name || email} from application ${a.ref}` })
      );
      notes.push("Created a student account");
    }

    // 2. The enrollment: reuse for this course, or create. Access is only ever added here.
    const enrollment = existing
      ? await first<{ id: string; status: string; full_access: number }>(`SELECT id, status, full_access FROM enrollments WHERE user_id = ? AND course_id = ?`, userId, courseId)
      : null;
    const enrollmentId = enrollment?.id ?? newId();
    const event = (action: string, summary: string) => stmt(`INSERT INTO enrollment_events (enrollment_id, at, actor_id, action, summary) VALUES (?, ?, ?, ?, ?)`, enrollmentId, now, user.id, action, summary.slice(0, 500));
    const granted = picked.map((m) => `"${valid.get(m)}"`).join(", ");
    if (enrollment) {
      statements.push(
        stmt(
          `UPDATE enrollments SET status = 'active', full_access = MAX(full_access, ?), payment_status = CASE WHEN ? = 'not_recorded' THEN payment_status ELSE ? END, expires_on = COALESCE(?, expires_on), updated_at = ? WHERE id = ?`,
          full ? 1 : 0, pay, pay, expires || null, now, enrollmentId
        ),
        event("access", [`From application ${a.ref}`, enrollment.status !== "active" ? "Access restored" : "", full && !enrollment.full_access ? "Full course access granted" : "", granted ? `Granted ${granted}` : ""].filter(Boolean).join(". "))
      );
      notes.push(enrollment.status !== "active" ? "Restored their existing enrollment" : "Updated their existing enrollment");
    } else {
      statements.push(
        stmt(
          `INSERT INTO enrollments (id, user_id, course_id, status, full_access, payment_status, expires_on, granted_by, created_at, updated_at) VALUES (?, ?, ?, 'active', ?, ?, ?, ?, ?, ?)`,
          enrollmentId, userId, courseId, full ? 1 : 0, pay, expires || null, user.id, now, now
        ),
        event("enrolled", `Enrolled from application ${a.ref}${full ? " with full course access" : granted ? `. Granted ${granted}` : ". No modules granted yet"}`)
      );
      notes.push("Enrolled in the course");
    }
    statements.push(...picked.map((m) => stmt(`INSERT OR IGNORE INTO enrollment_modules (enrollment_id, module_id, granted_at, granted_by) VALUES (?, ?, ?, ?)`, enrollmentId, m, now, user.id)));
    if (payment) statements.push(...paymentStatements(user, { userId, payer: a.name || email, courseId, enrollmentId, payment }));

    // 3. The application: enrolled, linked to the account and enrollment.
    statements.push(
      stmt(
        `INSERT INTO course_applications (enquiry_id, course_id, course_slug, stage, user_id, enrollment_id, stage_changed_at) VALUES (?, ?, ?, 'enrolled', ?, ?, ?)
         ON CONFLICT (enquiry_id) DO UPDATE SET course_id = excluded.course_id, course_slug = excluded.course_slug, stage = 'enrolled', user_id = excluded.user_id, enrollment_id = excluded.enrollment_id, stage_changed_at = excluded.stage_changed_at`,
        id, courseId, course.slug, userId, enrollmentId, now
      ),
      stmt(`UPDATE enquiries SET status = 'closed', updated_at = ? WHERE id = ?`, now, id),
      bumpContentVersion(),
      activity(id, user.id, "status", `Converted to a student: ${notes.join(", ").toLowerCase()} for "${enTitle(course.content)}"${full ? " with full access" : granted ? `, with ${granted}` : ""}`),
      auditStmt(user, { action: "application.converted", entityType: "student", entityId: userId, summary: `Converted application ${a.ref} into an enrollment in "${enTitle(course.content)}"` })
    );
    await batch(statements);

    // Drive videos: queue (or perform) the sharing the new access needs.
    await resyncDrive();

    let devUrl: string | undefined;
    let invited = false;
    if (bool(fd, "invite")) {
      const r = await sendInvitation(userId);
      invited = r.ok;
      devUrl = r.devUrl;
      if (!r.ok) return { ok: true, message: "Enrolled, but the invitation email could not be sent. Use Send sign-in invitation on their student page.", data: { userId } };
    }
    return { ok: true, message: invited ? (devUrl ? "Enrolled. Email is not set up locally: copy the link below." : "Enrolled and invitation sent.") : "Enrolled.", data: { userId, devUrl } };
  });
}

/** Personal data deletion on request. */
export async function deleteApplication(id: string): Promise<ActionResult> {
  return guarded(async () => {
    const user = await requirePermission("data.delete");
    const a = await load(id);
    await batch([stmt(`DELETE FROM enquiries WHERE id = ?`, id), auditStmt(user, { action: "application.deleted", entityType: "enquiry", entityId: id, summary: `Deleted application ${a.ref} and its personal data` })]);
    redirect("/admin/applications?flash=deleted");
  });
}
