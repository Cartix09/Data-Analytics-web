import "server-only";
import { createHash } from "node:crypto";
import { kvConfigured, kvPipeline } from "@/lib/kv";

/**
 * Rate limiter. With the shared store (lib/kv.ts) the quota is global across
 * serverless instances (fixed window per key). Without it, or if the store
 * fails, it falls back to an in-memory sliding window per instance, which
 * slows abuse down but does not guarantee a global quota.
 */
const g = globalThis as typeof globalThis & { __anlRateBuckets?: Map<string, number[]> };
const buckets = (g.__anlRateBuckets ??= new Map<string, number[]>());

function memoryLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const hits = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (hits.length >= limit) {
    buckets.set(key, hits);
    return false;
  }
  hits.push(now);
  buckets.set(key, hits);
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (!v.some((t) => now - t < windowMs)) buckets.delete(k);
  }
  return true;
}

export async function rateLimit(key: string, limit: number, windowMs: number): Promise<boolean> {
  if (kvConfigured) {
    const slot = Math.floor(Date.now() / windowMs);
    // Keys can contain an email address: only a hash leaves the server.
    const k = `anl:rl:${createHash("sha256").update(key).digest("base64url").slice(0, 32)}:${slot}`;
    const out = await kvPipeline([
      ["INCR", k],
      ["PEXPIRE", k, windowMs],
    ]);
    if (out) return Number(out[0]) <= limit;
  }
  return memoryLimit(key, limit, windowMs);
}

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  return (fwd?.split(",")[0] || req.headers.get("x-real-ip") || "unknown").trim();
}
