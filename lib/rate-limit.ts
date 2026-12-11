import "server-only";

/**
 * Small in-memory sliding-window limiter. On serverless it is per instance,
 * so it slows down abuse rather than guaranteeing a global quota; swap in a
 * shared store (e.g. Upstash) if that ever matters.
 */
const g = globalThis as typeof globalThis & { __anlRateBuckets?: Map<string, number[]> };
const buckets = (g.__anlRateBuckets ??= new Map<string, number[]>());

export function rateLimit(key: string, limit: number, windowMs: number): boolean {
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

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  return (fwd?.split(",")[0] || req.headers.get("x-real-ip") || "unknown").trim();
}
