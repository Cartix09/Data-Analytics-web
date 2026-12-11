import "server-only";

/**
 * Transactional email through Resend's REST API (no SDK dependency).
 *
 * Needs RESEND_API_KEY. The sender comes from RESEND_FROM; until a domain is
 * verified in Resend, only "onboarding@resend.dev" works, and Resend will
 * only deliver it to the Resend account owner's address.
 */
export function emailConfigured(): boolean {
  return !!process.env.RESEND_API_KEY;
}

interface SendInput {
  to: string | string[];
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
}

export async function sendEmail({ to, subject, text, html, replyTo }: SendInput): Promise<{ ok: boolean; error?: string }> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { ok: false, error: "not_configured" };
  const from = process.env.RESEND_FROM || "ANLYTICS <onboarding@resend.dev>";
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: Array.isArray(to) ? to : [to],
        subject,
        text,
        ...(html ? { html } : {}),
        ...(replyTo ? { reply_to: [replyTo] } : {}),
      }),
      cache: "no-store",
    });
    if (!res.ok) {
      // Log the status only; the body can echo addresses.
      console.error("[email] Resend responded", res.status);
      return { ok: false, error: `status_${res.status}` };
    }
    return { ok: true };
  } catch (err) {
    console.error("[email] request failed:", (err as Error).message);
    return { ok: false, error: "network" };
  }
}

/** Minimal escaping for values interpolated into HTML emails. */
export function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
