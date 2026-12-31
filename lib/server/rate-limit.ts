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
  if (Math.random() < 0.02) afterResponse(cleanup());
  return (row?.count ?? 0) <= limit;
}

/** Drops expired counters, sign-in tokens and sessions. Runs occasionally in the background. */
async function cleanup() {
  const now = Date.now();
  await run(`DELETE FROM rate_limits WHERE window_start < ?`, now - 2 * 86_400_000);
  await run(`DELETE FROM auth_tokens WHERE expires_at < ?`, now - 86_400_000);
  await run(`DELETE FROM sessions WHERE expires_at < ? OR revoked_at < ?`, now, now - 7 * 86_400_000);
}

export function clientIp(headers: Headers): string {
  return (headers.get("cf-connecting-ip") || headers.get("x-forwarded-for")?.split(",")[0] || "unknown").trim();
}
