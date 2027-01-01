import "server-only";
import { all, batch, first, run, stmt } from "./db";

/**
 * Google Drive video access.
 *
 * Drive videos stay private in Alish's Drive ("Restricted": only people
 * added can open them). For every student, the website works out which
 * Drive files their enrollments allow, and keeps a list of the viewer
 * access that should exist (drive_grants):
 *
 *   pending         should be shared with this Google account, not yet done
 *   granted         shared
 *   revoke_pending  should be removed from the file, not yet done
 *
 * Sharing is done by hand in Drive (Manual mode: the admin panel lists
 * exactly what to share and remove), or by the Drive API when a Google
 * account is connected (lib/server/drive-api.ts). Either way the portal
 * still checks every lesson itself: a student only ever sees the player,
 * and the file id, for lessons their enrollment opens.
 *
 * Revoking is careful: access is removed only when no valid enrollment of
 * any student using the same Google account still needs that file.
 */

export type GrantState = "pending" | "granted" | "revoke_pending";

export interface GrantRow {
  id: number;
  user_id: string | null;
  file_id: string;
  google_email: string;
  state: GrantState;
  method: "manual" | "api" | null;
  permission_id: string | null;
  error: string | null;
  attempts: number;
  created_at: number;
  updated_at: number;
}

const today = () => new Date().toISOString().slice(0, 10);
export const normEmail = (e: string) => e.trim().toLowerCase();
const key = (fileId: string, email: string) => `${fileId}|${normEmail(email)}`;

/**
 * Every (student, Drive file, Google account) the portal's own rules allow
 * today: active student account, active and unexpired enrollment in a
 * published course, a published module whose release date has come, and a
 * published Drive video lesson in it that the enrollment opens (full
 * access, the module granted, a free module, or a free preview lesson).
 * The same conditions as courseAccess() and lessonAccess() in
 * lib/server/learning.ts. Videos streamed by the website ('stream') are
 * never shared: students watch them without a Google account.
 */
export async function desiredGrants() {
  return all<{ user_id: string; file_id: string; google_email: string }>(
    `SELECT DISTINCT u.id AS user_id, l.video_ref AS file_id, LOWER(COALESCE(NULLIF(TRIM(u.google_email), ''), u.email)) AS google_email
       FROM enrollments e
       JOIN users u ON u.id = e.user_id AND u.role = 'student' AND u.status <> 'suspended'
       JOIN courses c ON c.id = e.course_id AND c.status = 'published'
       JOIN course_modules m ON m.course_id = c.id AND m.status = 'published' AND (m.release_on IS NULL OR m.release_on <= ?1)
       JOIN lessons l ON l.module_id = m.id AND l.status = 'published' AND l.video_provider = 'gdrive' AND l.video_delivery = 'embed' AND l.video_ref IS NOT NULL AND l.video_ref <> ''
      WHERE e.status = 'active' AND (e.expires_on IS NULL OR e.expires_on >= ?1)
        AND (e.full_access = 1 OR m.free = 1 OR l.preview = 1 OR EXISTS (SELECT 1 FROM enrollment_modules em WHERE em.enrollment_id = e.id AND em.module_id = m.id))`,
    today()
  );
}

export interface SyncResult {
  added: number;
  revokes: number;
  restored: number;
  removed: number;
}

/**
 * Brings drive_grants in line with current access. Safe to run at any
 * time and as often as needed; it only writes what changed. Called after
 * every change that can affect access, and periodically for expiry dates.
 * Then, if the Drive API is connected, carries out the queued changes.
 */
export async function syncDriveAccess(_scope?: { userIds?: string[] }): Promise<SyncResult> {
  const [desired, current] = await Promise.all([desiredGrants(), all<GrantRow>(`SELECT * FROM drive_grants`)]);
  const now = Date.now();
  const wanted = new Map<string, Set<string>>(); // file|email -> user ids
  for (const d of desired) {
    const k = key(d.file_id, d.google_email);
    if (!wanted.has(k)) wanted.set(k, new Set());
    wanted.get(k)!.add(d.user_id);
  }
  // What Drive has (or will have, once pending work is done), per file and account.
  const shared = new Map<string, GrantRow>();
  for (const r of current) if (r.state !== "pending") shared.set(key(r.file_id, r.google_email), r);
  const rowFor = new Map(current.map((r) => [`${r.user_id ?? ""}|${key(r.file_id, r.google_email)}`, r]));

  const statements: D1PreparedStatement[] = [];
  const result: SyncResult = { added: 0, revokes: 0, restored: 0, removed: 0 };

  // 1. Access that should exist.
  for (const d of desired) {
    const k = key(d.file_id, d.google_email);
    const row = rowFor.get(`${d.user_id}|${k}`);
    if (row) {
      if (row.state === "revoke_pending") {
        // Still shared in Drive (the removal was not done yet) and needed again.
        statements.push(stmt(`UPDATE drive_grants SET state = 'granted', error = NULL, updated_at = ? WHERE id = ?`, now, row.id));
        result.restored++;
      }
      continue;
    }
    const existing = shared.get(k);
    if (existing && (existing.state === "granted" || existing.state === "revoke_pending")) {
      // Already shared with this Google account (for another student or an earlier enrollment).
      statements.push(
        stmt(
          `INSERT INTO drive_grants (user_id, file_id, google_email, state, method, permission_id, created_at, updated_at) VALUES (?, ?, ?, 'granted', ?, ?, ?, ?)`,
          d.user_id, d.file_id, normEmail(d.google_email), existing.method, existing.permission_id, now, now
        )
      );
      if (existing.state === "revoke_pending") statements.push(stmt(`UPDATE drive_grants SET state = 'granted', error = NULL, updated_at = ? WHERE id = ?`, now, existing.id));
    } else {
      statements.push(stmt(`INSERT INTO drive_grants (user_id, file_id, google_email, state, created_at, updated_at) VALUES (?, ?, ?, 'pending', ?, ?)`, d.user_id, d.file_id, normEmail(d.google_email), now, now));
      result.added++;
    }
  }

  // 2. Access that should no longer exist.
  for (const r of current) {
    const k = key(r.file_id, r.google_email);
    const stillMine = r.user_id !== null && wanted.get(k)?.has(r.user_id);
    if (stillMine) continue;
    if (r.state === "pending") {
      // Never shared: nothing to undo in Drive.
      statements.push(stmt(`DELETE FROM drive_grants WHERE id = ?`, r.id));
      result.removed++;
    } else if (r.state === "granted") {
      if (wanted.has(k)) {
        // Another student with the same Google account still needs it: keep the access, drop this row.
        statements.push(stmt(`DELETE FROM drive_grants WHERE id = ?`, r.id));
        result.removed++;
      } else {
        statements.push(stmt(`UPDATE drive_grants SET state = 'revoke_pending', attempts = 0, error = NULL, updated_at = ? WHERE id = ?`, now, r.id));
        result.revokes++;
      }
    }
  }
  if (statements.length) await batch(statements);
  await run(`INSERT INTO app_meta (key, value) VALUES ('drive_synced_at', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value`, String(now));

  const { driveApiConnected, processDriveQueue } = await import("./drive-api");
  if (await driveApiConnected()) await processDriveQueue().catch(() => undefined);
  return result;
}

/**
 * For actions that changed access: the change itself is already saved, so a
 * failed sync must not undo it. It is logged, retried by the next sync, and
 * the Video sharing page shows when access was last checked.
 */
export const resyncDrive = () =>
  syncDriveAccess().then(
    () => undefined,
    (e) => console.error("Drive access sync failed", e)
  );

/** Re-checks access at most every few minutes, for expiry dates (called from admin pages). */
export async function syncDriveAccessIfStale(maxAgeMs = 10 * 60_000) {
  const last = Number((await first<{ value: string }>(`SELECT value FROM app_meta WHERE key = 'drive_synced_at'`))?.value ?? 0);
  if (Date.now() - last < maxAgeMs) return null;
  return syncDriveAccess();
}

export const lastDriveSync = async () => Number((await first<{ value: string }>(`SELECT value FROM app_meta WHERE key = 'drive_synced_at'`))?.value ?? 0) || null;

/* ------------------------------------------------------------------ */
/* Reading                                                             */
/* ------------------------------------------------------------------ */

export interface GrantListRow extends GrantRow {
  student_name: string | null;
  student_email: string | null;
  lesson_titles: string | null;
}

/** Work to do in Drive, with the student and the lessons the file belongs to. */
export async function driveQueue() {
  return all<GrantListRow>(
    `SELECT g.*, u.name AS student_name, u.email AS student_email,
            (SELECT GROUP_CONCAT(json_extract(l.content, '$.title.en'), ' · ') FROM lessons l WHERE l.video_provider = 'gdrive' AND l.video_ref = g.file_id) AS lesson_titles
       FROM drive_grants g LEFT JOIN users u ON u.id = g.user_id
      WHERE g.state IN ('pending', 'revoke_pending')
      ORDER BY g.state, g.google_email, g.created_at`
  );
}

export async function driveCounts() {
  const rows = await all<{ state: GrantState; n: number }>(`SELECT state, COUNT(*) AS n FROM drive_grants GROUP BY state`);
  const c = Object.fromEntries(rows.map((r) => [r.state, r.n])) as Partial<Record<GrantState, number>>;
  return { pending: c.pending ?? 0, granted: c.granted ?? 0, revoke: c.revoke_pending ?? 0 };
}

export const studentGrants = (userId: string) =>
  all<GrantListRow>(
    `SELECT g.*, NULL AS student_name, NULL AS student_email,
            (SELECT GROUP_CONCAT(json_extract(l.content, '$.title.en'), ' · ') FROM lessons l WHERE l.video_provider = 'gdrive' AND l.video_ref = g.file_id) AS lesson_titles
       FROM drive_grants g WHERE g.user_id = ? ORDER BY g.state, g.created_at`,
    userId
  );

/** For the portal: has this student's access to a Drive file been shared yet? */
export async function grantStateFor(userId: string, fileId: string): Promise<GrantState | null> {
  const r = await first<{ state: GrantState }>(`SELECT state FROM drive_grants WHERE user_id = ? AND file_id = ? ORDER BY CASE state WHEN 'granted' THEN 0 WHEN 'pending' THEN 1 ELSE 2 END LIMIT 1`, userId, fileId);
  return r?.state ?? null;
}

/** Sharing totals for one Drive file, for the lesson editor. */
export async function fileSharing(fileId: string) {
  const rows = await all<{ state: GrantState; n: number }>(`SELECT state, COUNT(DISTINCT google_email) AS n FROM drive_grants WHERE file_id = ? GROUP BY state`, fileId);
  const c = Object.fromEntries(rows.map((r) => [r.state, r.n])) as Partial<Record<GrantState, number>>;
  return { granted: c.granted ?? 0, pending: c.pending ?? 0, revoke: c.revoke_pending ?? 0 };
}
