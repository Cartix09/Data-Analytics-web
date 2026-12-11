import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { kvConfigured, kvPipeline } from "@/lib/kv";

/**
 * Signed, expiring tokens (HMAC-SHA256) for magic links and sessions.
 *
 * AUTH_SECRET (32+ random characters) is required in production. In local
 * development a random per-process secret is used, so dev links and
 * sessions simply stop working after a restart.
 */
// Kept on globalThis: the dev server can evaluate this module more than once
// (per compiled route), and every copy must share one secret and nonce list.
const store = globalThis as typeof globalThis & { __anlDevSecret?: string; __anlUsedNonces?: Map<string, number> };

export function authSecret(): string | null {
  const s = process.env.AUTH_SECRET;
  if (s && s.length >= 32) return s;
  if (process.env.NODE_ENV !== "production") {
    store.__anlDevSecret ??= randomBytes(32).toString("hex");
    return store.__anlDevSecret;
  }
  return null;
}

type Purpose = "magic" | "session";

function key(purpose: Purpose): Buffer {
  const secret = authSecret();
  if (!secret) throw new Error("AUTH_SECRET is not configured");
  // Separate keys per purpose: a session token can never pass as a magic link.
  return createHmac("sha256", secret).update(`anlytics:${purpose}:v1`).digest();
}

const b64 = (buf: Buffer | string) => Buffer.from(buf).toString("base64url");

export interface TokenPayload {
  /** Lowercased email. */
  e: string;
  /** Expiry, ms since epoch. */
  x: number;
  /** Random nonce (magic links are single use). */
  n: string;
}

export function signToken(purpose: Purpose, email: string, ttlMs: number): { token: string; payload: TokenPayload } {
  const payload: TokenPayload = { e: email.toLowerCase().trim(), x: Date.now() + ttlMs, n: randomBytes(12).toString("base64url") };
  const body = b64(JSON.stringify(payload));
  const sig = b64(createHmac("sha256", key(purpose)).update(body).digest());
  return { token: `${body}.${sig}`, payload };
}

export type VerifyResult = { ok: true; payload: TokenPayload } | { ok: false; reason: "invalid" | "expired" };

export function verifyToken(purpose: Purpose, token: string | undefined | null): VerifyResult {
  if (!token || token.length > 1024 || !authSecret()) return { ok: false, reason: "invalid" };
  const [body, sig] = token.split(".");
  if (!body || !sig) return { ok: false, reason: "invalid" };
  const expected = createHmac("sha256", key(purpose)).update(body).digest();
  const given = Buffer.from(sig, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return { ok: false, reason: "invalid" };
  let payload: TokenPayload;
  try {
    payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    return { ok: false, reason: "invalid" };
  }
  if (typeof payload?.e !== "string" || typeof payload?.x !== "number") return { ok: false, reason: "invalid" };
  if (Date.now() > payload.x) return { ok: false, reason: "expired" };
  return { ok: true, payload };
}

/**
 * Used magic-link nonces. With the shared store (lib/kv.ts) a link works
 * once across every server instance. Without it the record is per instance
 * and the 15 minute expiry bounds the remaining window.
 */
const used = (store.__anlUsedNonces ??= new Map<string, number>());

function memoryConsume(nonce: string, expiresAt: number): boolean {
  const now = Date.now();
  for (const [n, x] of used) if (x < now) used.delete(n);
  if (used.has(nonce)) return false;
  used.set(nonce, expiresAt);
  return true;
}

export async function consumeNonce(nonce: string, expiresAt: number): Promise<boolean> {
  if (kvConfigured) {
    const ttl = Math.max(1000, expiresAt - Date.now());
    const out = await kvPipeline([["SET", `anl:nonce:${nonce}`, "1", "PX", ttl, "NX"]]);
    if (out) return out[0] === "OK";
  }
  return memoryConsume(nonce, expiresAt);
}

export async function isNonceUsed(nonce: string): Promise<boolean> {
  if (kvConfigured) {
    const out = await kvPipeline([["EXISTS", `anl:nonce:${nonce}`]]);
    if (out) return Number(out[0]) === 1;
  }
  return used.has(nonce);
}
