import "server-only";
import { all, batch, first, stmt } from "./db";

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

/**
 * Every (student, Drive file, Google account) the portal's own rules allow
 * today (?1): active student account, active and unexpired enrollment in a
 * published course, a published module whose release date has come, and a
 * published Drive video lesson in it that the enrollment opens (full
 * access, the module granted, a free module, or a free preview lesson).
 * The same conditions as courseAccess() and accessQuery() in
 * lib/server/learning.ts. Videos streamed by the website ('stream') are
 * never shared: students watch them without a Google account.
 *
 * It starts from the Drive lessons (a handful, through lessons_gdrive_ref)
 * and walks out to their students; CROSS JOIN keeps SQLite to that order,
 * instead of reading every lesson of every enrollment. The email is TEXT
 * so the lookups below can use an index on the materialised rows.
 */
const DESIRED = `WITH d AS MATERIALIZED (
  SELECT DISTINCT u.id AS user_id, l.video_ref AS file_id, CAST(LOWER(TRIM(COALESCE(NULLIF(TRIM(u.google_email), ''), u.email))) AS TEXT) AS google_email
    FROM lessons l CROSS JOIN course_modules m CROSS JOIN courses c CROSS JOIN enrollments e CROSS JOIN users u
   WHERE l.video_provider = 'gdrive' AND l.status = 'published' AND l.video_delivery = 'embed' AND l.video_ref IS NOT NULL AND l.video_ref <> ''
     AND m.id = l.module_id AND m.status = 'published' AND (m.release_on IS NULL OR m.release_on <= ?1)
     AND c.id = m.course_id AND c.status = 'published'
     AND e.course_id = c.id AND e.status = 'active' AND (e.expires_on IS NULL OR e.expires_on >= ?1)
     AND u.id = e.user_id AND u.role = 'student' AND u.status <> 'suspended'
     AND (e.full_access = 1 OR m.free = 1 OR l.preview = 1 OR EXISTS (SELECT 1 FROM enrollment_modules em WHERE em.enrollment_id = e.id AND em.module_id = m.id)))`;

/** This grant row's own student still needs it. */
const MINE = `EXISTS (SELECT 1 FROM d WHERE d.user_id = drive_grants.user_id AND d.file_id = drive_grants.file_id AND d.google_email = drive_grants.google_email)`;
/** Some student using this Google account still needs the file. */
const WANTED = `EXISTS (SELECT 1 FROM d WHERE d.file_id = drive_grants.file_id AND d.google_email = drive_grants.google_email)`;
/** The student has no row for this file and account yet. */
const NO_ROW = `NOT EXISTS (SELECT 1 FROM drive_grants o WHERE o.user_id = d.user_id AND o.file_id = d.file_id AND o.google_email = d.google_email)`;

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
 *
 * The comparison runs in the database, in one transaction: the Worker
 * never loads the grants (thousands of rows with many students), so its
 * CPU time stays the same at any size. In order:
 *   1. a removal not yet done in Drive, for a file and account someone
 *      still needs, is cancelled (the access is still there);
 *   2. a student who needs a file already shared with their Google account
 *      (for another student or an earlier enrollment) is recorded as shared;
 *   3. everyone else who needs a file is queued to be shared;
 *   4. queued shares nobody needs any more are dropped (nothing to undo);
 *   5. a shared row whose own student no longer needs it is dropped when
 *      another student with the same Google account still does;
 *   6. otherwise the access is queued for removal.
 */
export async function syncDriveAccess(_scope?: { userIds?: string[] }): Promise<SyncResult> {
  const now = Date.now();
  const t = today();
  const results = await batch([
    stmt(`${DESIRED} UPDATE drive_grants SET state = 'granted', error = NULL, updated_at = ?2 WHERE state = 'revoke_pending' AND ${WANTED}`, t, now),
    stmt(
      `${DESIRED} INSERT OR IGNORE INTO drive_grants (user_id, file_id, google_email, state, method, permission_id, created_at, updated_at)
         SELECT d.user_id, d.file_id, d.google_email, 'granted', s.method, s.permission_id, ?2, ?2 FROM d
           JOIN drive_grants s ON s.id = (SELECT g.id FROM drive_grants g WHERE g.file_id = d.file_id AND g.google_email = d.google_email AND g.state = 'granted' ORDER BY g.permission_id IS NULL, g.id LIMIT 1)
          WHERE ${NO_ROW}`,
      t,
      now
    ),
    stmt(`${DESIRED} INSERT OR IGNORE INTO drive_grants (user_id, file_id, google_email, state, created_at, updated_at) SELECT d.user_id, d.file_id, d.google_email, 'pending', ?2, ?2 FROM d WHERE ${NO_ROW}`, t, now),
    stmt(`${DESIRED} DELETE FROM drive_grants WHERE state = 'pending' AND NOT ${MINE}`, t),
    stmt(`${DESIRED} DELETE FROM drive_grants WHERE state = 'granted' AND NOT ${MINE} AND ${WANTED}`, t),
    stmt(`${DESIRED} UPDATE drive_grants SET state = 'revoke_pending', attempts = 0, error = NULL, updated_at = ?2 WHERE state = 'granted' AND NOT ${WANTED}`, t, now),
    stmt(`INSERT INTO app_meta (key, value) VALUES ('drive_synced_at', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value`, String(now)),
  ]);
  const changed = (i: number) => Number(results[i]?.meta?.changes ?? 0);
  const result: SyncResult = { restored: changed(0), added: changed(2), removed: changed(3) + changed(4), revokes: changed(5) };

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

/** Work to do in Drive, with the student and the lessons the file belongs to (the first `limit` rows of each kind). */
export async function driveQueue(limit = 100) {
  const rows = (state: GrantState) =>
    all<GrantListRow>(
      `SELECT g.*, u.name AS student_name, u.email AS student_email,
              (SELECT GROUP_CONCAT(json_extract(l.content, '$.title.en'), ' · ') FROM lessons l WHERE l.video_provider = 'gdrive' AND l.video_ref = g.file_id) AS lesson_titles
         FROM drive_grants g LEFT JOIN users u ON u.id = g.user_id
        WHERE g.state = ?
        ORDER BY g.google_email, g.created_at LIMIT ?`,
      state,
      limit
    );
  const [pending, revoke] = await Promise.all([rows("pending"), rows("revoke_pending")]);
  return [...pending, ...revoke];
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
