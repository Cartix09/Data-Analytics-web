import "server-only";
import { all, batch, first, run, stmt } from "./db";
import { newId } from "./crypto";
import { inboxConfigured, sendEmail } from "@/lib/email";
import { internalEmail, type Block, type Row } from "@/lib/email-templates";
import { logEnquiry, webhookConfigured } from "@/lib/enquiry-log";

/**
 * Every public form submission is stored here first. The visitor sees
 * success only after the row is committed; the team notification (email,
 * optional Google Sheets mirror) follows in the background and its outcome
 * is recorded, so a failed email can be retried from the admin panel
 * without creating a duplicate enquiry or a duplicate email.
 */

export const ENQUIRY_STATUSES = ["new", "contacted", "qualified", "proposal", "accepted", "closed", "archived"] as const;
export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number];
export const STATUS_LABELS: Record<EnquiryStatus, string> = {
  new: "New",
  contacted: "Contacted",
  qualified: "Qualified",
  proposal: "Proposal sent",
  accepted: "Accepted",
  closed: "Closed",
  archived: "Archived",
};

export const KIND_LABELS: Record<string, string> = {
  enquiry: "Project enquiry",
  training: "Corporate training",
  contact: "Message",
  contact_course: "Message about courses",
  contact_consulting: "Message about consulting",
  contact_corporate: "Message about corporate training",
  contact_other: "Message",
  application: "Course application",
  waitlist: "Course waitlist",
  availability: "Student availability",
  newsletter: "Newsletter",
};

/** Rendering details kept with the enquiry, so a notification can be re-sent exactly. */
export interface EnquiryDetails {
  label: string;
  subject: string;
  headline: string;
  rows: Row[];
  blocks: Block[];
}

/** What a course application adds to its enquiry (table course_applications). */
export interface ApplicationFields {
  courseId: string | null;
  courseSlug: string;
  phone?: string;
  experience?: string;
  format?: string;
  /** Applications from a campaign page (/bootcamp): what was asked for and where the visitor came from. */
  campaign?: CampaignRequest;
}

export interface CampaignRequest {
  campaign: "bootcamp";
  intent: "join" | "free" | "modules";
  modules: { id?: string; n: number; title: string }[];
  /** The price the page showed when they applied, e.g. "200 AZN (early registration)". */
  price: string;
  source?: { source?: string; medium?: string; campaign?: string; content?: string };
}

export interface NewEnquiry {
  ref: string;
  submissionKey: string | null;
  kind: string;
  name?: string;
  email?: string;
  locale?: string;
  page?: string;
  fields: { company?: string; position?: string; service?: string; size?: string; timeline?: string; tools?: string; message?: string };
  details: EnquiryDetails;
  application?: ApplicationFields;
}

export interface EnquiryRow {
  id: string;
  ref: string;
  kind: string;
  status: EnquiryStatus;
  name: string | null;
  email: string | null;
  company: string | null;
  position: string | null;
  service: string | null;
  size: string | null;
  timeline: string | null;
  tools: string | null;
  message: string | null;
  details: string | null;
  locale: string | null;
  page: string | null;
  assigned_to: string | null;
  notify_status: string;
  notify_attempts: number;
  notify_error: string | null;
  created_at: number;
  updated_at: number;
}

/** Stores a submission. A repeated submission key (a retry of the same form) returns the original. */
export async function storeEnquiry(e: NewEnquiry): Promise<{ id: string; ref: string; duplicate: boolean }> {
  if (e.submissionKey) {
    const existing = await first<{ id: string; ref: string }>(`SELECT id, ref FROM enquiries WHERE submission_key = ?`, e.submissionKey);
    if (existing) return { ...existing, duplicate: true };
  }
  const id = newId();
  const now = Date.now();
  const f = e.fields;
  const cut = (v: string | undefined, n: number) => (v ? v.slice(0, n) : null);
  try {
    await batch([
      stmt(
        `INSERT INTO enquiries (id, ref, submission_key, kind, status, name, email, company, position, service, size, timeline, tools, message, details, locale, page, notify_status, created_at, updated_at)
         VALUES (?, ?, ?, ?, 'new', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`,
        id, e.ref, e.submissionKey, e.kind, cut(e.name, 200), cut(e.email?.toLowerCase(), 200), cut(f.company, 200), cut(f.position, 200), cut(f.service, 200), cut(f.size, 60), cut(f.timeline, 60), cut(f.tools, 400), cut(f.message, 6000), JSON.stringify(e.details).slice(0, 20000), cut(e.locale, 5), cut(e.page, 200), now, now
      ),
      stmt(`INSERT INTO enquiry_activity (enquiry_id, at, kind, body) VALUES (?, ?, 'created', ?)`, id, now, `Received through the website${e.page ? ` (${e.page})` : ""}`),
      ...(e.application
        ? [
            stmt(
              `INSERT INTO course_applications (enquiry_id, course_id, course_slug, phone, experience, learning_format, stage, stage_changed_at, campaign) VALUES (?, ?, ?, ?, ?, ?, 'new', ?, ?)`,
              id, e.application.courseId, e.application.courseSlug.slice(0, 80), cut(e.application.phone, 40), cut(e.application.experience, 20), cut(e.application.format, 20), now,
              e.application.campaign ? JSON.stringify(e.application.campaign).slice(0, 4000) : null
            ),
          ]
        : []),
    ]);
  } catch (err) {
    // Two identical retries arriving together: the UNIQUE key lets exactly one in.
    if (e.submissionKey && /UNIQUE/i.test((err as Error).message)) {
      const existing = await first<{ id: string; ref: string }>(`SELECT id, ref FROM enquiries WHERE submission_key = ?`, e.submissionKey);
      if (existing) return { ...existing, duplicate: true };
    }
    throw err;
  }
  return { id, ref: e.ref, duplicate: false };
}

/**
 * Sends the team notification for a stored enquiry and records the outcome.
 * The email carries an idempotency key per attempt: a double submission of
 * the same attempt is sent once, while a deliberate retry from the admin
 * (after a failure) is a new attempt.
 */
export async function notifyTeam(id: string, opts: { mirror?: boolean; actorId?: string } = {}): Promise<{ ok: boolean; status: string }> {
  const e = await first<EnquiryRow>(`SELECT * FROM enquiries WHERE id = ?`, id);
  if (!e) return { ok: false, status: "missing" };
  const d = (JSON.parse(e.details || "null") as EnquiryDetails | null) ?? { label: KIND_LABELS[e.kind] ?? e.kind, subject: e.kind, headline: e.ref, rows: [], blocks: [] };
  const to = process.env.CONTACT_TO_EMAIL?.trim();
  const internal = internalEmail({
    label: d.label,
    headline: d.headline,
    rows: d.rows,
    blocks: d.blocks,
    ref: e.ref,
    receivedAt: new Date(e.created_at),
    replyTo: e.email ? { name: e.name ?? undefined, email: e.email } : undefined,
    replySubject: `Re: ${d.subject}`,
    meta: [
      ["Language", e.locale === "az" ? "Azerbaijani" : e.locale === "en" ? "English" : undefined],
      ["Sent from", e.page ?? undefined],
    ],
  });

  let status: "sent" | "failed" | "not_configured" = "not_configured";
  let error: string | null = null;
  if (inboxConfigured() && to) {
    const res = await sendEmail({ to, subject: `[ANLYTICS] ${d.subject} · ${e.ref}`, text: internal.text, html: internal.html, replyTo: e.email ?? undefined, idempotencyKey: `${e.ref}:team:${e.notify_attempts}`, tag: e.kind });
    status = res.ok ? "sent" : "failed";
    error = res.ok ? null : (res.error ?? "The email service refused the message.").slice(0, 300);
  }
  if (opts.mirror !== false && webhookConfigured()) {
    await logEnquiry({
      ref: e.ref,
      kind: e.kind,
      label: d.label,
      receivedAt: new Date(e.created_at).toISOString(),
      status: "New",
      name: e.name ?? undefined,
      email: e.email ?? undefined,
      company: e.company ?? undefined,
      position: e.position ?? undefined,
      service: e.service ?? undefined,
      size: e.size ?? undefined,
      timeline: e.timeline ?? undefined,
      tools: e.tools ?? undefined,
      message: e.message ?? undefined,
      details: d.rows.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join("\n"),
      locale: e.locale ?? undefined,
      page: e.page ?? undefined,
    }).catch(() => false);
  }
  const now = Date.now();
  await batch([
    stmt(`UPDATE enquiries SET notify_status = ?, notify_attempts = notify_attempts + 1, notify_error = ?, updated_at = ? WHERE id = ?`, status, error, now, id),
    stmt(
      `INSERT INTO enquiry_activity (enquiry_id, at, actor_id, kind, body) VALUES (?, ?, ?, 'notify', ?)`,
      id,
      now,
      opts.actorId ?? null,
      status === "sent" ? "Team notification email sent" : status === "failed" ? `Team notification failed: ${error}` : "No team inbox configured: not emailed"
    ),
  ]);
  return { ok: status === "sent", status };
}

export async function enquiryActivity(id: string) {
  return all<{ id: number; at: number; kind: string; body: string; actor_name: string | null; actor_email: string | null }>(
    `SELECT a.id, a.at, a.kind, a.body, u.name AS actor_name, u.email AS actor_email
       FROM enquiry_activity a LEFT JOIN users u ON u.id = a.actor_id
      WHERE a.enquiry_id = ? ORDER BY a.at DESC, a.id DESC`,
    id
  );
}

export const countNewEnquiries = async () => (await first<{ n: number }>(`SELECT COUNT(*) AS n FROM enquiries WHERE status = 'new' AND kind NOT IN ('application', 'waitlist')`))?.n ?? 0;

export async function setNotifyPending(id: string) {
  await run(`UPDATE enquiries SET notify_status = 'pending' WHERE id = ?`, id);
}

/* ------------------------------------------------------------------ */
/* Admin                                                               */
/* ------------------------------------------------------------------ */

export const ENQUIRY_PAGE_SIZE = 25;

/** Course applications and waitlist sign-ups have their own admin page (Applications). */
const NOT_APPLICATION = `e.kind NOT IN ('application', 'waitlist')`;

export function enquiryQuery(f: { q?: string; status?: string; kind?: string; assigned?: string; from?: string; to?: string }) {
  const where: string[] = [NOT_APPLICATION];
  const params: (string | number)[] = [];
  if (f.status === "all") {
    // everything, archived included
  } else if (f.status && (ENQUIRY_STATUSES as readonly string[]).includes(f.status)) {
    where.push(`e.status = ?`);
    params.push(f.status);
  } else {
    where.push(`e.status <> 'archived'`);
  }
  if (f.kind && f.kind in KIND_LABELS) { where.push(`e.kind = ?`); params.push(f.kind); }
  if (f.assigned === "none") where.push(`e.assigned_to IS NULL`);
  else if (f.assigned) { where.push(`e.assigned_to = ?`); params.push(f.assigned); }
  if (f.q) {
    const like = `%${f.q.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
    where.push(`(e.name LIKE ? ESCAPE '\\' OR e.email LIKE ? ESCAPE '\\' OR COALESCE(e.company, '') LIKE ? ESCAPE '\\' OR e.ref LIKE ? ESCAPE '\\' OR COALESCE(e.message, '') LIKE ? ESCAPE '\\')`);
    params.push(like, like, like, like, like);
  }
  if (f.from && /^\d{4}-\d{2}-\d{2}$/.test(f.from)) { where.push(`e.created_at >= ?`); params.push(Date.parse(`${f.from}T00:00:00Z`)); }
  if (f.to && /^\d{4}-\d{2}-\d{2}$/.test(f.to)) { where.push(`e.created_at < ?`); params.push(Date.parse(`${f.to}T00:00:00Z`) + 86_400_000); }
  return { sql: `FROM enquiries e LEFT JOIN users u ON u.id = e.assigned_to${where.length ? ` WHERE ${where.join(" AND ")}` : ""}`, params };
}

export async function listEnquiries(f: Parameters<typeof enquiryQuery>[0] & { page: number }) {
  const q = enquiryQuery(f);
  const [rows, total, counts] = await Promise.all([
    all<EnquiryRow & { assignee: string | null }>(`SELECT e.*, COALESCE(NULLIF(u.name, ''), u.email) AS assignee ${q.sql} ORDER BY e.created_at DESC LIMIT ? OFFSET ?`, ...q.params, ENQUIRY_PAGE_SIZE, (f.page - 1) * ENQUIRY_PAGE_SIZE),
    first<{ n: number }>(`SELECT COUNT(*) AS n ${q.sql}`, ...q.params),
    all<{ status: EnquiryStatus; n: number }>(`SELECT status, COUNT(*) AS n FROM enquiries e WHERE ${NOT_APPLICATION} GROUP BY status`),
  ]);
  return { rows, total: total?.n ?? 0, counts: Object.fromEntries(counts.map((c) => [c.status, c.n])) as Partial<Record<EnquiryStatus, number>> };
}

export const getEnquiry = (id: string) =>
  first<EnquiryRow & { assignee: string | null }>(`SELECT e.*, COALESCE(NULLIF(u.name, ''), u.email) AS assignee FROM enquiries e LEFT JOIN users u ON u.id = e.assigned_to WHERE e.id = ?`, id);

export async function enquiryAssignees() {
  const rows = await all<{ id: string; name: string; email: string }>(`SELECT id, name, email FROM users WHERE role IN ('owner', 'admin') AND status <> 'suspended' ORDER BY name, email`);
  return rows.map((r) => ({ value: r.id, label: r.name || r.email }));
}
