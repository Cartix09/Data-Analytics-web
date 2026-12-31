import "server-only";
import { all, first } from "./db";
import { enTitle } from "./courses-admin";
import type { EnquiryRow } from "./enquiries";
import { STAGES, type Stage } from "@/lib/applications";

/**
 * Course applications, for the admin panel. An application is an enquiry
 * of kind 'application' or 'waitlist' plus its course_applications row.
 * The LEFT JOIN keeps an application visible even without that row (its
 * stage then reads as new), so nothing a visitor sent can go missing.
 */

export const APPLICATION_KINDS = ["application", "waitlist"] as const;
export const APPLICATION_PAGE_SIZE = 25;
const KINDS_SQL = `e.kind IN ('application', 'waitlist')`;

export interface ApplicationRow extends EnquiryRow {
  stage: Stage;
  course_id: string | null;
  course_slug: string | null;
  phone: string | null;
  experience: string | null;
  learning_format: string | null;
  app_user_id: string | null;
  enrollment_id: string | null;
  stage_changed_at: number | null;
  course_content: string | null;
  assignee: string | null;
  /** JSON (CampaignRequest) for applications from /bootcamp, else null. */
  campaign: string | null;
}

const COLUMNS = `e.*, COALESCE(a.stage, 'new') AS stage, a.course_id, a.course_slug, a.phone, a.experience, a.learning_format,
  a.user_id AS app_user_id, a.enrollment_id, a.stage_changed_at, a.campaign, c.content AS course_content,
  COALESCE(NULLIF(u.name, ''), u.email) AS assignee`;
const FROM = `FROM enquiries e
  LEFT JOIN course_applications a ON a.enquiry_id = e.id
  LEFT JOIN courses c ON c.id = a.course_id
  LEFT JOIN users u ON u.id = e.assigned_to`;

/** Stages still in progress: the default view. */
const OPEN = `COALESCE(a.stage, 'new') NOT IN ('enrolled', 'closed')`;

export type ApplicationFilter = { q?: string; stage?: string; course?: string; kind?: string; from?: string; to?: string };

/** Bootcamp campaign applications have their own page (Bootcamp 2027, Applications). */
const NOT_CAMPAIGN = `a.campaign IS NULL`;

export function applicationQuery(f: ApplicationFilter, opts: { ignoreStage?: boolean } = {}) {
  const where: string[] = [KINDS_SQL, NOT_CAMPAIGN];
  const params: (string | number)[] = [];
  if (!opts.ignoreStage) {
    if (f.stage === "all") {
      // every stage
    } else if (f.stage && (STAGES as readonly string[]).includes(f.stage)) {
      where.push(`COALESCE(a.stage, 'new') = ?`);
      params.push(f.stage);
    } else {
      where.push(OPEN);
    }
  }
  if (f.course === "none") where.push(`a.course_id IS NULL`);
  else if (f.course) {
    where.push(`a.course_id = ?`);
    params.push(f.course);
  }
  if (f.kind === "application" || f.kind === "waitlist") {
    where.push(`e.kind = ?`);
    params.push(f.kind);
  }
  if (f.q) {
    const like = `%${f.q.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
    where.push(`(e.name LIKE ? ESCAPE '\\' OR e.email LIKE ? ESCAPE '\\' OR e.ref LIKE ? ESCAPE '\\' OR COALESCE(a.phone, '') LIKE ? ESCAPE '\\' OR COALESCE(e.message, '') LIKE ? ESCAPE '\\')`);
    params.push(like, like, like, like, like);
  }
  if (f.from && /^\d{4}-\d{2}-\d{2}$/.test(f.from)) {
    where.push(`e.created_at >= ?`);
    params.push(Date.parse(`${f.from}T00:00:00Z`));
  }
  if (f.to && /^\d{4}-\d{2}-\d{2}$/.test(f.to)) {
    where.push(`e.created_at < ?`);
    params.push(Date.parse(`${f.to}T00:00:00Z`) + 86_400_000);
  }
  return { sql: `${FROM} WHERE ${where.join(" AND ")}`, params };
}

export async function listApplications(f: ApplicationFilter & { page: number }) {
  const q = applicationQuery(f);
  // Tab counts follow the course and type filters, not the stage.
  const c = applicationQuery(f, { ignoreStage: true });
  const [rows, total, counts] = await Promise.all([
    all<ApplicationRow>(`SELECT ${COLUMNS} ${q.sql} ORDER BY e.created_at DESC LIMIT ? OFFSET ?`, ...q.params, APPLICATION_PAGE_SIZE, (f.page - 1) * APPLICATION_PAGE_SIZE),
    first<{ n: number }>(`SELECT COUNT(*) AS n ${q.sql}`, ...q.params),
    all<{ stage: Stage; n: number }>(`SELECT COALESCE(a.stage, 'new') AS stage, COUNT(*) AS n ${c.sql} GROUP BY 1`, ...c.params),
  ]);
  return { rows, total: total?.n ?? 0, counts: Object.fromEntries(counts.map((r) => [r.stage, r.n])) as Partial<Record<Stage, number>> };
}

export async function exportApplications(f: ApplicationFilter) {
  const q = applicationQuery(f);
  return all<ApplicationRow>(`SELECT ${COLUMNS} ${q.sql} ORDER BY e.created_at`, ...q.params);
}

export const getApplication = (id: string) => first<ApplicationRow>(`SELECT ${COLUMNS} ${FROM} WHERE e.id = ? AND ${KINDS_SQL}`, id);

export const isApplicationKind = (kind: string) => (APPLICATION_KINDS as readonly string[]).includes(kind);

export const countNewApplications = async () =>
  (await first<{ n: number }>(`SELECT COUNT(*) AS n FROM enquiries e LEFT JOIN course_applications a ON a.enquiry_id = e.id WHERE ${KINDS_SQL} AND ${NOT_CAMPAIGN} AND COALESCE(a.stage, 'new') = 'new'`))?.n ?? 0;

export const countNewBootcampApplications = async () =>
  (await first<{ n: number }>(`SELECT COUNT(*) AS n FROM enquiries e JOIN course_applications a ON a.enquiry_id = e.id WHERE ${KINDS_SQL} AND a.campaign IS NOT NULL AND a.stage = 'new'`))?.n ?? 0;

/** Courses for the filter and the conversion form, with their English titles. */
export async function applicationCourses() {
  const rows = await all<{ id: string; slug: string; status: string; content: string }>(`SELECT id, slug, status, content FROM courses WHERE status <> 'archived' ORDER BY position, created_at`);
  return rows.map((r) => ({ id: r.id, slug: r.slug, status: r.status, title: enTitle(r.content) }));
}

/** What converting would reuse: an account with the applicant's email, and its enrollment in the course. */
export async function conversionState(email: string | null, courseId: string | null) {
  if (!email) return { user: null, enrollment: null };
  const user = await first<{ id: string; name: string; role: string; status: string }>(`SELECT id, name, role, status FROM users WHERE email = ?`, email.trim().toLowerCase());
  const enrollment =
    user && courseId
      ? await first<{ id: string; status: string; full_access: number; payment_status: string; expires_on: string | null }>(
          `SELECT id, status, full_access, payment_status, expires_on FROM enrollments WHERE user_id = ? AND course_id = ?`,
          user.id,
          courseId
        )
      : null;
  return { user, enrollment };
}

export async function courseModules(courseId: string) {
  const rows = await all<{ id: string; status: string; content: string }>(`SELECT id, status, content FROM course_modules WHERE course_id = ? AND status <> 'archived' ORDER BY position`, courseId);
  return rows.map((m) => ({ id: m.id, status: m.status, title: enTitle(m.content) }));
}
