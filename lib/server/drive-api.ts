import "server-only";
import { all, first, run } from "./db";
import { resolveSiteUrl } from "@/content/site";

/**
 * Optional Drive API automation (Option B).
 *
 * When Alish connects his Google account, the website adds and removes
 * viewer access on Drive video files itself, instead of listing the work
 * for manual sharing. It uses only the drive.file scope: the website can
 * touch only the files Alish picks for lessons with the Google Picker,
 * never the rest of his Drive.
 *
 * The refresh token never leaves the server: it is stored encrypted
 * (AES-GCM, key derived from AUTH_SECRET) in the database and used only
 * by server code. Calls are made one at a time, as Google asks for
 * sharing changes.
 *
 * This code has been tested against a local imitation of Google's API
 * only. It has not been verified with a real Google account: do that once
 * the Google Cloud project exists (docs/GOOGLE-DRIVE.md).
 */

export const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";
const META_KEY = "google_drive_connection";

/** Local test servers only, like RESEND_API_BASE. */
function testBase(): string | null {
  const o = process.env.GOOGLE_TEST_BASE?.trim();
  return o && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o) ? o : null;
}
const accountsBase = () => testBase() ?? "https://accounts.google.com";
const oauthBase = () => testBase() ?? "https://oauth2.googleapis.com";
const apiBase = () => testBase() ?? "https://www.googleapis.com";

export const redirectUri = () => `${resolveSiteUrl()}/api/admin/google/callback`;

/** The Google Cloud OAuth client is set up (secrets present). */
export const driveApiConfigured = () => !!(process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim() && (process.env.AUTH_SECRET?.length ?? 0) >= 32);

interface Stored {
  email: string;
  refresh: string;
  scope: string;
  connectedAt: number;
  connectedBy: string;
  error?: string;
}

/* ------------------------------------------------------------------ */
/* Token storage                                                       */
/* ------------------------------------------------------------------ */

const b64 = (b: ArrayBuffer | Uint8Array) => Buffer.from(b instanceof Uint8Array ? b : new Uint8Array(b)).toString("base64url");
const unb64 = (s: string) => new Uint8Array(Buffer.from(s, "base64url"));

async function aesKey() {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`google-drive-token:${process.env.AUTH_SECRET ?? ""}`));
  return crypto.subtle.importKey("raw", digest, "AES-GCM", false, ["encrypt", "decrypt"]);
}
async function seal(text: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await aesKey(), new TextEncoder().encode(text));
  return `${b64(iv)}.${b64(ct)}`;
}
async function unseal(s: string) {
  const [iv, ct] = s.split(".");
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(iv) }, await aesKey(), unb64(ct));
  return new TextDecoder().decode(pt);
}

async function readConnection(): Promise<Stored | null> {
  const row = await first<{ value: string }>(`SELECT value FROM app_meta WHERE key = ?`, META_KEY);
  if (!row) return null;
  try {
    return JSON.parse(row.value) as Stored;
  } catch {
    return null;
  }
}
const writeConnection = (c: Stored) => run(`INSERT INTO app_meta (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value`, META_KEY, JSON.stringify(c));

export async function driveApiConnected() {
  if (!driveApiConfigured()) return false;
  const c = await readConnection();
  return !!c && !c.error;
}

export interface DriveApiStatus {
  configured: boolean;
  connected: boolean;
  email: string | null;
  connectedAt: number | null;
  error: string | null;
  /** Client id and browser key for the Google Picker in the lesson editor (both public by design). */
  picker: { clientId: string; apiKey: string; appId: string } | null;
}

export async function driveApiStatus(): Promise<DriveApiStatus> {
  const configured = driveApiConfigured();
  const c = configured ? await readConnection() : null;
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim() ?? "";
  const apiKey = process.env.GOOGLE_PICKER_API_KEY?.trim() ?? "";
  const appId = process.env.GOOGLE_PROJECT_NUMBER?.trim() ?? "";
  return {
    configured,
    connected: !!c && !c.error,
    email: c?.email ?? null,
    connectedAt: c?.connectedAt ?? null,
    error: c?.error ?? null,
    picker: configured && c && !c.error && apiKey && /^\d+$/.test(appId) ? { clientId, apiKey, appId } : null,
  };
}

/* ------------------------------------------------------------------ */
/* Connecting                                                          */
/* ------------------------------------------------------------------ */

export function authorizeUrl(state: string) {
  const q = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
    redirect_uri: redirectUri(),
    response_type: "code",
    scope: `openid email ${DRIVE_SCOPE}`,
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    state,
  });
  return `${accountsBase()}/o/oauth2/v2/auth?${q}`;
}

function emailFromIdToken(idToken: string | undefined): string | null {
  // Received directly from Google's token endpoint over TLS, so the payload can be read without verifying the signature.
  try {
    const payload = JSON.parse(Buffer.from((idToken ?? "").split(".")[1] ?? "", "base64url").toString("utf8")) as { email?: string; email_verified?: boolean };
    return payload.email && payload.email_verified !== false ? payload.email.toLowerCase() : null;
  } catch {
    return null;
  }
}

export async function completeConnection(code: string, actorId: string): Promise<{ ok: true; email: string } | { ok: false; error: string }> {
  const res = await fetch(`${oauthBase()}/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ code, client_id: process.env.GOOGLE_CLIENT_ID!.trim(), client_secret: process.env.GOOGLE_CLIENT_SECRET!.trim(), redirect_uri: redirectUri(), grant_type: "authorization_code" }),
  }).catch(() => null);
  if (!res) return { ok: false, error: "Google could not be reached. Try again." };
  const t = (await res.json().catch(() => ({}))) as { refresh_token?: string; id_token?: string; scope?: string; error?: string; error_description?: string };
  if (!res.ok) return { ok: false, error: `Google refused the connection (${t.error ?? res.status}).` };
  if (!t.scope?.split(" ").includes(DRIVE_SCOPE)) return { ok: false, error: "Drive access was not granted. Connect again and allow access to the files you choose." };
  if (!t.refresh_token) return { ok: false, error: "Google did not grant lasting access. Remove ANLYTICS under Third-party connections in your Google Account, then connect again." };
  const email = emailFromIdToken(t.id_token);
  if (!email) return { ok: false, error: "Google did not confirm the account's email address." };
  await writeConnection({ email, refresh: await seal(t.refresh_token), scope: t.scope, connectedAt: Date.now(), connectedBy: actorId });
  return { ok: true, email };
}

export async function disconnectDriveApi() {
  const c = await readConnection();
  if (c && !c.error) {
    // Best effort: also withdraw the access at Google.
    const token = await unseal(c.refresh).catch(() => null);
    if (token) await fetch(`${oauthBase()}/revoke`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ token }) }).catch(() => null);
  }
  await run(`DELETE FROM app_meta WHERE key = ?`, META_KEY);
}

async function accessToken(): Promise<string | null> {
  const c = await readConnection();
  if (!c || c.error || !driveApiConfigured()) return null;
  const refresh = await unseal(c.refresh).catch(() => null);
  if (!refresh) {
    await writeConnection({ ...c, error: "The stored access could not be read (AUTH_SECRET changed). Connect again." });
    return null;
  }
  const res = await fetch(`${oauthBase()}/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ refresh_token: refresh, client_id: process.env.GOOGLE_CLIENT_ID!.trim(), client_secret: process.env.GOOGLE_CLIENT_SECRET!.trim(), grant_type: "refresh_token" }),
  }).catch(() => null);
  if (!res) return null;
  const t = (await res.json().catch(() => ({}))) as { access_token?: string; error?: string };
  if (t.error === "invalid_grant") {
    // Revoked by the user, expired (Testing apps: after 7 days), or the password changed.
    await writeConnection({ ...c, error: "Google no longer accepts the stored access. Connect again." });
    return null;
  }
  return res.ok && t.access_token ? t.access_token : null;
}

/* ------------------------------------------------------------------ */
/* Sharing                                                             */
/* ------------------------------------------------------------------ */

type ApiError = { status: number; reason: string; message: string };

async function drive(token: string, method: string, path: string, body?: unknown): Promise<{ ok: true; data: Record<string, unknown> } | { ok: false; error: ApiError }> {
  const res = await fetch(`${apiBase()}/drive/v3${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  }).catch(() => null);
  if (!res) return { ok: false, error: { status: 0, reason: "network", message: "Google could not be reached." } };
  if (res.status === 204) return { ok: true, data: {} };
  const data = (await res.json().catch(() => ({}))) as { error?: { message?: string; errors?: { reason?: string }[] } } & Record<string, unknown>;
  if (res.ok) return { ok: true, data };
  return { ok: false, error: { status: res.status, reason: data.error?.errors?.[0]?.reason ?? "", message: data.error?.message ?? "" } };
}

const rateLimited = (e: ApiError) => e.status === 429 || /rateLimitExceeded|userRateLimitExceeded|sharingRateLimitExceeded/.test(e.reason);

function explain(e: ApiError): string {
  if (rateLimited(e)) return "Google's sharing limit was reached. Retried at the next check.";
  if (e.status === 404) return "The website cannot open this file in Drive. Choose it once with Choose from Google Drive in the lesson editor.";
  if (e.reason === "invalidSharingRequest" || /no Google account/i.test(e.message)) return "This email has no Google account. Ask the student for their Google account and set it on their student page.";
  if (e.status === 403) return "Drive refused the change (no permission to share this file).";
  if (e.status === 401) return "Google no longer accepts the stored access. Connect again.";
  return `Drive error ${e.status || ""} ${e.reason}`.trim();
}

const enc = encodeURIComponent;

/**
 * Carries out queued changes through the Drive API, one call at a time:
 * shares pending files as Viewer (no notification email), removes access
 * that has ended. Never removes owner or editor access, nor access that
 * comes from a shared folder; those are reported for manual handling.
 */
export async function processDriveQueue(limit = 25) {
  const token = await accessToken();
  if (!token) return { done: 0, failed: 0 };
  let done = 0;
  let failed = 0;
  const now = () => Date.now();

  const shares = await all<{ file_id: string; google_email: string }>(`SELECT DISTINCT file_id, google_email FROM drive_grants WHERE state = 'pending' ORDER BY updated_at LIMIT ?`, limit);
  for (const g of shares) {
    const r = await drive(token, "POST", `/files/${enc(g.file_id)}/permissions?sendNotificationEmail=false&supportsAllDrives=true&fields=id`, { role: "reader", type: "user", emailAddress: g.google_email });
    if (r.ok) {
      await run(`UPDATE drive_grants SET state = 'granted', method = 'api', permission_id = ?, error = NULL, attempts = attempts + 1, updated_at = ? WHERE file_id = ? AND google_email = ? AND state = 'pending'`, String(r.data.id ?? ""), now(), g.file_id, g.google_email);
      done++;
    } else {
      await run(`UPDATE drive_grants SET error = ?, attempts = attempts + 1, updated_at = ? WHERE file_id = ? AND google_email = ? AND state = 'pending'`, explain(r.error), now(), g.file_id, g.google_email);
      failed++;
      if (rateLimited(r.error) || r.error.status === 401) return { done, failed };
    }
  }

  const revokes = await all<{ file_id: string; google_email: string; permission_id: string | null }>(
    `SELECT file_id, google_email, MAX(permission_id) AS permission_id FROM drive_grants WHERE state = 'revoke_pending' GROUP BY file_id, google_email ORDER BY MIN(updated_at) LIMIT ?`,
    limit
  );
  for (const g of revokes) {
    // Last safety check: never remove access another valid enrollment still needs.
    const needed = await first<{ n: number }>(`SELECT COUNT(*) AS n FROM drive_grants WHERE file_id = ? AND google_email = ? AND state <> 'revoke_pending'`, g.file_id, g.google_email);
    if (needed?.n) continue;
    const list = await drive(token, "GET", `/files/${enc(g.file_id)}/permissions?supportsAllDrives=true&fields=${enc("permissions(id,type,role,emailAddress,permissionDetails(inherited))")}`);
    let fail: string | null = null;
    if (!list.ok) {
      // A 404 can mean the website was never given this file (drive.file), not that access is gone:
      // keep the task, so the access is removed by hand rather than assumed removed.
      fail = list.error.status === 404 ? "The website cannot open this file in Drive, so access was not removed. Remove it in Drive by hand." : explain(list.error);
    } else {
      const perms = (list.data.permissions ?? []) as { id: string; type: string; role: string; emailAddress?: string; permissionDetails?: { inherited?: boolean }[] }[];
      const p = perms.find((x) => x.type === "user" && x.emailAddress?.toLowerCase() === g.google_email);
      if (!p) {
        await run(`DELETE FROM drive_grants WHERE file_id = ? AND google_email = ? AND state = 'revoke_pending'`, g.file_id, g.google_email);
        done++;
        continue;
      }
      if (p.role !== "reader" && p.role !== "commenter") fail = "This account has editor or owner access in Drive, so it was not removed automatically.";
      else if (p.permissionDetails?.length && p.permissionDetails.every((d) => d.inherited)) fail = "This access comes from a shared folder. Remove it on the folder in Drive.";
      else {
        const del = await drive(token, "DELETE", `/files/${enc(g.file_id)}/permissions/${enc(p.id)}?supportsAllDrives=true`);
        if (del.ok || del.error.status === 404) {
          await run(`DELETE FROM drive_grants WHERE file_id = ? AND google_email = ? AND state = 'revoke_pending'`, g.file_id, g.google_email);
          done++;
          continue;
        }
        fail = explain(del.error);
        if (rateLimited(del.error)) {
          await run(`UPDATE drive_grants SET error = ?, attempts = attempts + 1, updated_at = ? WHERE file_id = ? AND google_email = ? AND state = 'revoke_pending'`, fail, now(), g.file_id, g.google_email);
          return { done, failed: failed + 1 };
        }
      }
    }
    if (fail) {
      await run(`UPDATE drive_grants SET error = ?, attempts = attempts + 1, updated_at = ? WHERE file_id = ? AND google_email = ? AND state = 'revoke_pending'`, fail, now(), g.file_id, g.google_email);
      failed++;
    }
  }
  return { done, failed };
}
