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
 * Streaming (streamDriveFile): for lessons set to play in the website's
 * player, the server reads the video from Drive with the same access and
 * passes it to the student's browser, byte range by byte range, after the
 * portal's own access check. Students never need a Google account, the
 * file is never shared with them, and its Drive address never reaches the
 * browser.
 *
 * This code has been tested against a local imitation of Google's API
 * only. It has not been verified with a real Google account: do that once
 * the Google Cloud project exists (docs/GOOGLE-DRIVE.md).
 */

export const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";
const META_KEY = "google_drive_connection";
/** The current short-lived access token, encrypted, so each video request does not ask Google for a new one. */
const TOKEN_KEY = "google_drive_access";
const STREAM_ERROR_KEY = "google_drive_stream_error";
/** This server instance's copy of the access token. */
let memo: { token: string; exp: number; conn: number; checked: number } | null = null;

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
async function writeConnection(c: Stored) {
  memo = null;
  await run(`DELETE FROM app_meta WHERE key = ?`, TOKEN_KEY);
  await run(`INSERT INTO app_meta (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value`, META_KEY, JSON.stringify(c));
}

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
  memo = null;
  await run(`DELETE FROM app_meta WHERE key IN (?, ?)`, META_KEY, TOKEN_KEY);
}

async function accessToken(): Promise<string | null> {
  return (await freshToken())?.token ?? null;
}

/** Exchanges the stored refresh token for a new access token. */
async function freshToken(): Promise<{ token: string; expiresIn: number; conn: number } | null> {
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
  return res.ok && t.access_token ? { token: t.access_token, expiresIn: Math.max(60, Math.min(3600, Number((t as { expires_in?: number }).expires_in) || 3600)), conn: c.connectedAt } : null;
}

/**
 * An access token for streaming, reused until a minute before it expires:
 * from this instance's memory, then the database, then Google.
 */
async function streamToken(force = false): Promise<string | null> {
  const now = Date.now();
  if (!force && memo && memo.exp > now + 60_000 && now - memo.checked < 60_000) return memo.token;
  const c = await readConnection();
  if (!c || c.error || !driveApiConfigured()) {
    memo = null;
    return null;
  }
  if (!force && memo && memo.conn === c.connectedAt && memo.exp > now + 60_000) {
    memo.checked = now;
    return memo.token;
  }
  if (!force) {
    const row = await first<{ value: string }>(`SELECT value FROM app_meta WHERE key = ?`, TOKEN_KEY);
    if (row) {
      try {
        const v = JSON.parse(row.value) as { t: string; exp: number; conn: number };
        if (v.conn === c.connectedAt && v.exp > now + 60_000) {
          memo = { token: await unseal(v.t), exp: v.exp, conn: v.conn, checked: now };
          return memo.token;
        }
      } catch {
        // Unreadable: ask Google for a new token below.
      }
    }
  }
  const t = await freshToken();
  if (!t) {
    memo = null;
    return null;
  }
  const exp = now + t.expiresIn * 1000;
  memo = { token: t.token, exp, conn: t.conn, checked: now };
  await run(`INSERT INTO app_meta (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value`, TOKEN_KEY, JSON.stringify({ t: await seal(t.token), exp, conn: t.conn })).catch(() => 0);
  return t.token;
}

/* ------------------------------------------------------------------ */
/* Streaming                                                           */
/* ------------------------------------------------------------------ */

export interface StreamError {
  at: number;
  fileId: string;
  status: number;
  reason: string;
}

async function recordStreamError(e: StreamError) {
  console.error(`Drive streaming failed for a lesson video: ${e.status} ${e.reason}`);
  await run(`INSERT INTO app_meta (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value`, STREAM_ERROR_KEY, JSON.stringify(e)).catch(() => 0);
}

/** The last time Drive refused to stream a video, for the admin panel. */
export async function lastStreamError(): Promise<StreamError | null> {
  const row = await first<{ value: string }>(`SELECT value FROM app_meta WHERE key = ?`, STREAM_ERROR_KEY).catch(() => null);
  if (!row) return null;
  try {
    return JSON.parse(row.value) as StreamError;
  } catch {
    return null;
  }
}

export const explainStreamError = (e: Pick<StreamError, "status" | "reason">) =>
  /downloadQuotaExceeded/i.test(e.reason)
    ? "Google Drive's download limit for this file was reached (Drive limits how much one file can be downloaded in a day). Playback works again when Google lifts the limit, usually within 24 hours. For a video many students watch, a private upload is more reliable."
    : e.status === 404
      ? "The website cannot open this file in Drive. Choose it again with Choose from Google Drive, signed in as the connected account."
      : e.status === 401 || e.reason === "not_connected"
        ? "The Google account connection is missing or no longer accepted. Connect Google Drive again on the Video sharing page."
        : e.status === 429 || /rateLimit/i.test(e.reason)
          ? "Google asked the website to slow down. Playback usually recovers within minutes."
          : `Google Drive refused the video (${e.status || "no answer"}${e.reason ? `, ${e.reason}` : ""}).`;

const STREAM_HEADERS = ["content-type", "content-length", "content-range", "last-modified", "etag"];

/**
 * Passes a Drive file to the browser, honouring the browser's byte range
 * (seeking, and Safari's first bytes=0-1 request). Call only after the
 * portal's access check. Never cached by browsers or shared caches.
 */
export async function streamDriveFile(fileId: string, req: Request): Promise<Response> {
  let token = await streamToken();
  if (!token) {
    await recordStreamError({ at: Date.now(), fileId, status: 0, reason: "not_connected" });
    return new Response("This video is not available right now.", { status: 503, headers: { "Retry-After": "600", "Cache-Control": "no-store" } });
  }
  const range = req.headers.get("range");
  const get = (t: string) =>
    fetch(`${apiBase()}/drive/v3/files/${enc(fileId)}?alt=media&supportsAllDrives=true`, {
      headers: { Authorization: `Bearer ${t}`, ...(range ? { Range: range } : {}) },
      signal: req.signal,
    }).catch(() => null);
  let res = await get(token);
  if (res?.status === 401) {
    token = await streamToken(true);
    res = token ? await get(token) : res;
  }
  if (!res) return new Response("Google Drive could not be reached.", { status: 502, headers: { "Cache-Control": "no-store" } });
  if (res.ok || res.status === 416) {
    const h = new Headers();
    for (const k of STREAM_HEADERS) {
      const v = res.headers.get(k);
      if (v) h.set(k, v);
    }
    const type = h.get("content-type") ?? "";
    if (!/^(video|audio)\//.test(type)) h.set("content-type", "video/mp4");
    h.set("accept-ranges", "bytes");
    h.set("cache-control", "private, no-store");
    h.set("content-disposition", "inline");
    h.set("x-content-type-options", "nosniff");
    h.set("content-security-policy", "default-src 'none'; media-src 'self'; sandbox");
    return new Response(res.status === 416 ? null : res.body, { status: res.status, headers: h });
  }
  const data = (await res.json().catch(() => ({}))) as { error?: { errors?: { reason?: string }[] } };
  const reason = data.error?.errors?.[0]?.reason ?? "";
  await recordStreamError({ at: Date.now(), fileId, status: res.status, reason });
  return new Response("This video is not available right now.", { status: res.status === 404 ? 404 : 503, headers: { "Retry-After": "600", "Cache-Control": "no-store" } });
}

export interface DriveFileInfo {
  name: string;
  mimeType: string;
  size: number | null;
  durationSeconds: number | null;
  /** Anyone with the link can open it: the file is not private in Drive. */
  linkShared: boolean;
}

/** What the website can see of a Drive file, to check it before students stream it. */
export async function driveFileInfo(fileId: string): Promise<{ ok: true; info: DriveFileInfo } | { ok: false; error: string }> {
  const token = await streamToken();
  if (!token) return { ok: false, error: "Connect Google Drive on the Video sharing page first." };
  const meta = await drive(token, "GET", `/files/${enc(fileId)}?supportsAllDrives=true&fields=${enc("id,name,mimeType,size,videoMediaMetadata(durationMillis)")}`);
  if (!meta.ok) return { ok: false, error: meta.error.status === 404 ? "The website cannot open this file. Choose it with Choose from Google Drive, signed in as the connected Google account." : explain(meta.error) };
  const perms = await drive(token, "GET", `/files/${enc(fileId)}/permissions?supportsAllDrives=true&fields=${enc("permissions(type)")}`);
  const list = perms.ok ? ((perms.data.permissions ?? []) as { type: string }[]) : [];
  const vm = meta.data.videoMediaMetadata as { durationMillis?: string } | undefined;
  return {
    ok: true,
    info: {
      name: String(meta.data.name ?? ""),
      mimeType: String(meta.data.mimeType ?? ""),
      size: meta.data.size ? Number(meta.data.size) : null,
      durationSeconds: vm?.durationMillis ? Math.round(Number(vm.durationMillis) / 1000) : null,
      linkShared: list.some((p) => p.type === "anyone"),
    },
  };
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
// Eight shares and eight removals a run: on the Workers Free plan one request may make 50
// outside requests and 50 database queries; the rest is done by the next run.
export async function processDriveQueue(limit = 8) {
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
