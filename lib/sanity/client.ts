import "server-only";
import { draftMode } from "next/headers";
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

/**
 * Preview client (Sanity Presentation tool): reads drafts and marks every
 * editable string with invisible "stega" characters so the overlay can map
 * text on the page back to its field in the Studio. Only used while Next.js
 * draft mode is on, which only /api/draft-mode/enable can switch on after
 * Sanity has validated its one-time secret. Values that drive logic (enum
 * fields, keys, slugs, links) are never marked.
 */
const NO_STEGA = new Set(["level", "audience", "kind", "slot", "category", "day", "week", "disclosure"]);
export const previewClient =
  sanityConfigured && readToken
    ? createClient({
        projectId,
        dataset,
        apiVersion,
        useCdn: false,
        token: readToken,
        perspective: "drafts",
        stega: {
          enabled: true,
          studioUrl: "/studio",
          filter: (props) => {
            const last = props.sourcePath.at(-1);
            if (typeof last === "string" && NO_STEGA.has(last)) return false;
            return props.filterDefault(props);
          },
        },
      })
    : null;

/** Draft mode is only readable inside a request; anywhere else it is off. */
export async function isPreview(): Promise<boolean> {
  if (!previewClient) return false;
  try {
    return (await draftMode()).isEnabled;
  } catch {
    return false;
  }
}

export async function sanityFetch<T>(
  query: string,
  params: QueryParams = {},
  tags: string[] = []
): Promise<T | null> {
  if (!publicClient) return null;
  if (await isPreview()) {
    try {
      return await previewClient!.fetch<T>(query, params, { cache: "no-store" });
    } catch (err) {
      console.warn("[sanity:preview] query failed:", (err as Error).message);
      return null;
    }
  }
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
