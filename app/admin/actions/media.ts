"use server";

import { requirePermission, type SessionUser } from "@/lib/server/auth";
import { can } from "@/lib/auth/roles";
import { batch, bumpContentVersion, stmt } from "@/lib/server/db";
import { auditStmt } from "@/lib/server/audit";
import { ActionError, guarded, str, type ActionResult } from "@/lib/server/actions";
import { deleteMedia, getMedia, mediaUsage, type MediaRow } from "@/lib/server/media";

/** Website editors manage website images; course files belong to people who build courses. */
async function forMedia(id: string): Promise<{ user: SessionUser; media: MediaRow }> {
  const user = await requirePermission("media.manage");
  const media = await getMedia(id);
  if (!media) throw new ActionError("This file no longer exists.");
  if (media.bucket === "private" && !can(user.role, "courses.edit")) throw new ActionError("Course files can only be changed by course staff.");
  return { user, media };
}

const DASH = /[–—]/;

export async function updateMedia(id: string, fd: FormData): Promise<ActionResult> {
  return guarded(async () => {
    const { user, media } = await forMedia(id);
    const altEn = str(fd, "alt_en").slice(0, 300);
    const altAz = str(fd, "alt_az").slice(0, 300);
    const title = str(fd, "title").slice(0, 200);
    if (media.bucket === "public" && (DASH.test(altEn) || DASH.test(altAz))) throw new ActionError("Replace the long dash with a comma or full stop.");
    await batch([
      stmt(`UPDATE media SET alt_en = ?, alt_az = ?, title = ?, updated_at = ? WHERE id = ?`, altEn || null, altAz || null, title || null, Date.now(), id),
      auditStmt(user, { action: "media.updated", entityType: "media", entityId: id, summary: `Updated the description of ${media.filename}` }),
      // Website images: the new description shows on the next page view.
      ...(media.bucket === "public" ? [bumpContentVersion()] : []),
    ]);
    return { ok: true, message: "Saved." };
  });
}

export async function removeMedia(id: string): Promise<ActionResult> {
  return guarded(async () => {
    const { user, media } = await forMedia(id);
    if (user.role === "instructor" && media.created_by !== user.id) throw new ActionError("Instructors can delete only files they uploaded.");
    const usage = await mediaUsage(id);
    if (usage.length) throw new ActionError(`Still in use: ${usage.slice(0, 4).join("; ")}${usage.length > 4 ? ` and ${usage.length - 4} more` : ""}. Remove it there first.`);
    await deleteMedia(id);
    // Website images: the edge cache stops serving the file (worker/edge-cache.ts).
    await batch([auditStmt(user, { action: "media.deleted", entityType: "media", entityId: id, summary: `Deleted ${media.filename}` }), ...(media.bucket === "public" ? [bumpContentVersion()] : [])]);
    return { ok: true, message: "File deleted." };
  });
}
