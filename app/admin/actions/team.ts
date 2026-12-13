"use server";

import { requirePermission, revokeSessionsStmt, sendInvitation, currentUser, AccessDeniedError } from "@/lib/server/auth";
import { canManageRole, isStaff, ROLE_LABELS, type Role } from "@/lib/auth/roles";
import { batch, first, stmt } from "@/lib/server/db";
import { newId } from "@/lib/server/crypto";
import { auditStmt } from "@/lib/server/audit";
import { ActionError, guarded, str, type ActionResult } from "@/lib/server/actions";

const STAFF: Role[] = ["owner", "admin", "editor", "instructor"];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

async function loadStaff(id: string) {
  const u = await first<{ id: string; email: string; name: string; role: Role; status: string; last_login_at: number | null }>(`SELECT id, email, name, role, status, last_login_at FROM users WHERE id = ?`, id);
  if (!u || !isStaff(u.role)) throw new ActionError("This team member no longer exists.");
  return u;
}
const activeOwners = async () => (await first<{ n: number }>(`SELECT COUNT(*) AS n FROM users WHERE role = 'owner' AND status <> 'suspended'`))?.n ?? 0;

export async function inviteStaff(fd: FormData): Promise<ActionResult<{ devUrl?: string }>> {
  return guarded<{ devUrl?: string }>(async () => {
    const actor = await requirePermission("team.manage");
    const email = str(fd, "email").toLowerCase();
    const name = str(fd, "name").slice(0, 120);
    const role = str(fd, "role") as Role;
    if (!EMAIL.test(email) || email.length > 200) throw new ActionError("Enter a valid email address.", { email: "Enter a valid email address." });
    if (!STAFF.includes(role)) throw new ActionError("Choose a role.", { role: "Required." });
    if (!canManageRole(actor.role, role)) throw new ActionError(`You cannot give the ${ROLE_LABELS[role]} role.`);
    const existing = await first<{ role: string }>(`SELECT role FROM users WHERE email = ?`, email);
    if (existing) throw new ActionError(existing.role === "student" ? "This address belongs to a student account. Use another address for the admin panel." : "This person is already on the team.", { email: "Already in use." });
    const id = newId();
    const now = Date.now();
    await batch([
      stmt(`INSERT INTO users (id, email, name, role, status, locale, created_at, updated_at, invited_by) VALUES (?, ?, ?, ?, 'invited', 'en', ?, ?, ?)`, id, email, name, role, now, now, actor.id),
      auditStmt(actor, { action: "team.invited", entityType: "user", entityId: id, summary: `Invited ${name || email} as ${ROLE_LABELS[role]}` }),
    ]);
    const r = await sendInvitation(id);
    if (!r.ok) return { ok: true, message: "Added, but the invitation email could not be sent. Try Resend invitation." };
    return { ok: true, message: r.devUrl ? "Added. Email is not set up locally: copy the link below." : `Invitation sent to ${email}. The link is valid for 7 days.`, data: { devUrl: r.devUrl } };
  });
}

export async function changeRole(id: string, role: Role): Promise<ActionResult> {
  return guarded(async () => {
    const actor = await requirePermission("team.manage");
    if (id === actor.id) throw new ActionError("You cannot change your own role. Ask another owner.");
    const u = await loadStaff(id);
    if (!STAFF.includes(role)) throw new ActionError("Choose a staff role.");
    if (!canManageRole(actor.role, u.role) || !canManageRole(actor.role, role)) throw new AccessDeniedError("You cannot make this change.");
    if (u.role === "owner" && role !== "owner" && (await activeOwners()) <= 1) throw new ActionError("There must always be at least one owner.");
    await batch([
      stmt(`UPDATE users SET role = ?, updated_at = ? WHERE id = ?`, role, Date.now(), id),
      auditStmt(actor, { action: "team.role", entityType: "user", entityId: id, summary: `Changed ${u.name || u.email} from ${ROLE_LABELS[u.role]} to ${ROLE_LABELS[role]}` }),
    ]);
    return { ok: true, message: `Now ${ROLE_LABELS[role]}. It applies on their next page load.` };
  });
}

export async function setStaffStatus(id: string, status: "active" | "suspended"): Promise<ActionResult> {
  return guarded(async () => {
    const actor = await requirePermission("team.manage");
    if (id === actor.id) throw new ActionError("You cannot suspend yourself.");
    const u = await loadStaff(id);
    if (!canManageRole(actor.role, u.role)) throw new AccessDeniedError("You cannot change this account.");
    if (status === "suspended" && u.role === "owner" && (await activeOwners()) <= 1) throw new ActionError("There must always be at least one active owner.");
    const next = status === "suspended" ? "suspended" : u.last_login_at ? "active" : "invited";
    await batch([
      stmt(`UPDATE users SET status = ?, updated_at = ? WHERE id = ?`, next, Date.now(), id),
      ...(status === "suspended" ? [revokeSessionsStmt(id), stmt(`UPDATE auth_tokens SET used_at = ? WHERE user_id = ? AND used_at IS NULL`, Date.now(), id)] : []),
      auditStmt(actor, { action: status === "suspended" ? "team.suspended" : "team.restored", entityType: "user", entityId: id, summary: `${status === "suspended" ? "Suspended" : "Restored"} ${u.name || u.email}` }),
    ]);
    return { ok: true, message: status === "suspended" ? "Suspended and signed out everywhere." : "Access restored." };
  });
}

export async function resendStaffInvite(id: string): Promise<ActionResult<{ devUrl?: string }>> {
  return guarded<{ devUrl?: string }>(async () => {
    const actor = await requirePermission("team.manage");
    const u = await loadStaff(id);
    if (!canManageRole(actor.role, u.role)) throw new AccessDeniedError();
    if (u.status === "suspended") throw new ActionError("Restore the account first.");
    const r = await sendInvitation(id);
    await batch([auditStmt(actor, { action: "team.invited", entityType: "user", entityId: id, summary: `Re-sent the invitation to ${u.name || u.email}` })]);
    if (!r.ok) throw new ActionError("The invitation email could not be sent. Check Settings and status.");
    return { ok: true, message: r.devUrl ? "Email is not set up locally: copy the link below." : "Invitation sent.", data: { devUrl: r.devUrl } };
  });
}

export async function signOutStaff(id: string): Promise<ActionResult> {
  return guarded(async () => {
    const actor = await currentUser();
    if (!actor || !isStaff(actor.role)) throw new AccessDeniedError();
    // Anyone may sign themselves out everywhere; others need team.manage.
    if (id !== actor.id) await requirePermission("team.manage");
    const u = await loadStaff(id);
    if (id !== actor.id && !canManageRole(actor.role, u.role)) throw new AccessDeniedError();
    await batch([revokeSessionsStmt(id), auditStmt(actor, { action: "team.signed_out", entityType: "user", entityId: id, summary: `Signed ${id === actor.id ? "themselves" : u.name || u.email} out of every device` })]);
    return { ok: true, message: "Signed out of every device." };
  });
}

export async function updateOwnName(fd: FormData): Promise<ActionResult> {
  return guarded(async () => {
    const actor = await currentUser();
    if (!actor || !isStaff(actor.role)) throw new AccessDeniedError();
    const name = str(fd, "name").slice(0, 120);
    await batch([stmt(`UPDATE users SET name = ?, updated_at = ? WHERE id = ?`, name, Date.now(), actor.id)]);
    return { ok: true, message: "Saved." };
  });
}
