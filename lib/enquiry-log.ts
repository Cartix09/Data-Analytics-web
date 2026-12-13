import "server-only";

/**
 * Optional enquiry log: every submission is also POSTed as JSON to
 * ENQUIRY_WEBHOOK_URL, for example a Google Apps Script web app that appends
 * a row to a private Google Sheet (see docs/enquiry-sheet.gs). The sheet then
 * works as a free, private pipeline: New, Contacted, Qualified, Proposal
 * sent, Accepted, Closed. Optional: every enquiry is stored in the database
 * and managed in the admin panel (Enquiries); the sheet is only a mirror.
 *
 * The shared secret travels in the body because Apps Script cannot read
 * request headers. Use HTTPS (or a local http://localhost mock in tests).
 */
// Read per call: on Cloudflare the variables are available per request.
const url = () => process.env.ENQUIRY_WEBHOOK_URL?.trim() ?? "";
const secret = () => process.env.ENQUIRY_WEBHOOK_SECRET?.trim() ?? "";

export function webhookConfigured(): boolean {
  const u = url();
  return !!secret() && (/^https:\/\//.test(u) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(u));
}

export interface LogEntry {
  ref: string;
  kind: string;
  label: string;
  receivedAt: string;
  status: "New";
  name?: string;
  email?: string;
  company?: string;
  position?: string;
  service?: string;
  size?: string;
  timeline?: string;
  tools?: string;
  message?: string;
  details?: string;
  locale?: string;
  page?: string;
}

export async function logEnquiry(entry: LogEntry): Promise<boolean> {
  if (!webhookConfigured()) return false;
  try {
    const res = await fetch(url(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret: secret(), ...entry }),
      redirect: "follow",
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.error("[enquiry-log] webhook responded", res.status);
      return false;
    }
    // Apps Script answers 200 even when the script rejects the call, so read the body.
    const json = (await res.json().catch(() => null)) as { ok?: boolean } | null;
    if (!json?.ok) console.error("[enquiry-log] webhook did not confirm the entry");
    return !!json?.ok;
  } catch (err) {
    console.error("[enquiry-log] request failed:", (err as Error).message);
    return false;
  }
}
