import "server-only";
import { createClient, type QueryParams } from "next-sanity";
import { apiVersion, dataset, projectId, sanityConfigured } from "@/studio/env";

/**
 * Public content client: reads PUBLISHED documents from the public dataset.
 * Responses are cached in the Next.js data cache and tagged, so
 * `/api/revalidate` (Sanity webhook) can refresh them the moment an editor
 * publishes. Without the webhook, content refreshes within REVALIDATE_SECONDS.
 */
const REVALIDATE_SECONDS = 60;

const publicClient = sanityConfigured
  ? createClient({ projectId, dataset, apiVersion, useCdn: true, perspective: "published" })
  : null;

/**
 * Private client: reads documents under the `portal.` id path (enrollments,
 * lesson media). Sanity never serves documents whose id contains a dot to
 * unauthenticated requests, even in a public dataset, so these records are
 * only reachable with SANITY_API_READ_TOKEN, which never leaves the server.
 */
const readToken = process.env.SANITY_API_READ_TOKEN;
const privateClient =
  sanityConfigured && readToken
    ? createClient({
        projectId,
        dataset,
        apiVersion,
        useCdn: false,
        perspective: "published",
        token: readToken,
      })
    : null;

export const privateSanityConfigured = !!privateClient;

export async function sanityFetch<T>(
  query: string,
  params: QueryParams = {},
  tags: string[] = []
): Promise<T | null> {
  if (!publicClient) return null;
  try {
    return await publicClient.fetch<T>(query, params, {
      next: { revalidate: REVALIDATE_SECONDS, tags: ["sanity", ...tags] },
    });
  } catch (err) {
    if (process.env.NODE_ENV !== "production") {
      console.warn("[sanity] query failed, using local fallback:", (err as Error).message);
    }
    return null;
  }
}

/** Always fresh: enrollment changes and revocations apply on the next request. */
export async function privateSanityFetch<T>(query: string, params: QueryParams = {}): Promise<T | null> {
  if (!privateClient) return null;
  try {
    return await privateClient.fetch<T>(query, params, { cache: "no-store" });
  } catch (err) {
    console.error("[sanity:private] query failed:", (err as Error).message);
    return null;
  }
}
