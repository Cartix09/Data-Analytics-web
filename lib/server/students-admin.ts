import "server-only";
import { all, first, placeholders, type SqlValue, titleOnly, likeParam } from "./db";
import type { SessionUser } from "./auth";
import { enTitle } from "./courses-admin";

export const PAGE_SIZE = 25;
export const today = () => new Date().toISOString().slice(0, 10);
export { likeParam } from "./db";

/** Instructors see only students enrolled in courses assigned to them. */
function studentScope(user: SessionUser): { sql: string; params: SqlValue[] } {
  return user.role === "instructor"
    ? { sql: ` AND u.id IN (SELECT e.user_id FROM enrollments e JOIN courses c ON c.id = e.course_id WHERE c.instructor_id = ?)`, params: [user.id] }
    : { sql: "", params: [] };
}
const courseScope = (user: SessionUser): { sql: string; params: SqlValue[] } => (user.role === "instructor" ? { sql: ` AND c.instructor_id = ?`, params: [user.id] } : { sql: "", params: [] });

export interface StudentListRow {
  id: string;
  email: string;
  name: string;
  status: "invited" | "active" | "suspended";
  company: string | null;
  created_at: number;
  last_login_at: number | null;
  courses: number;
  last_activity: number | null;
}

export async function listStudents(user: SessionUser, f: { q?: string; status?: string; course?: string; sort?: string; page: number }) {
  const where = [`u.role = 'student'`];
  const params: SqlValue[] = [];
  if (f.q) {
    where.push(`(u.email LIKE ? ESCAPE '\\' OR u.name LIKE ? ESCAPE '\\' OR COALESCE(u.company, '') LIKE ? ESCAPE '\\')`);
    const like = likeParam(f.q);
    params.push(like, like, like);
  }
  if (f.status && ["invited", "active", "suspended"].includes(f.status)) {
    where.push(`u.status = ?`);
    params.push(f.status);
  }
  if (f.course) {
    where.push(`u.id IN (SELECT user_id FROM enrollments WHERE course_id = ?)`);
    params.push(f.course);
  }
  const s = studentScope(user);
  const cs = courseScope(user);
  const order =
    {
      name: `COALESCE(NULLIF(u.name, ''), u.email) COLLATE NOCASE ASC`,
      "-name": `COALESCE(NULLIF(u.name, ''), u.email) COLLATE NOCASE DESC`,
      created: `u.created_at ASC`,
      "-created": `u.created_at DESC`,
      active: `last_activity ASC NULLS FIRST`,
      "-active": `last_activity DESC NULLS LAST`,
    }[f.sort ?? ""] ?? `u.created_at DESC`;
  const whereSql = where.join(" AND ") + s.sql;
  const [rows, total] = await Promise.all([
    all<StudentListRow>(
      `SELECT u.id, u.email, u.name, u.status, u.company, u.created_at, u.last_login_at,
         (SELECT COUNT(*) FROM enrollments e JOIN courses c ON c.id = e.course_id WHERE e.user_id = u.id AND e.status = 'active'${cs.sql}) AS courses,
         (SELECT MAX(p.updated_at) FROM lesson_progress p WHERE p.user_id = u.id) AS last_activity
       FROM users u WHERE ${whereSql} ORDER BY ${order} LIMIT ? OFFSET ?`,
      ...params,
      ...s.params,
      ...cs.params,
      PAGE_SIZE,
      (f.page - 1) * PAGE_SIZE
    ),
    first<{ n: number }>(`SELECT COUNT(*) AS n FROM users u WHERE ${whereSql}`, ...params, ...s.params),
  ]);
  return { rows, total: total?.n ?? 0 };
}

export interface StudentRow {
  id: string;
  email: string;
  name: string;
  role: string;
  status: "invited" | "active" | "suspended";
  locale: "en" | "az";
  phone: string | null;
  company: string | null;
  /** Google account the student's Drive videos are shared with; null: the sign-in email. */
  google_email: string | null;
  /** Proposed by the student in the portal, waiting for staff to confirm. */
  google_email_requested: string | null;
  created_at: number;
  updated_at: number;
  last_login_at: number | null;
}

export async function getStudent(user: SessionUser, id: string) {
  const s = studentScope(user);
  return first<StudentRow>(`SELECT u.id, u.email, u.name, u.role, u.status, u.locale, u.phone, u.company, u.google_email, u.google_email_requested, u.created_at, u.updated_at, u.last_login_at FROM users u WHERE u.id = ? AND u.role = 'student'${s.sql}`, id, ...s.params);
}

export interface EnrollmentView {
  id: string;
  course_id: string;
  course_title: string;
  course_slug: string;
  course_status: string;
  status: "active" | "suspended" | "revoked";
  full_access: boolean;
  payment_status: string;
  expires_on: string | null;
  created_at: number;
  updated_at: number;
  modules: { id: string; title: string; status: string; granted: boolean }[];
  progress: { completed: number; total: number };
  events: { at: number; summary: string; actor: string | null }[];
}

export async function studentEnrollments(user: SessionUser, userId: string): Promise<EnrollmentView[]> {
  const cs = courseScope(user);
  const rows = await all<{ id: string; course_id: string; content: string; slug: string; cstatus: string; status: EnrollmentView["status"]; full_access: number; payment_status: string; expires_on: string | null; created_at: number; updated_at: number }>(
    `SELECT e.id, e.course_id, ${titleOnly("c.content")} AS content, c.slug, c.status AS cstatus, e.status, e.full_access, e.payment_status, e.expires_on, e.created_at, e.updated_at
       FROM enrollments e JOIN courses c ON c.id = e.course_id WHERE e.user_id = ?${cs.sql} ORDER BY e.created_at`,
    userId,
    ...cs.params
  );
  if (!rows.length) return [];
  const courseIds = [...new Set(rows.map((r) => r.course_id))];
  const enrollmentIds = rows.map((r) => r.id);
  const [modules, grants, lessons, done, events] = await Promise.all([
    all<{ id: string; course_id: string; content: string; status: string }>(`SELECT id, course_id, content, status FROM course_modules WHERE course_id IN (${placeholders(courseIds.length)}) AND status <> 'archived' ORDER BY position`, ...courseIds),
    all<{ enrollment_id: string; module_id: string }>(`SELECT enrollment_id, module_id FROM enrollment_modules WHERE enrollment_id IN (${placeholders(enrollmentIds.length)})`, ...enrollmentIds),
    all<{ id: string; module_id: string }>(
      `SELECT l.id, l.module_id FROM lessons l JOIN course_modules m ON m.id = l.module_id WHERE m.course_id IN (${placeholders(courseIds.length)}) AND l.status = 'published' AND m.status = 'published'`,
      ...courseIds
    ),
    all<{ lesson_id: string }>(`SELECT lesson_id FROM lesson_progress WHERE user_id = ? AND completed_at IS NOT NULL`, userId),
    all<{ enrollment_id: string; at: number; summary: string; actor: string | null }>(
      `SELECT ev.enrollment_id, ev.at, ev.summary, COALESCE(NULLIF(u.name, ''), u.email) AS actor FROM enrollment_events ev LEFT JOIN users u ON u.id = ev.actor_id WHERE ev.enrollment_id IN (${placeholders(enrollmentIds.length)}) ORDER BY ev.at DESC LIMIT 200`,
      ...enrollmentIds
    ),
  ]);
  const doneSet = new Set(done.map((d) => d.lesson_id));
  return rows.map((r) => {
    const granted = new Set(grants.filter((g) => g.enrollment_id === r.id).map((g) => g.module_id));
    const mods = modules.filter((m) => m.course_id === r.course_id);
    const open = new Set(mods.filter((m) => m.status === "published" && (r.full_access || granted.has(m.id))).map((m) => m.id));
    const inScope = lessons.filter((l) => open.has(l.module_id));
    return {
      id: r.id,
      course_id: r.course_id,
      course_title: enTitle(r.content),
      course_slug: r.slug,
      course_status: r.cstatus,
      status: r.status,
      full_access: !!r.full_access,
      payment_status: r.payment_status,
      expires_on: r.expires_on,
      created_at: r.created_at,
      updated_at: r.updated_at,
      modules: mods.map((m) => ({ id: m.id, title: enTitle(m.content), status: m.status, granted: granted.has(m.id) })),
      progress: { completed: inScope.filter((l) => doneSet.has(l.id)).length, total: inScope.length },
      events: events.filter((e) => e.enrollment_id === r.id).slice(0, 12),
    };
  });
}

export async function studentNotes(userId: string) {
  return all<{ id: string; body: string; created_at: number; author: string | null }>(
    `SELECT n.id, n.body, n.created_at, COALESCE(NULLIF(u.name, ''), u.email) AS author FROM user_notes n LEFT JOIN users u ON u.id = n.author_id WHERE n.user_id = ? ORDER BY n.created_at DESC`,
    userId
  );
}

export async function recentProgress(userId: string) {
  return all<{ lesson_id: string; content: string; module: string; course: string; completed_at: number | null; updated_at: number }>(
    `SELECT p.lesson_id, ${titleOnly("l.content")} AS content, ${titleOnly("m.content")} AS module, ${titleOnly("c.content")} AS course, p.completed_at, p.updated_at
       FROM lesson_progress p JOIN lessons l ON l.id = p.lesson_id JOIN course_modules m ON m.id = l.module_id JOIN courses c ON c.id = m.course_id
      WHERE p.user_id = ? ORDER BY p.updated_at DESC LIMIT 10`,
    userId
  );
}

/** Courses a person may enroll students in. */
export async function enrollableCourses(user: SessionUser) {
  const cs = courseScope(user);
  const rows = await all<{ id: string; content: string; status: string }>(`SELECT c.id, ${titleOnly("c.content")} AS content, c.status FROM courses c WHERE c.status <> 'archived'${cs.sql} ORDER BY c.position`, ...cs.params);
  return rows.map((r) => ({ value: r.id, label: `${enTitle(r.content)}${r.status === "draft" ? " (draft)" : ""}` }));
}

/* ------------------------------------------------------------------ */
/* Enrollments overview                                                */
/* ------------------------------------------------------------------ */

export async function listEnrollments(user: SessionUser, f: { q?: string; course?: string; status?: string; payment?: string; expiring?: string; page: number }) {
  const where = ["1 = 1"];
  const params: SqlValue[] = [];
  if (f.q) {
    const like = likeParam(f.q);
    where.push(`(u.email LIKE ? ESCAPE '\\' OR u.name LIKE ? ESCAPE '\\')`);
    params.push(like, like);
  }
  if (f.course) { where.push(`e.course_id = ?`); params.push(f.course); }
  if (f.status && ["active", "suspended", "revoked"].includes(f.status)) { where.push(`e.status = ?`); params.push(f.status); }
  if (f.payment && ["paid", "pending", "complimentary", "not_recorded"].includes(f.payment)) { where.push(`e.payment_status = ?`); params.push(f.payment); }
  if (f.expiring === "soon") {
    const t = today();
    const in30 = new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10);
    where.push(`e.expires_on IS NOT NULL AND e.expires_on >= ? AND e.expires_on <= ? AND e.status = 'active'`);
    params.push(t, in30);
  } else if (f.expiring === "expired") {
    where.push(`e.expires_on IS NOT NULL AND e.expires_on < ?`);
    params.push(today());
  }
  const cs = courseScope(user);
  const whereSql = where.join(" AND ") + cs.sql;
  const base = `FROM enrollments e JOIN users u ON u.id = e.user_id JOIN courses c ON c.id = e.course_id WHERE ${whereSql}`;
  const [rows, total] = await Promise.all([
    all<{ id: string; user_id: string; email: string; name: string; course: string; status: string; full_access: number; payment_status: string; expires_on: string | null; updated_at: number; granted: number; modules: number }>(
      `SELECT e.id, e.user_id, u.email, u.name, ${titleOnly("c.content")} AS course, e.status, e.full_access, e.payment_status, e.expires_on, e.updated_at,
         (SELECT COUNT(*) FROM enrollment_modules g JOIN course_modules m ON m.id = g.module_id WHERE g.enrollment_id = e.id AND m.status = 'published') AS granted,
         (SELECT COUNT(*) FROM course_modules m WHERE m.course_id = e.course_id AND m.status = 'published') AS modules
       ${base} ORDER BY e.updated_at DESC LIMIT ? OFFSET ?`,
      ...params,
      ...cs.params,
      PAGE_SIZE,
      (f.page - 1) * PAGE_SIZE
    ),
    first<{ n: number }>(`SELECT COUNT(*) AS n ${base}`, ...params, ...cs.params),
  ]);
  return { rows: rows.map((r) => ({ ...r, course: enTitle(r.course) })), total: total?.n ?? 0 };
}

/* ------------------------------------------------------------------ */
/* Payments                                                            */
/* ------------------------------------------------------------------ */

export interface PaymentRow {
  id: string;
  user_id: string | null;
  payer_label: string;
  course_id: string | null;
  course: string | null;
  amount_minor: number;
  currency: string;
  paid_on: string;
  method: string | null;
  reference: string | null;
  status: "received" | "pending" | "refunded";
  notes: string | null;
  recorded_by: string | null;
  created_at: number;
}

export function paymentQuery(f: { q?: string; status?: string; course?: string; from?: string; to?: string; userId?: string }) {
  const where = ["1 = 1"];
  const params: SqlValue[] = [];
  if (f.userId) { where.push(`p.user_id = ?`); params.push(f.userId); }
  if (f.q) {
    const like = likeParam(f.q);
    where.push(`(p.payer_label LIKE ? ESCAPE '\\' OR COALESCE(p.reference, '') LIKE ? ESCAPE '\\' OR COALESCE(u.email, '') LIKE ? ESCAPE '\\')`);
    params.push(like, like, like);
  }
  if (f.status && ["received", "pending", "refunded"].includes(f.status)) { where.push(`p.status = ?`); params.push(f.status); }
  if (f.course) { where.push(`p.course_id = ?`); params.push(f.course); }
  if (f.from && /^\d{4}-\d{2}-\d{2}$/.test(f.from)) { where.push(`p.paid_on >= ?`); params.push(f.from); }
  if (f.to && /^\d{4}-\d{2}-\d{2}$/.test(f.to)) { where.push(`p.paid_on <= ?`); params.push(f.to); }
  return {
    sql: `FROM payments p LEFT JOIN users u ON u.id = p.user_id LEFT JOIN courses c ON c.id = p.course_id LEFT JOIN users r ON r.id = p.recorded_by WHERE ${where.join(" AND ")}`,
    params,
    select: `SELECT p.id, p.user_id, p.payer_label, p.course_id, ${titleOnly("c.content")} AS course, p.amount_minor, p.currency, p.paid_on, p.method, p.reference, p.status, p.notes, COALESCE(NULLIF(r.name, ''), r.email) AS recorded_by, p.created_at, u.email AS email`,
  };
}

export async function listPayments(f: Parameters<typeof paymentQuery>[0] & { page: number }) {
  const q = paymentQuery(f);
  const [rows, total, totals] = await Promise.all([
    all<PaymentRow & { email: string | null }>(`${q.select} ${q.sql} ORDER BY p.paid_on DESC, p.created_at DESC LIMIT ? OFFSET ?`, ...q.params, PAGE_SIZE, (f.page - 1) * PAGE_SIZE),
    first<{ n: number }>(`SELECT COUNT(*) AS n ${q.sql}`, ...q.params),
    all<{ currency: string; status: string; total: number }>(`SELECT p.currency, p.status, SUM(p.amount_minor) AS total ${q.sql} GROUP BY p.currency, p.status`, ...q.params),
  ]);
  return { rows: rows.map((r) => ({ ...r, course: r.course ? enTitle(r.course) : null })), total: total?.n ?? 0, totals };
}

export const studentPayments = (userId: string) => listPayments({ userId, page: 1 }).then((r) => r.rows);
