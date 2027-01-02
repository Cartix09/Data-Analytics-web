import "server-only";
import { afterResponse, first, hasDb, run } from "./db";
import { keyedHash } from "./crypto";

/**
 * Persistent fixed-window rate limit in D1, shared by every Worker instance.
 * Keys are hashed, so the table holds no email or IP address.
 * Returns true while the caller is under the limit.
 */
export async function rateLimit(key: string, limit: number, windowMs: number): Promise<boolean> {
  if (!hasDb()) return true;
  const start = Math.floor(Date.now() / windowMs) * windowMs;
  const row = await first<{ count: number }>(
    `INSERT INTO rate_limits (key, window_start, count) VALUES (?, ?, 1)
     ON CONFLICT (key, window_start) DO UPDATE SET count = count + 1
     RETURNING count`,
    keyedHash(key, "rate"),
    start
  );
  // Cleanup runs in the background, at most once an hour per Worker instance.
  if (Date.now() - lastCleanup > CLEANUP_EVERY && Math.random() < 0.1) {
    lastCleanup = Date.now();
    afterResponse(cleanup());
  }
  return (row?.count ?? 0) <= limit;
}

const CLEANUP_EVERY = 3_600_000;
let lastCleanup = 0;

/** Drops expired counters, sign-in tokens and sessions (each delete uses an index). */
async function cleanup() {
  const now = Date.now();
  await run(`DELETE FROM rate_limits WHERE window_start < ?`, now - 2 * 86_400_000);
  await run(`DELETE FROM auth_tokens WHERE expires_at < ?`, now - 86_400_000);
  await run(`DELETE FROM sessions WHERE expires_at < ?`, now);
  await run(`DELETE FROM sessions WHERE revoked_at < ?`, now - 7 * 86_400_000);
}

/**
 * A rate limit kept in the memory of one Worker instance, for frequent,
 * low-risk requests (progress saves) where a database write per request
 * would cost more than it protects. What those requests can change is
 * bounded on its own (see the progress route).
 */
const windows = new Map<string, { start: number; count: number }>();
export function memoryRateLimit(key: string, limit: number, windowMs: number): boolean {
  const start = Math.floor(Date.now() / windowMs) * windowMs;
  const w = windows.get(key);
  if (!w || w.start !== start) {
    if (windows.size > 5000) windows.clear();
    windows.set(key, { start, count: 1 });
    return true;
  }
  w.count++;
  return w.count <= limit;
}

export function clientIp(headers: Headers): string {
  return (headers.get("cf-connecting-ip") || headers.get("x-forwarded-for")?.split(",")[0] || "unknown").trim();
}
