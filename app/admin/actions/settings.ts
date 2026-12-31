"use server";

import { requirePermission } from "@/lib/server/auth";
import { batch, stmt } from "@/lib/server/db";
import { auditStmt } from "@/lib/server/audit";
import { ActionError, guarded, type ActionResult } from "@/lib/server/actions";
import { cleanupStaleUploads } from "@/lib/server/media";
import { emailConfigured, sendEmail } from "@/lib/email";

export async function cleanUp(): Promise<ActionResult> {
  return guarded(async () => {
    const user = await requirePermission("data.export");
    await cleanupStaleUploads();
    const now = Date.now();
    await batch([
      stmt(`DELETE FROM sessions WHERE expires_at < ? OR (revoked_at IS NOT NULL AND revoked_at < ?)`, now, now - 30 * 86_400_000),
      stmt(`DELETE FROM auth_tokens WHERE expires_at < ?`, now - 86_400_000),
      stmt(`DELETE FROM rate_limits WHERE window_start < ?`, now - 86_400_000),
      auditStmt(user, { action: "settings.cleanup", summary: "Removed expired sign-ins and unfinished uploads" }),
    ]);
    return { ok: true, message: "Cleaned up expired sign-ins and unfinished uploads." };
  });
}

/** Sends a test email to the signed-in team member only. */
export async function sendTestEmail(): Promise<ActionResult> {
  return guarded(async () => {
    const user = await requirePermission("data.export");
    if (!emailConfigured()) throw new ActionError("Email is not configured: RESEND_API_KEY is missing.");
    const r = await sendEmail({ to: user.email, subject: "ANLYTICS test email", text: `This is a test from the ANLYTICS admin panel, sent to ${user.email} at ${new Date().toISOString()}. Email delivery works.`, tag: "test" });
    await batch([auditStmt(user, { action: "settings.test_email", summary: `Sent a test email to ${user.email}: ${r.ok ? "accepted" : "failed"}` })]);
    if (!r.ok) throw new ActionError(`The email service refused the message: ${r.error ?? "unknown error"}.`);
    return { ok: true, message: `Accepted by the email service. Check ${user.email}.` };
  });
}
