import "server-only";
import { all, bumpContentVersion, first, stmt } from "./db";
import { newId } from "./crypto";
import { auditStmt } from "./audit";
import { ActionError, bool, optional, str } from "./actions";
import { isDay } from "@/lib/cms/validate";
import { parseAmount } from "@/lib/money";
import { enTitle } from "./courses-admin";
import type { SessionUser } from "./auth";

export const PAYMENT_STATUSES = ["paid", "pending", "complimentary", "not_recorded"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export interface PaymentInput {
  amountMinor: number;
  currency: string;
  paidOn: string;
  method: string | null;
  reference: string | null;
}

export interface EnrolInput {
  email: string;
  name: string;
  phone: string | null;
  locale: "az" | "en";
  courseId: string;
  full: boolean;
  moduleIds: string[];
  paymentStatus: PaymentStatus;
  /** A payment received outside the site, recorded with the enrolment. It marks the enrolment paid. */
  payment: PaymentInput | null;
  /** Where the enrolment came from, for the history, e.g. "From the Bootcamp page". */
  origin: string;
}

/**
 * The statements that enrol one person in one course, for a single batch:
 * the student account (reused by email, or created as invited), the
 * enrolment (reused for the course, or created), the modules granted, an
 * optional payment record, the enrolment history and the audit log.
 *
 * Access is only ever added: existing modules and full access are kept.
 * Team accounts are refused, so this can never change a team member's role.
 */
export async function enrolStatements(actor: SessionUser, input: EnrolInput) {
  const email = input.email.trim().toLowerCase();
  const course = await first<{ id: string; status: string; content: string }>(`SELECT id, status, content FROM courses WHERE id = ?`, input.courseId);
  if (!course || course.status === "archived") throw new ActionError("Choose an active course.");
  const title = enTitle(course.content);
  const modules = await all<{ id: string; content: string }>(`SELECT id, content FROM course_modules WHERE course_id = ? AND status <> 'archived'`, course.id);
  const valid = new Map(modules.map((m) => [m.id, enTitle(m.content)]));
  const picked = [...new Set(input.moduleIds)].filter((m) => valid.has(m));
  if (!input.full && !picked.length) throw new ActionError("Give full access or choose at least one module.", { module: "Choose at least one module." });

  const now = Date.now();
  const statements: D1PreparedStatement[] = [];
  const notes: string[] = [];

  const existing = await first<{ id: string; role: string; status: string; phone: string | null }>(`SELECT id, role, status, phone FROM users WHERE email = ?`, email);
  if (existing && existing.role !== "student") throw new ActionError("This email address belongs to a team member. Use a separate email for their student account.", { email: "A team member uses this email." });
  if (existing?.status === "suspended") throw new ActionError("A suspended student account uses this email. Restore it on the student's page first.", { email: "Suspended account." });
  const userId = existing?.id ?? newId();
  if (existing) {
    notes.push("Linked to the existing student account");
    if (!existing.phone && input.phone) statements.push(stmt(`UPDATE users SET phone = ?, updated_at = ? WHERE id = ?`, input.phone.slice(0, 40), now, userId));
  } else {
    statements.push(
      stmt(
        `INSERT INTO users (id, email, name, role, status, locale, phone, created_at, updated_at, invited_by) VALUES (?, ?, ?, 'student', 'invited', ?, ?, ?, ?, ?)`,
        userId, email, input.name.slice(0, 120), input.locale, input.phone?.slice(0, 40) ?? null, now, now, actor.id
      ),
      auditStmt(actor, { action: "student.created", entityType: "student", entityId: userId, summary: `Added student ${input.name || email} (${input.origin.toLowerCase()})` })
    );
    notes.push("Created a student account");
  }

  const pay: PaymentStatus = input.payment ? "paid" : input.paymentStatus;
  const enrollment = existing ? await first<{ id: string; status: string; full_access: number }>(`SELECT id, status, full_access FROM enrollments WHERE user_id = ? AND course_id = ?`, userId, course.id) : null;
  const enrollmentId = enrollment?.id ?? newId();
  const event = (action: string, summary: string) => stmt(`INSERT INTO enrollment_events (enrollment_id, at, actor_id, action, summary) VALUES (?, ?, ?, ?, ?)`, enrollmentId, now, actor.id, action, summary.slice(0, 500));
  const granted = picked.map((m) => `"${valid.get(m)}"`).join(", ");
  if (enrollment) {
    statements.push(
      stmt(
        `UPDATE enrollments SET status = 'active', full_access = MAX(full_access, ?), payment_status = CASE WHEN ? = 'not_recorded' THEN payment_status ELSE ? END, updated_at = ? WHERE id = ?`,
        input.full ? 1 : 0, pay, pay, now, enrollmentId
      ),
      event("access", [input.origin, enrollment.status !== "active" ? "Access restored" : "", input.full && !enrollment.full_access ? "Full course access granted" : "", granted ? `Granted ${granted}` : ""].filter(Boolean).join(". "))
    );
    notes.push(enrollment.status !== "active" ? "Restored their enrolment" : "Updated their enrolment");
  } else {
    statements.push(
      stmt(
        `INSERT INTO enrollments (id, user_id, course_id, status, full_access, payment_status, granted_by, created_at, updated_at) VALUES (?, ?, ?, 'active', ?, ?, ?, ?, ?)`,
        enrollmentId, userId, course.id, input.full ? 1 : 0, pay, actor.id, now, now
      ),
      event("enrolled", `${input.origin}. ${input.full ? "Full course access" : `Granted ${granted}`}`)
    );
    notes.push("Enrolled in the course");
  }
  statements.push(...picked.map((m) => stmt(`INSERT OR IGNORE INTO enrollment_modules (enrollment_id, module_id, granted_at, granted_by) VALUES (?, ?, ?, ?)`, enrollmentId, m, now, actor.id)));

  if (input.payment) statements.push(...paymentStatements(actor, { userId, payer: input.name || email, courseId: course.id, enrollmentId, payment: input.payment }));
  // The bootcamp's places left count paid enrolments: the public pages render again.
  statements.push(bumpContentVersion());

  statements.push(
    auditStmt(actor, {
      action: "enrollment.granted",
      entityType: "student",
      entityId: userId,
      summary: `Enrolled ${input.name || email} in "${title}"${input.full ? " with full access" : granted ? ` with ${granted}` : ""}${input.payment ? `, payment of ${(input.payment.amountMinor / 100).toFixed(2)} ${input.payment.currency} recorded` : ""}`,
    })
  );
  return { statements, userId, enrollmentId, notes, title, granted, existing: !!existing };
}

/** A payment received outside the site: its record, the enrolment marked paid, and the history. */
export function paymentStatements(actor: SessionUser, p: { userId: string; payer: string; courseId: string; enrollmentId: string | null; payment: PaymentInput }): D1PreparedStatement[] {
  const id = newId();
  const now = Date.now();
  return [
    stmt(
      `INSERT INTO payments (id, user_id, payer_label, course_id, amount_minor, currency, paid_on, method, reference, status, notes, recorded_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'received', NULL, ?, ?)`,
      id, p.userId, p.payer.slice(0, 160), p.courseId, p.payment.amountMinor, p.payment.currency, p.payment.paidOn, p.payment.method?.slice(0, 60) ?? null, p.payment.reference?.slice(0, 120) ?? null, actor.id, now
    ),
    ...(p.enrollmentId
      ? [
          stmt(`UPDATE enrollments SET payment_status = 'paid', updated_at = ? WHERE id = ?`, now, p.enrollmentId),
          stmt(`INSERT INTO enrollment_events (enrollment_id, at, actor_id, action, summary) VALUES (?, ?, ?, 'payment', ?)`, p.enrollmentId, now, actor.id, `Payment of ${(p.payment.amountMinor / 100).toFixed(2)} ${p.payment.currency} recorded`),
        ]
      : []),
    auditStmt(actor, { action: "payment.recorded", entityType: "student", entityId: p.userId, summary: `Recorded a payment of ${(p.payment.amountMinor / 100).toFixed(2)} ${p.payment.currency} from ${p.payer}` }),
  ];
}

/** The optional payment fields of an enrolment form ("record_payment" on). Null when it is off. */
export function readPayment(fd: FormData): PaymentInput | null {
  if (!bool(fd, "record_payment")) return null;
  const amountMinor = parseAmount(str(fd, "amount"));
  if (amountMinor === null || amountMinor <= 0) throw new ActionError("Enter the amount paid, for example 200 or 199.50.", { amount: "Enter the amount." });
  const currency = str(fd, "currency").toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) throw new ActionError("Choose the currency.", { currency: "Required." });
  const paidOn = str(fd, "paid_on");
  if (!isDay(paidOn)) throw new ActionError("Enter the day the payment arrived.", { paid_on: "Required." });
  return { amountMinor, currency, paidOn, method: optional(fd, "method"), reference: optional(fd, "reference") };
}
