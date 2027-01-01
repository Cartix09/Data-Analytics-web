import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { all, batch, first, hasDb, run, stmt, afterResponse } from "./db";
import { keyedHash, newId, randomToken } from "./crypto";
import { rateLimit, clientIp } from "./rate-limit";
import { auditStmt } from "./audit";
import { emailConfigured, sendEmail, senderVerified } from "@/lib/email";
import { signInEmail } from "@/lib/email-templates";
import { can, isStaff, type Permission, type Role } from "@/lib/auth/roles";
import { resolveSiteUrl } from "@/content/site";
import { isLocalHost, isSecureRequest } from "@/lib/secure-request";
import { SESSION_COOKIE_PLAIN, SESSION_COOKIE_SECURE } from "@/lib/cookie-names";
import { getDict } from "@/lib/i18n";
import type { Locale } from "@/content/types";

/**
 * Passwordless sign-in for staff and students.
 *
 *  - A sign-in link is a random 256-bit token. Only its keyed hash is stored,
 *    it expires after 15 minutes (invitations: 7 days) and is consumed with a
 *    single conditional UPDATE, so it works exactly once, on any instance.
 *  - Opening the link shows a button; only the POST from that button consumes
 *    it, so email scanners that pre-open links cannot use it up.
 *  - A session is another random token in an HttpOnly, Secure, SameSite=Lax
 *    cookie; the database holds its hash, expiry and revocation. Every request
 *    re-reads the session and the user's role and status, so suspensions and
 *    revocations apply on the next click.
 *  - The answer to "send me a link" is the same whether or not the address
 *    has an account.
 */

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  locale: Locale;
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
export const SIGNIN_TTL = 15 * MINUTE;
export const INVITE_TTL = 7 * DAY;
const SESSION = {
  staff: { absolute: 7 * DAY, idle: 24 * HOUR },
  student: { absolute: 30 * DAY, idle: 14 * DAY },
};

/** "__Host-" pins the cookie to this exact host over HTTPS (not available on plain-http local previews). */
export const sessionCookieName = async () => ((await isSecureRequest()) ? SESSION_COOKIE_SECURE : SESSION_COOKIE_PLAIN);

/** Sign-in is available only when links can actually reach people and tokens are keyed. */
export function authConfigured(): boolean {
  if (!hasDb()) return false;
  const secretOk = (process.env.AUTH_SECRET?.length ?? 0) >= 32;
  return secretOk && emailConfigured() && senderVerified();
}

/** Development without email: links are printed to the server console instead. */
const devLinks = () => process.env.NODE_ENV === "development" && hasDb();

export function signInAvailable(): boolean {
  return authConfigured() || devLinks();
}

/* ------------------------------------------------------------------ */
/* Current user                                                        */
/* ------------------------------------------------------------------ */

type SessionRow = {
  id_hash: string;
  expires_at: number;
  last_seen_at: number;
  id: string;
  email: string;
  name: string;
  role: Role;
  status: string;
  locale: Locale;
};

export const currentUser = cache(async (): Promise<SessionUser | null> => {
  if (!hasDb()) return null;
  const token = (await cookies()).get(await sessionCookieName())?.value;
  if (!token || token.length > 200) return null;
  const row = await first<SessionRow>(
    `SELECT s.id_hash, s.expires_at, s.last_seen_at, u.id, u.email, u.name, u.role, u.status, u.locale
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.id_hash = ? AND s.revoked_at IS NULL`,
    keyedHash(token, "session")
  );
  if (!row) return null;
  const now = Date.now();
  const limits = isStaff(row.role) ? SESSION.staff : SESSION.student;
  if (row.expires_at <= now || now - row.last_seen_at > limits.idle || row.status !== "active") return null;
  if (now - row.last_seen_at > 5 * MINUTE) afterResponse(run(`UPDATE sessions SET last_seen_at = ? WHERE id_hash = ?`, now, row.id_hash));
  return { id: row.id, email: row.email, name: row.name, role: row.role, locale: row.locale };
});

/* ------------------------------------------------------------------ */
/* Guards: every admin page, action and API route calls one of these   */
/* ------------------------------------------------------------------ */

export class AccessDeniedError extends Error {
  constructor(message = "You do not have permission to do this.") {
    super(message);
    this.name = "AccessDeniedError";
  }
}

/** For admin pages: signed-in staff, or redirect to the admin sign-in. */
export async function requireStaffPage(permission?: Permission): Promise<SessionUser> {
  const user = await currentUser();
  if (!user) redirect("/admin/login");
  if (!isStaff(user.role)) redirect("/admin/login?error=forbidden");
  if (permission && !can(user.role, permission)) notFound();
  return user;
}

/** For server actions and route handlers: throws instead of redirecting. */
export async function requirePermission(permission: Permission): Promise<SessionUser> {
  const user = await currentUser();
  if (!user || !isStaff(user.role) || !can(user.role, permission)) throw new AccessDeniedError();
  return user;
}

/** Instructors manage only the courses assigned to them. */
export async function canManageCourse(user: SessionUser, courseId: string): Promise<boolean> {
  if (user.role === "owner" || user.role === "admin") return true;
  if (user.role !== "instructor") return false;
  const row = await first<{ ok: number }>(`SELECT 1 AS ok FROM courses WHERE id = ? AND instructor_id = ?`, courseId, user.id);
  return !!row;
}

export async function requireCourse(user: SessionUser, courseId: string) {
  if (!(await canManageCourse(user, courseId))) throw new AccessDeniedError();
}

/** Downloads (GET): refuse requests started by another website. */
export function assertNotCrossSite(req: Request) {
  if (req.headers.get("sec-fetch-site") === "cross-site") throw new AccessDeniedError("Open this link from the admin panel.");
}

/** Route handlers: the request must come from this site (defence in depth on top of SameSite cookies). */
export function assertSameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (!origin || !host) throw new AccessDeniedError("Missing origin.");
  let o: URL;
  try {
    o = new URL(origin);
  } catch {
    throw new AccessDeniedError("Bad origin.");
  }
  const allowed = new Set([host, new URL(resolveSiteUrl()).host]);
  if (!allowed.has(o.host)) throw new AccessDeniedError("Cross-site request refused.");
}

/* ------------------------------------------------------------------ */
/* Sign-in links                                                       */
/* ------------------------------------------------------------------ */

export type Area = "admin" | "learn";

/** Only same-site relative paths, and students never into /admin. */
export function safeNext(next: string | null | undefined, role: Role): string {
  const fallback = isStaff(role) ? "/admin" : "/learn";
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\") || next.length > 300) return fallback;
  // Browsers drop tabs and line breaks inside URLs, so "/<tab>/evil.example" would become
  // "//evil.example". Refuse whitespace and control characters, then confirm the path stays here.
  if (/[\u0000-\u0020\u007f]/.test(next)) return fallback;
  const base = "https://same-site.invalid";
  try {
    if (new URL(next, base).origin !== base) return fallback;
  } catch {
    return fallback;
  }
  if (!isStaff(role) && next.startsWith("/admin")) return "/learn";
  return next;
}

async function issueToken(userId: string, purpose: "signin" | "invite", nextPath: string | null): Promise<string> {
  const token = randomToken(32);
  const now = Date.now();
  await run(
    `INSERT INTO auth_tokens (token_hash, user_id, purpose, next_path, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)`,
    keyedHash(token, "link"),
    userId,
    purpose,
    nextPath,
    now,
    now + (purpose === "invite" ? INVITE_TTL : SIGNIN_TTL)
  );
  return token;
}

/**
 * Where sign-in links point: the configured site address. Only under `next dev`, opened
 * at a local address (localhost, 127.0.0.1, the LAN address), the link returns to that
 * address instead, because the browser keeps the sign-in per address. A production build
 * never lets the Host header decide where a sign-in link goes.
 */
async function linkBase(): Promise<string> {
  if (process.env.NODE_ENV !== "development") return resolveSiteUrl();
  const host = (await headers()).get("host") ?? "";
  return host && isLocalHost(host) ? `http://${host}` : resolveSiteUrl();
}

/** Staff confirm on the admin's own page, students on the portal's. */
const linkFor = async (token: string, role: Role) => `${await linkBase()}/${isStaff(role) ? "admin" : "learn"}/verify?token=${encodeURIComponent(token)}`;

async function deliverLink(to: string, url: string, kind: "signin" | "invite-staff" | "invite-student", locale: Locale, name?: string) {
  if (!authConfigured()) {
    if (devLinks()) console.info(`\n[auth:dev] ${kind} link for ${to}:\n${url}\n`);
    return { ok: devLinks() };
  }
  const t = getDict(locale).learn.email;
  const copy =
    kind === "invite-staff"
      ? { subject: "Your ANLYTICS admin account", greeting: name ? `Hello ${name},` : "Hello,", body: "You have been invited to the ANLYTICS administration panel. The link below signs you in and is valid for 7 days. It works once.", button: "Open the admin panel", footer: "If you did not expect this invitation, you can ignore this email." }
      : kind === "invite-student"
        ? { subject: t.inviteSubject, greeting: name ? fmtName(t.greetingName, name) : t.greeting, body: t.inviteBody, button: t.button, footer: t.footer }
        : { subject: t.subject, greeting: t.greeting, body: t.body, button: t.button, footer: t.footer };
  const mail = signInEmail({ lang: locale, ...copy, url });
  return sendEmail({ to, subject: copy.subject, text: mail.text, html: mail.html, tag: kind.startsWith("invite") ? "invite" : "sign_in" });
}

const fmtName = (template: string, name: string) => template.replace("{name}", name);

/**
 * "Email me a link". Same answer whether or not the address has an account.
 * Staff links are only issued from the admin sign-in page; student links from /learn.
 */
export async function requestSignInLink(emailInput: string, area: Area, next: string | null, locale: Locale): Promise<"sent" | "invalid" | "rate_limited" | "unavailable"> {
  if (!signInAvailable()) return "unavailable";
  const email = emailInput.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 200) return "invalid";
  const ip = clientIp(await headers());
  if (!(await rateLimit(`signin-ip:${ip}`, 10, 15 * MINUTE)) || !(await rateLimit(`signin-email:${email}`, 5, 15 * MINUTE))) return "rate_limited";

  const user = await first<{ id: string; role: Role; status: string; locale: Locale }>(`SELECT id, role, status, locale FROM users WHERE email = ?`, email);
  const eligible = user && user.status !== "suspended" && (area === "admin" ? isStaff(user.role) : true);
  if (user && eligible) {
    const token = await issueToken(user.id, "signin", next ? safeNext(next, user.role) : null);
    const res = await deliverLink(email, await linkFor(token, user.role), "signin", area === "learn" ? locale : user.locale);
    if (!res.ok) console.error("[auth] sign-in email could not be sent");
  }
  return "sent";
}

/** Sends an invitation link to a user created in the admin panel. */
export async function sendInvitation(userId: string): Promise<{ ok: boolean; devUrl?: string }> {
  const user = await first<{ email: string; name: string; role: Role; locale: Locale }>(`SELECT email, name, role, locale FROM users WHERE id = ?`, userId);
  if (!user) return { ok: false };
  const token = await issueToken(userId, "invite", null);
  const url = await linkFor(token, user.role);
  const res = await deliverLink(user.email, url, isStaff(user.role) ? "invite-staff" : "invite-student", user.locale, user.name);
  // Local development without email only: the admin shows the link to copy.
  return { ok: !!res.ok, devUrl: !authConfigured() && devLinks() ? url : undefined };
}

/** Whether a link can still be used (for the confirmation page; does not consume it). */
export async function peekToken(token: string): Promise<"valid" | "used" | "expired" | "invalid"> {
  return (await inspectToken(token)).state;
}

export async function inspectToken(token: string | undefined): Promise<{ state: "valid" | "used" | "expired" | "invalid"; email?: string; role?: Role }> {
  if (!token || token.length > 200 || !hasDb()) return { state: "invalid" };
  const row = await first<{ expires_at: number; used_at: number | null; email: string; role: Role }>(
    `SELECT t.expires_at, t.used_at, u.email, u.role FROM auth_tokens t JOIN users u ON u.id = t.user_id WHERE t.token_hash = ?`,
    keyedHash(token, "link")
  );
  if (!row) return { state: "invalid" };
  if (row.used_at) return { state: "used" };
  if (row.expires_at <= Date.now()) return { state: "expired" };
  return { state: "valid", email: row.email, role: row.role };
}

/**
 * Consumes a link and starts a session. The conditional UPDATE is atomic:
 * two simultaneous requests cannot both succeed.
 */
export async function consumeLinkAndSignIn(token: string): Promise<{ ok: true; next: string } | { ok: false; reason: "used" | "expired" | "invalid" | "suspended" }> {
  if (!token || token.length > 200 || !hasDb()) return { ok: false, reason: "invalid" };
  const now = Date.now();
  const hash = keyedHash(token, "link");
  const claimed = await first<{ user_id: string; purpose: string; next_path: string | null }>(
    `UPDATE auth_tokens SET used_at = ? WHERE token_hash = ? AND used_at IS NULL AND expires_at > ? RETURNING user_id, purpose, next_path`,
    now,
    hash,
    now
  );
  if (!claimed) {
    const state = await peekToken(token);
    return { ok: false, reason: state === "valid" ? "invalid" : state };
  }
  const user = await first<{ id: string; email: string; role: Role; status: string }>(`SELECT id, email, role, status FROM users WHERE id = ?`, claimed.user_id);
  if (!user) return { ok: false, reason: "invalid" };
  if (user.status === "suspended") return { ok: false, reason: "suspended" };

  const sessionToken = randomToken(32);
  const limits = isStaff(user.role) ? SESSION.staff : SESSION.student;
  const ua = ((await headers()).get("user-agent") ?? "").slice(0, 200);
  const store = await cookies();
  const cookieName = await sessionCookieName();
  const previous = store.get(cookieName)?.value;
  await batch([
    // Session fixation: a new random session every sign-in, and the previous one on this browser ends.
    ...(previous ? [stmt(`UPDATE sessions SET revoked_at = ? WHERE id_hash = ? AND revoked_at IS NULL`, now, keyedHash(previous, "session"))] : []),
    stmt(`INSERT INTO sessions (id_hash, user_id, created_at, expires_at, last_seen_at, user_agent) VALUES (?, ?, ?, ?, ?, ?)`, keyedHash(sessionToken, "session"), user.id, now, now + limits.absolute, now, ua),
    stmt(`UPDATE users SET status = 'active', last_login_at = ?, updated_at = ? WHERE id = ?`, now, now, user.id),
    // Other outstanding links for this person stop working once one has been used.
    stmt(`UPDATE auth_tokens SET used_at = ? WHERE user_id = ? AND used_at IS NULL AND purpose = 'signin'`, now, user.id),
    auditStmt({ id: user.id, email: user.email }, { action: claimed.purpose === "invite" ? "auth.invite_accepted" : "auth.signin", entityType: "user", entityId: user.id, summary: `${user.email} signed in` }),
  ]);
  store.set(cookieName, sessionToken, { httpOnly: true, secure: await isSecureRequest(), sameSite: "lax", path: "/", expires: new Date(now + limits.absolute) });
  return { ok: true, next: safeNext(claimed.next_path, user.role) };
}

export async function signOutCurrent() {
  const store = await cookies();
  const name = await sessionCookieName();
  const token = store.get(name)?.value;
  if (token && hasDb()) await run(`UPDATE sessions SET revoked_at = ? WHERE id_hash = ? AND revoked_at IS NULL`, Date.now(), keyedHash(token, "session"));
  store.delete(name);
}

/** Ends every session of a user (suspension, role change, "sign out everywhere"). */
export const revokeSessionsStmt = (userId: string) => stmt(`UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL`, Date.now(), userId);

export async function activeSessions(userId: string) {
  return all<{ created_at: number; last_seen_at: number; expires_at: number; user_agent: string | null }>(
    `SELECT created_at, last_seen_at, expires_at, user_agent FROM sessions WHERE user_id = ? AND revoked_at IS NULL AND expires_at > ? ORDER BY last_seen_at DESC`,
    userId,
    Date.now()
  );
}

export { newId };
