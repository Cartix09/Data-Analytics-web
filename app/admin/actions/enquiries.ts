"use server";

import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/server/auth";
import { batch, first, stmt } from "@/lib/server/db";
import { auditStmt } from "@/lib/server/audit";
import { ActionError, guarded, str, type ActionResult } from "@/lib/server/actions";
import { ENQUIRY_STATUSES, STATUS_LABELS, notifyTeam, setNotifyPending, type EnquiryStatus } from "@/lib/server/enquiries";

const load = async (id: string) => {
  const e = await first<{ id: string; ref: string; status: EnquiryStatus; notify_status: string; assigned_to: string | null }>(`SELECT id, ref, status, notify_status, assigned_to FROM enquiries WHERE id = ?`, id);
  if (!e) throw new ActionError("This enquiry no longer exists.");
  return e;
};
const activity = (id: string, actorId: string, kind: string, body: string) => stmt(`INSERT INTO enquiry_activity (enquiry_id, at, actor_id, kind, body) VALUES (?, ?, ?, ?, ?)`, id, Date.now(), actorId, kind, body.slice(0, 4000));

export async function setEnquiryStatus(id: string, status: EnquiryStatus): Promise<ActionResult> {
  return guarded(async () => {
    const user = await requirePermission("enquiries.manage");
    if (!ENQUIRY_STATUSES.includes(status)) throw new ActionError("Choose a valid status.");
    const e = await load(id);
    if (e.status === status) return { ok: true };
    await batch([
      stmt(`UPDATE enquiries SET status = ?, updated_at = ? WHERE id = ?`, status, Date.now(), id),
      activity(id, user.id, "status", `Status changed from ${STATUS_LABELS[e.status]} to ${STATUS_LABELS[status]}`),
      auditStmt(user, { action: "enquiry.status", entityType: "enquiry", entityId: id, summary: `Enquiry ${e.ref}: ${STATUS_LABELS[status]}` }),
    ]);
    return { ok: true, message: `Marked as ${STATUS_LABELS[status]}.` };
  });
}

export async function assignEnquiry(id: string, userId: string): Promise<ActionResult> {
  return guarded(async () => {
    const user = await requirePermission("enquiries.manage");
    const e = await load(id);
    const target = userId ? await first<{ name: string; email: string }>(`SELECT name, email FROM users WHERE id = ? AND role IN ('owner', 'admin')`, userId) : null;
    if (userId && !target) throw new ActionError("Choose a team member.");
    await batch([
      stmt(`UPDATE enquiries SET assigned_to = ?, updated_at = ? WHERE id = ?`, userId || null, Date.now(), id),
      activity(id, user.id, "assign", target ? `Assigned to ${target.name || target.email}` : "Unassigned"),
      auditStmt(user, { action: "enquiry.assigned", entityType: "enquiry", entityId: id, summary: `Enquiry ${e.ref}: ${target ? `assigned to ${target.name || target.email}` : "unassigned"}` }),
    ]);
    return { ok: true, message: target ? "Assigned." : "Unassigned." };
  });
}

export async function addEnquiryNote(id: string, fd: FormData): Promise<ActionResult> {
  return guarded(async () => {
    const user = await requirePermission("enquiries.manage");
    await load(id);
    const body = str(fd, "body");
    if (!body) throw new ActionError("Write the note first.", { body: "Required." });
    if (body.length > 4000) throw new ActionError("Notes are limited to 4000 characters.");
    await batch([activity(id, user.id, "note", body), stmt(`UPDATE enquiries SET updated_at = ? WHERE id = ?`, Date.now(), id)]);
    return { ok: true, message: "Note added." };
  });
}

export async function retryNotification(id: string): Promise<ActionResult> {
  return guarded(async () => {
    const user = await requirePermission("enquiries.manage");
    const e = await load(id);
    if (e.notify_status === "sent") return { ok: true, message: "The team was already notified." };
    await setNotifyPending(id);
    const r = await notifyTeam(id, { mirror: false, actorId: user.id });
    if (r.status === "not_configured") throw new ActionError("No team inbox is configured, so there is nothing to send to. See Settings and status.");
    if (!r.ok) throw new ActionError("The email still could not be sent. The enquiry itself is safely stored.");
    return { ok: true, message: "Notification sent." };
  });
}

/** Personal data deletion on request. The reference number stays in the activity log only. */
export async function deleteEnquiry(id: string): Promise<ActionResult> {
  return guarded(async () => {
    const user = await requirePermission("data.delete");
    const e = await load(id);
    await batch([stmt(`DELETE FROM enquiries WHERE id = ?`, id), auditStmt(user, { action: "enquiry.deleted", entityType: "enquiry", entityId: id, summary: `Deleted enquiry ${e.ref} and its personal data` })]);
    redirect("/admin/enquiries?flash=deleted");
  });
}
