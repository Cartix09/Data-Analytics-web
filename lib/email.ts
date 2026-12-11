import "server-only";

/**
 * Transactional email through Resend's REST API (no SDK dependency).
 *
 *   RESEND_API_KEY    required to send anything.
 *   CONTACT_TO_EMAIL  the inbox that receives enquiries (server only, never shown).
 *   RESEND_FROM       sender, e.g. "ANLYTICS <hello@your-domain>". Until a
 *                     domain is verified in Resend, leave it empty: the default
 *                     sender onboarding@resend.dev can only deliver to the
 *                     address that owns the Resend account, which is enough
 *                     for enquiry notifications if that is CONTACT_TO_EMAIL.
 *                     Messages to anyone else (enquiry confirmations, portal
 *                     sign-in links) need a verified domain.
 *
 * RESEND_API_BASE may point at a local mock (http://localhost or 127.0.0.1
 * only) so tests can check real payloads without sending anything.
 */
const DEFAULT_FROM = "ANLYTICS <onboarding@resend.dev>";

export function emailConfigured(): boolean {
  return !!process.env.RESEND_API_KEY;
}

/** Enquiry notifications can be delivered to the team inbox. */
export function inboxConfigured(): boolean {
  return emailConfigured() && !!process.env.CONTACT_TO_EMAIL?.trim();
}

/** A verified sending domain: mail can go to any recipient, not only the account owner. */
export function senderVerified(): boolean {
  const from = process.env.RESEND_FROM?.trim();
  if (!emailConfigured() || !from) return false;
  const domain = from.match(/@([^>\s]+)>?\s*$/)?.[1]?.toLowerCase();
  return !!domain && domain !== "resend.dev";
}

function apiBase(): string {
  const override = process.env.RESEND_API_BASE?.trim();
  if (override && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(override)) return override;
  return "https://api.resend.com";
}

interface SendInput {
  to: string | string[];
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
  /** Repeating a request with the same key never sends twice (Resend keeps keys for 24 hours). */
  idempotencyKey?: string;
  tag?: string;
}

export async function sendEmail({ to, subject, text, html, replyTo, idempotencyKey, tag }: SendInput): Promise<{ ok: boolean; error?: string }> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { ok: false, error: "not_configured" };
  const from = process.env.RESEND_FROM?.trim() || DEFAULT_FROM;
  try {
    const res = await fetch(`${apiBase()}/emails`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
      },
      body: JSON.stringify({
        from,
        to: Array.isArray(to) ? to : [to],
        subject,
        text,
        ...(html ? { html } : {}),
        ...(replyTo ? { reply_to: [replyTo] } : {}),
        ...(tag ? { tags: [{ name: "type", value: tag.replace(/[^\w-]/g, "_") }] } : {}),
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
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

/** Escaping for values interpolated into HTML emails. */
export function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
