"use server";

import { requirePermission } from "@/lib/server/auth";
import { batch, first, stmt } from "@/lib/server/db";
import { auditStmt } from "@/lib/server/audit";
import { ActionError, guarded, str, type ActionResult } from "@/lib/server/actions";
import { normEmail, syncDriveAccess } from "@/lib/server/drive";
import { disconnectDriveApi } from "@/lib/server/drive-api";

/**
 * Manual Drive sharing: staff share or remove access in Google Drive
 * themselves, then record it here. Recording never changes what a student
 * can open on the website; it only tracks what Drive should look like.
 */

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const FILE = /^[A-Za-z0-9_-]{10,100}$/;

function readKey(fileId: string, email: string) {
  if (!FILE.test(fileId) || !EMAIL.test(email)) throw new ActionError("This sharing task is no longer valid. Reload the page.");
  return { fileId, email: normEmail(email) };
}

export async function markDriveShared(fileId: string, email: string): Promise<ActionResult> {
  return guarded(async () => {
    const user = await requirePermission("students.manage");
    const k = readKey(fileId, email);
    const n = await first<{ n: number }>(`SELECT COUNT(*) AS n FROM drive_grants WHERE file_id = ? AND google_email = ? AND state = 'pending'`, k.fileId, k.email);
    if (!n?.n) return { ok: true, message: "Already recorded." };
    await batch([
      stmt(`UPDATE drive_grants SET state = 'granted', method = 'manual', error = NULL, updated_at = ? WHERE file_id = ? AND google_email = ? AND state = 'pending'`, Date.now(), k.fileId, k.email),
      auditStmt(user, { action: "drive.shared", entityType: "drive", entityId: k.fileId, summary: `Recorded Drive viewer access for ${k.email}` }),
    ]);
    return { ok: true, message: "Recorded as shared." };
  });
}

/** Every file still waiting for one Google account. */
export async function markAccountShared(email: string): Promise<ActionResult> {
  return guarded(async () => {
    const user = await requirePermission("students.manage");
    const e = normEmail(email);
    if (!EMAIL.test(e)) throw new ActionError("Reload the page and try again.");
    const n = await first<{ n: number }>(`SELECT COUNT(DISTINCT file_id) AS n FROM drive_grants WHERE google_email = ? AND state = 'pending'`, e);
    if (!n?.n) return { ok: true, message: "Already recorded." };
    await batch([
      stmt(`UPDATE drive_grants SET state = 'granted', method = 'manual', error = NULL, updated_at = ? WHERE google_email = ? AND state = 'pending'`, Date.now(), e),
      auditStmt(user, { action: "drive.shared", entityType: "drive", entityId: e, summary: `Recorded Drive viewer access to ${n.n} ${n.n === 1 ? "file" : "files"} for ${e}` }),
    ]);
    return { ok: true, message: `Recorded ${n.n} ${n.n === 1 ? "file" : "files"} as shared.` };
  });
}

/**
 * Records that access was removed in Drive. Access is checked again first:
 * if a student with this Google account has meanwhile been given access
 * again, nothing is removed and the task disappears.
 */
export async function markDriveRemoved(fileId: string, email: string): Promise<ActionResult> {
  return guarded(async () => {
    const user = await requirePermission("students.manage");
    const k = readKey(fileId, email);
    await syncDriveAccess();
    const still = await first<{ n: number }>(`SELECT COUNT(*) AS n FROM drive_grants WHERE file_id = ? AND google_email = ? AND state = 'revoke_pending'`, k.fileId, k.email);
    if (!still?.n) return { ok: true, message: "This access is needed again, so it was kept. Nothing to remove." };
    const needed = await first<{ n: number }>(`SELECT COUNT(*) AS n FROM drive_grants WHERE file_id = ? AND google_email = ? AND state <> 'revoke_pending'`, k.fileId, k.email);
    if (needed?.n) throw new ActionError("Another enrollment with this Google account still needs this file. Do not remove it in Drive.");
    await batch([
      stmt(`DELETE FROM drive_grants WHERE file_id = ? AND google_email = ? AND state = 'revoke_pending'`, k.fileId, k.email),
      auditStmt(user, { action: "drive.removed", entityType: "drive", entityId: k.fileId, summary: `Recorded removal of Drive access for ${k.email}` }),
    ]);
    return { ok: true, message: "Recorded as removed." };
  });
}

export async function checkDriveAccessNow(): Promise<ActionResult> {
  return guarded(async () => {
    await requirePermission("students.manage");
    const r = await syncDriveAccess();
    const parts = [r.added ? `${r.added} to share` : "", r.revokes ? `${r.revokes} to remove` : "", r.restored ? `${r.restored} kept after all` : ""].filter(Boolean);
    return { ok: true, message: parts.length ? `Access checked: ${parts.join(", ")}.` : "Access checked: nothing changed." };
  });
}

/* ------------------------------------------------------------------ */
/* Students' Google accounts                                           */
/* ------------------------------------------------------------------ */

async function loadStudent(id: string) {
  const s = await first<{ id: string; email: string; name: string; google_email: string | null; google_email_requested: string | null }>(
    `SELECT id, email, name, google_email, google_email_requested FROM users WHERE id = ? AND role = 'student'`,
    id
  );
  if (!s) throw new ActionError("This student no longer exists.");
  return s;
}

/** Staff set the Google account directly (empty: use the sign-in email). */
export async function setGoogleEmail(userId: string, fd: FormData): Promise<ActionResult> {
  return guarded(async () => {
    const user = await requirePermission("students.manage");
    const s = await loadStudent(userId);
    const raw = normEmail(str(fd, "google_email"));
    if (raw && (!EMAIL.test(raw) || raw.length > 200)) throw new ActionError("Enter a valid email address.", { google_email: "Enter a valid email address." });
    const next = raw && raw !== normEmail(s.email) ? raw : null;
    if ((s.google_email ?? null) === next) return { ok: true, message: "No changes." };
    await batch([
      stmt(`UPDATE users SET google_email = ?, google_email_requested = CASE WHEN google_email_requested = ? THEN NULL ELSE google_email_requested END, updated_at = ? WHERE id = ?`, next, raw, Date.now(), userId),
      auditStmt(user, { action: "student.google_email", entityType: "student", entityId: userId, summary: `Set the Google account for Drive videos of ${s.name || s.email} to ${next ?? "their sign-in email"}` }),
    ]);
    await syncDriveAccess();
    return { ok: true, message: "Saved. Sharing tasks were updated for the new account." };
  });
}

export async function approveGoogleEmail(userId: string): Promise<ActionResult> {
  return guarded(async () => {
    const user = await requirePermission("students.manage");
    const s = await loadStudent(userId);
    if (!s.google_email_requested) return { ok: true, message: "Nothing to approve." };
    const next = normEmail(s.google_email_requested) === normEmail(s.email) ? null : normEmail(s.google_email_requested);
    await batch([
      stmt(`UPDATE users SET google_email = ?, google_email_requested = NULL, updated_at = ? WHERE id = ?`, next, Date.now(), userId),
      auditStmt(user, { action: "student.google_email", entityType: "student", entityId: userId, summary: `Approved ${s.google_email_requested} as the Google account for Drive videos of ${s.name || s.email}` }),
    ]);
    await syncDriveAccess();
    return { ok: true, message: "Approved. Share the videos with the new account on the Video sharing page." };
  });
}

export async function declineGoogleEmail(userId: string): Promise<ActionResult> {
  return guarded(async () => {
    const user = await requirePermission("students.manage");
    const s = await loadStudent(userId);
    await batch([
      stmt(`UPDATE users SET google_email_requested = NULL, updated_at = ? WHERE id = ?`, Date.now(), userId),
      auditStmt(user, { action: "student.google_email_declined", entityType: "student", entityId: userId, summary: `Declined a Google account change for ${s.name || s.email}` }),
    ]);
    return { ok: true, message: "Declined. Their videos stay shared with the current account." };
  });
}

/* ------------------------------------------------------------------ */
/* Drive API connection                                                */
/* ------------------------------------------------------------------ */

/** Stops automatic sharing. Access already given in Drive stays; new work is listed for manual sharing. */
export async function disconnectDrive(): Promise<ActionResult> {
  return guarded(async () => {
    const user = await requirePermission("students.manage");
    if (user.role !== "owner" && user.role !== "admin") throw new ActionError("Only an owner or administrator can change the Google connection.");
    await disconnectDriveApi();
    await batch([auditStmt(user, { action: "drive.disconnected", summary: "Disconnected Google Drive: video sharing is manual again" })]);
    return { ok: true, message: "Disconnected. Sharing is manual again; access already given in Drive is unchanged." };
  });
}
