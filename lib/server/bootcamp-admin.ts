import "server-only";
import { all, first } from "./db";
import { enTitle, parseJson } from "./courses-admin";
import { BOOTCAMP_SETTINGS } from "@/content/bootcamp/settings";
import { BOOTCAMP_OFFER_KEY, BOOTCAMP_SECTIONS, BOOTCAMP_STATUS_KEY, BOOTCAMP_TEXT_SECTIONS } from "@/lib/cms/bootcamp-schema";
import { builtInBootcampEntries, settingsFrom, testimonialsFrom, type BootcampEntries } from "@/lib/bootcamp/cms";
import { validateSection } from "@/lib/cms/validate";
import { offerState } from "@/lib/bootcamp/offer";
import { CAMPAIGN, bakuDay } from "@/lib/bootcamp/record";
import type { CampaignRequest } from "./enquiries";
import type { Stage } from "@/lib/applications";

/**
 * The bootcamp campaign in the admin panel: its state, applications,
 * students and the visit and click counts. Read-only; changes go through
 * app/admin/actions (content.ts for texts and the offer, bootcamp.ts for
 * the status and the course).
 */

const parse = (s: string | null | undefined) => {
  if (!s) return null;
  try {
    return JSON.parse(s) as Record<string, unknown>;
  } catch {
    return null;
  }
};

export const bootcampCourse = () =>
  first<{ id: string; slug: string; status: string; listed: number; content: string; currency: string }>(`SELECT id, slug, status, listed, content, currency FROM courses WHERE slug = ?`, BOOTCAMP_SETTINGS.courseSlug);

/** Every bootcamp section, published and draft, with what the editor and the page would use. */
export async function bootcampSections() {
  const keys = [BOOTCAMP_STATUS_KEY, ...BOOTCAMP_SECTIONS.map((s) => s.key)];
  const rows = await all<{ key: string; draft: string | null; published: string | null; published_at: number | null; draft_updated_at: number | null }>(
    `SELECT key, draft, published, published_at, draft_updated_at FROM content_entries WHERE key IN (${keys.map(() => "?").join(", ")})`,
    ...keys
  );
  const byKey = new Map(rows.map((r) => [r.key, r]));
  const builtIn = builtInBootcampEntries();
  const published: BootcampEntries = {};
  for (const r of rows) published[r.key] = parse(r.published);
  const sections = BOOTCAMP_SECTIONS.map((def) => {
    const r = byKey.get(def.key);
    const data = parse(r?.draft) ?? parse(r?.published) ?? builtIn[def.key] ?? {};
    const check = validateSection(def, data);
    return {
      def,
      state: !r?.published ? ("built-in" as const) : r.draft && r.draft !== r.published ? ("changes" as const) : ("published" as const),
      publishedAt: r?.published_at ?? null,
      errors: check.errors.length,
    };
  });
  const status = byKey.get(BOOTCAMP_STATUS_KEY);
  return { sections, published, statusChangedAt: status?.published_at ?? null };
}

/** The offer as visitors see it now (published values, real place count). */
export async function liveOffer(published: BootcampEntries, courseId: string | null) {
  const settings = settingsFrom(published);
  let taken = settings.availability.taken;
  if (settings.availability.source === "enrolments") {
    taken = courseId ? ((await first<{ n: number }>(`SELECT COUNT(*) AS n FROM enrollments WHERE course_id = ? AND status = 'active' AND payment_status = 'paid' AND full_access = 1`, courseId))?.n ?? 0) : 0;
  }
  const counted = { ...settings, availability: { ...settings.availability, taken } };
  return { settings: counted, offer: offerState(counted), testimonials: testimonialsFrom(published).length };
}

/* ------------------------------------------------------------------ */
/* Applications                                                         */
/* ------------------------------------------------------------------ */

export const BOOTCAMP_APPLICATION_SQL = `json_extract(a.campaign, '$.campaign') = 'bootcamp'`;

export interface BootcampApplicationRow {
  id: string;
  ref: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  stage: Stage;
  created_at: number;
  notify_status: string;
  campaign: CampaignRequest | null;
}

export async function listBootcampApplications(f: { stage?: string; intent?: string; q?: string }) {
  const where = [`e.kind IN ('application', 'waitlist')`, BOOTCAMP_APPLICATION_SQL];
  const params: string[] = [];
  if (f.stage === "open") where.push(`COALESCE(a.stage, 'new') NOT IN ('enrolled', 'closed')`);
  else if (f.stage && f.stage !== "all") {
    where.push(`COALESCE(a.stage, 'new') = ?`);
    params.push(f.stage);
  }
  if (f.intent === "join" || f.intent === "free" || f.intent === "modules") {
    where.push(`json_extract(a.campaign, '$.intent') = ?`);
    params.push(f.intent);
  }
  if (f.q) {
    const like = `%${f.q.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
    where.push(`(e.name LIKE ? ESCAPE '\\' OR e.email LIKE ? ESCAPE '\\' OR e.ref LIKE ? ESCAPE '\\' OR COALESCE(a.phone, '') LIKE ? ESCAPE '\\')`);
    params.push(like, like, like, like);
  }
  const rows = await all<Omit<BootcampApplicationRow, "campaign"> & { campaign: string | null }>(
    `SELECT e.id, e.ref, e.name, e.email, a.phone, COALESCE(a.stage, 'new') AS stage, e.created_at, e.notify_status, a.campaign
       FROM enquiries e JOIN course_applications a ON a.enquiry_id = e.id
      WHERE ${where.join(" AND ")} ORDER BY e.created_at DESC LIMIT 200`,
    ...params
  );
  return rows.map((r) => ({ ...r, campaign: parse(r.campaign) as CampaignRequest | null }));
}

export async function bootcampApplicationCounts() {
  const rows = await all<{ stage: Stage; intent: string | null; n: number }>(
    `SELECT COALESCE(a.stage, 'new') AS stage, json_extract(a.campaign, '$.intent') AS intent, COUNT(*) AS n
       FROM enquiries e JOIN course_applications a ON a.enquiry_id = e.id
      WHERE e.kind IN ('application', 'waitlist') AND ${BOOTCAMP_APPLICATION_SQL} GROUP BY 1, 2`
  );
  const byStage: Partial<Record<Stage, number>> = {};
  const byIntent: Record<string, number> = {};
  for (const r of rows) {
    byStage[r.stage] = (byStage[r.stage] ?? 0) + r.n;
    if (r.intent) byIntent[r.intent] = (byIntent[r.intent] ?? 0) + r.n;
  }
  const total = rows.reduce((n, r) => n + r.n, 0);
  return { byStage, byIntent, total, open: total - (byStage.enrolled ?? 0) - (byStage.closed ?? 0) };
}

/* ------------------------------------------------------------------ */
/* Students                                                             */
/* ------------------------------------------------------------------ */

export async function bootcampStudents(courseId: string) {
  const rows = await all<{
    enrollment_id: string;
    user_id: string;
    name: string;
    email: string;
    phone: string | null;
    status: string;
    full_access: number;
    payment_status: string;
    created_at: number;
    modules: string | null;
  }>(
    `SELECT e.id AS enrollment_id, u.id AS user_id, u.name, u.email, u.phone, e.status, e.full_access, e.payment_status, e.created_at,
            (SELECT json_group_array(em.module_id) FROM enrollment_modules em WHERE em.enrollment_id = e.id) AS modules
       FROM enrollments e JOIN users u ON u.id = e.user_id
      WHERE e.course_id = ? ORDER BY e.created_at DESC LIMIT 500`,
    courseId
  );
  const payments = await all<{ user_id: string; currency: string; total: number }>(
    `SELECT user_id, currency, SUM(amount_minor) AS total FROM payments WHERE course_id = ? AND status = 'received' AND user_id IS NOT NULL GROUP BY user_id, currency`,
    courseId
  );
  const paid = new Map<string, string[]>();
  for (const p of payments) paid.set(p.user_id, [...(paid.get(p.user_id) ?? []), `${(p.total / 100).toFixed(p.total % 100 ? 2 : 0)} ${p.currency}`]);
  return rows.map((r) => ({ ...r, moduleIds: (JSON.parse(r.modules ?? "[]") as string[]).filter(Boolean), paid: paid.get(r.user_id) ?? [] }));
}

export async function bootcampModules(courseId: string) {
  const rows = await all<{ id: string; position: number; status: string; content: string }>(`SELECT id, position, status, content FROM course_modules WHERE course_id = ? AND status <> 'archived' ORDER BY position`, courseId);
  return rows.map((m) => {
    const c = parseJson(m.content);
    const campaign = (c.campaign ?? {}) as { show?: boolean; free?: boolean };
    return { id: m.id, status: m.status, title: enTitle(m.content), onPage: campaign.show !== false, free: campaign.free === true };
  });
}

/* ------------------------------------------------------------------ */
/* Analytics                                                            */
/* ------------------------------------------------------------------ */

export const EVENT_LABELS: Record<string, string> = {
  view: "Visits",
  cta_click: "Join and free-module buttons",
  quiz_complete: "Quizzes completed",
  whatsapp_click: "WhatsApp clicks",
  instagram_click: "Instagram clicks",
  free_request: "Free module requests",
  form_open: "Application forms opened",
  application_submit: "Applications sent",
};

export const RANGES = { "7": "Last 7 days", "30": "Last 30 days", "90": "Last 90 days", all: "Since the start" } as const;
export type RangeKey = keyof typeof RANGES;

const dayShift = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

export async function campaignAnalytics(range: RangeKey) {
  const to = bakuDay();
  const firstDay = (await first<{ d: string | null }>(`SELECT MIN(day) AS d FROM campaign_events WHERE campaign = ?`, CAMPAIGN))?.d ?? to;
  const from = range === "all" ? firstDay : dayShift(to, -(Number(range) - 1));
  const inRange = `campaign = ? AND day >= ? AND day <= ?`;
  const p = [CAMPAIGN, from, to];

  const [totals, daily, sources, places, locales, scores, stored] = await Promise.all([
    all<{ event: string; n: number }>(`SELECT event, SUM(count) AS n FROM campaign_events WHERE ${inRange} GROUP BY event`, ...p),
    all<{ day: string; event: string; n: number }>(`SELECT day, event, SUM(count) AS n FROM campaign_events WHERE ${inRange} GROUP BY day, event ORDER BY day`, ...p),
    all<{ source: string; medium: string; utm_campaign: string; views: number; buttons: number; contacts: number; applications: number }>(
      `SELECT source, medium, utm_campaign,
              SUM(CASE WHEN event = 'view' THEN count ELSE 0 END) AS views,
              SUM(CASE WHEN event = 'cta_click' THEN count ELSE 0 END) AS buttons,
              SUM(CASE WHEN event IN ('whatsapp_click', 'instagram_click') THEN count ELSE 0 END) AS contacts,
              SUM(CASE WHEN event = 'application_submit' THEN count ELSE 0 END) AS applications
         FROM campaign_events WHERE ${inRange} GROUP BY source, medium, utm_campaign ORDER BY views DESC, contacts DESC LIMIT 25`,
      ...p
    ),
    all<{ detail: string; n: number }>(`SELECT detail, SUM(count) AS n FROM campaign_events WHERE ${inRange} AND event = 'cta_click' GROUP BY detail ORDER BY n DESC`, ...p),
    all<{ locale: string; n: number }>(`SELECT locale, SUM(count) AS n FROM campaign_events WHERE ${inRange} AND event = 'view' GROUP BY locale`, ...p),
    all<{ detail: string; n: number }>(`SELECT detail, SUM(count) AS n FROM campaign_events WHERE ${inRange} AND event = 'quiz_complete' GROUP BY detail ORDER BY detail DESC`, ...p),
    // Applications actually stored, by day (Baku time), whatever the browser reported.
    all<{ day: string; intent: string | null; n: number }>(
      `SELECT strftime('%Y-%m-%d', e.created_at / 1000 + 4 * 3600, 'unixepoch') AS day, json_extract(a.campaign, '$.intent') AS intent, COUNT(*) AS n
         FROM enquiries e JOIN course_applications a ON a.enquiry_id = e.id
        WHERE ${BOOTCAMP_APPLICATION_SQL} AND e.created_at >= ? AND e.created_at < ? GROUP BY 1, 2`,
      Date.parse(`${from}T00:00:00+04:00`),
      Date.parse(`${dayShift(to, 1)}T00:00:00+04:00`)
    ),
  ]);

  const total = Object.fromEntries(totals.map((t) => [t.event, t.n])) as Record<string, number>;
  const days: string[] = [];
  for (let d = from; d <= to && days.length < 400; d = dayShift(d, 1)) days.push(d);
  const series = days.map((day) => {
    const row: Record<string, number> = {};
    for (const r of daily) if (r.day === day) row[r.event] = r.n;
    const apps = stored.filter((s) => s.day === day).reduce((n, s) => n + s.n, 0);
    return { day, ...row, stored: apps } as { day: string; stored: number } & Record<string, number>;
  });
  const storedByIntent: Record<string, number> = {};
  for (const s of stored) storedByIntent[s.intent ?? "join"] = (storedByIntent[s.intent ?? "join"] ?? 0) + s.n;

  return { from, to, total, series, sources, places, locales, scores, storedApplications: stored.reduce((n, s) => n + s.n, 0), storedByIntent };
}

/** Counts for the overview: the last 7 days. */
export async function recentNumbers() {
  const to = bakuDay();
  const from = dayShift(to, -6);
  const rows = await all<{ event: string; n: number }>(`SELECT event, SUM(count) AS n FROM campaign_events WHERE campaign = ? AND day >= ? AND day <= ? GROUP BY event`, CAMPAIGN, from, to);
  return Object.fromEntries(rows.map((r) => [r.event, r.n])) as Record<string, number>;
}

export { BOOTCAMP_TEXT_SECTIONS, BOOTCAMP_OFFER_KEY };
