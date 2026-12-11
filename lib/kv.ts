import "server-only";

/**
 * Optional shared key-value store (Upstash Redis over its REST API, no SDK).
 *
 * Serverless functions do not share memory, so anything kept in a Map is
 * per instance: a rate limit can be spread across instances and a used
 * sign-in link could be replayed on another one. With a store configured,
 * both become global. Without it, callers fall back to in-memory state.
 *
 * Configure with UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN (the
 * Upstash console) or KV_REST_API_URL and KV_REST_API_TOKEN (the names the
 * Vercel Marketplace integration creates). Both are server-only.
 */
const url = (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "").replace(/\/$/, "");
const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "";

export const kvConfigured = !!(url && token);

type Cmd = (string | number)[];

/** Runs commands in one round trip. Returns null when the store is missing or failing. */
export async function kvPipeline(cmds: Cmd[]): Promise<unknown[] | null> {
  if (!kvConfigured) return null;
  try {
    const res = await fetch(`${url}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(cmds),
      cache: "no-store",
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) {
      console.error("[kv] store responded", res.status);
      return null;
    }
    const out = (await res.json()) as { result?: unknown; error?: string }[];
    if (!Array.isArray(out) || out.some((r) => r?.error)) {
      console.error("[kv] command error");
      return null;
    }
    return out.map((r) => r.result);
  } catch (err) {
    console.error("[kv] request failed:", (err as Error).message);
    return null;
  }
}
