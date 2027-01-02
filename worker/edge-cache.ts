/**
 * Edge cache for the public website, in front of Next.js.
 *
 * Why: on Workers Free every request has a small CPU budget, and a page view
 * is one server render for the page plus one for each link Next.js prefetches
 * (seven in the header). Cached answers skip Next.js entirely.
 *
 * What is cached (Cloudflare's Cache API, per data centre):
 *   - the public marketing pages and their link prefetches (RSC), the bootcamp
 *     campaign pages, sitemap.xml and robots.txt;
 *   - public website images under /media/img/ (deleting one or changing its
 *     description bumps the content version too).
 *
 * What never is: any request with a session or preview cookie (so signed-in
 * students and staff, and staff previews of drafts), /admin, /learn, /api,
 * private course files and videos, anything but GET, a response that sets a
 * cookie, and anything but a 200. Only paths on the allow list below qualify.
 *
 * The key holds the build and deployed version (a deploy never serves pages
 * that point at old scripts), the website content version (every publish in
 * the admin panel bumps app_meta.content_version, so the next view renders
 * fresh), the language (from the same cookie the pages use; an Azerbaijani
 * page is never stored under the English key, checked against <html lang>),
 * the path and the query without ad-tracking parameters, and, for prefetches,
 * the Next.js navigation headers.
 *
 * Enrolment changes bump the content version as well (the bootcamp's places
 * left). Pages are fresh for an hour (the footer year); the bootcamp pages
 * for a minute, because their offer prices change on set dates. After that,
 * for up to a day, a website page's stored copy is still served at once
 * while a fresh one renders in the background (stale-while-revalidate): on
 * a quiet site most visits used to find the hour had passed and waited for
 * a full render. Only the time passing can make such a copy out of date
 * (every edit changes the key), and the bootcamp pages are never served stale.
 * If anything here fails, the request is rendered as if there were no cache.
 */
import { LOCALE_COOKIE, isLocale } from "../lib/locale";
import { PREVIEW_COOKIE, SESSION_COOKIES } from "../lib/cookie-names";

type Kind = "page" | "bootcamp" | "file" | "media";

const PAGE = [
  /^\/$/,
  /^\/about$/,
  /^\/consulting$/,
  /^\/corporate-training$/,
  /^\/courses$/,
  /^\/courses\/[a-z0-9-]{1,80}$/,
  /^\/resources$/,
  /^\/contact$/,
  /^\/legal\/(privacy|terms)$/,
  /^\/login$/,
];
const BOOTCAMP = /^\/bootcamp(\/en)?$/;
const FILE = /^\/(sitemap\.xml|robots\.txt)$/;
/** Same shape app/media/[...key]/route.ts accepts: random keys, never reused. */
const MEDIA = /^\/media\/img\/[0-9]{4}-[0-9]{2}\/[A-Za-z0-9_-]+\.[a-z0-9]+$/;

export const TTL: Record<Kind, number> = { page: 3600, bootcamp: 60, file: 3600, media: 86400 };
/** How long after TTL a stored copy may still be served while a fresh one renders (0: never). */
export const STALE: Record<Kind, number> = { page: 86400, bootcamp: 0, file: 86400, media: 0 };
const FRESH_UNTIL = "x-anl-fresh-until";
/** Copies this Worker instance is already rendering again, so a burst of visits starts one render. */
const refreshing = new Set<string>();

/** Ad and analytics parameters: no page reads them, so they are left out of the key. */
const TRACKING = /^(utm_[a-z_]+|fbclid|gclid|gbraid|wbraid|dclid|msclkid|igshid|ttclid|twclid|li_fat_id|mc_cid|mc_eid|yclid|srsltid|_ga|_gl)$/i;
/**
 * Parameters that change a page: Next.js's prefetch marker and the ones the
 * contact and consulting pages read. Any other parameter renders uncached, so
 * a page that starts reading a new one can never be served the wrong copy.
 */
const KEYED = new Set(["_rsc", "intent", "area", "course", "team"]);

/** Headers Next.js uses to shape a prefetch or navigation payload. */
const RSC_HEADERS = ["rsc", "next-router-prefetch", "next-router-segment-prefetch", "next-router-state-tree", "next-url"];

export interface CacheEnv {
  DB?: D1Database;
}

function cookieValue(header: string, name: string): string | undefined {
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return undefined;
}

/** Which kind of cacheable request this is, or null to render as usual. */
export function classify(request: Request, url: URL): Kind | null {
  if (request.method !== "GET") return null;
  if (request.headers.has("authorization") || request.headers.has("next-action") || request.headers.has("range")) return null;
  const cookie = request.headers.get("cookie") ?? "";
  if (cookie && (SESSION_COOKIES.some((n) => cookieValue(cookie, n) !== undefined) || cookieValue(cookie, PREVIEW_COOKIE) !== undefined)) return null;
  const p = url.pathname;
  if (MEDIA.test(p)) return "media";
  // ?lang= stores a language preference and redirects (middleware.ts); other unknown parameters render as usual.
  for (const k of url.searchParams.keys()) if (!KEYED.has(k) && !TRACKING.test(k)) return null;
  if (PAGE.some((re) => re.test(p))) return "page";
  if (BOOTCAMP.test(p)) return "bootcamp";
  if (FILE.test(p)) return "file";
  return null;
}

/**
 * The language the page renders in, by the same rules as the app: the bootcamp
 * pages by address (middleware.ts), every other page by the language cookie,
 * English without one (lib/i18n.ts getLocale).
 */
export function localeOf(request: Request, url: URL): "en" | "az" {
  if (BOOTCAMP.test(url.pathname)) return url.pathname === "/bootcamp/en" ? "en" : "az";
  const v = cookieValue(request.headers.get("cookie") ?? "", LOCALE_COOKIE);
  return isLocale(v) ? v : "en";
}

async function sha(text: string): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(d).slice(0, 12)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function cacheKey(request: Request, url: URL, kind: Kind, build: string, contentVersion: string): Promise<Request> {
  if (kind === "media") return new Request(`${url.origin}/__edge-cache/media/${encodeURIComponent(contentVersion)}${url.pathname}`);
  const params = [...url.searchParams].filter(([k]) => !TRACKING.test(k)).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const query = params.length ? "?" + new URLSearchParams(params).toString() : "";
  // Any navigation header gives its own copy: plain page loads never share one with a prefetch.
  const shaped = RSC_HEADERS.some((h) => request.headers.has(h));
  const variant = shaped ? "rsc-" + (await sha(RSC_HEADERS.map((h) => `${h}=${request.headers.get(h) ?? ""}`).join("\n"))) : "html";
  const locale = localeOf(request, url);
  return new Request(`${url.origin}/__edge-cache/${encodeURIComponent(build)}/${encodeURIComponent(contentVersion)}/${locale}/${variant}${url.pathname}${query}`);
}

const CONTENT_TYPES: Record<Kind, RegExp> = {
  page: /^(text\/html|text\/x-component)\b/,
  bootcamp: /^(text\/html|text\/x-component)\b/,
  file: /^(application\/xml|text\/xml|text\/plain)\b/,
  media: /^image\//,
};

function storable(res: Response, kind: Kind): boolean {
  if (res.status !== 200 || res.headers.has("set-cookie") || res.headers.has("content-range")) return false;
  return CONTENT_TYPES[kind].test(res.headers.get("content-type") ?? "");
}

/** The stored copy: fresh for TTL seconds and kept STALE seconds more, with the browser-facing headers kept aside. */
function forStorage(res: Response, body: ArrayBuffer, kind: Kind): Response {
  const h = new Headers(res.headers);
  h.set("x-anl-cc", res.headers.get("cache-control") ?? "");
  h.set("x-anl-vary", res.headers.get("vary") ?? "");
  h.delete("vary");
  h.set("cache-control", `public, max-age=${TTL[kind] + STALE[kind]}`);
  h.set(FRESH_UNTIL, String(Date.now() + TTL[kind] * 1000));
  return new Response(body, { status: 200, headers: h });
}

/** What the browser gets back from a stored copy: the headers the page was rendered with. */
function fromStorage(hit: Response, state: "HIT" | "STALE" = "HIT"): Response {
  const h = new Headers(hit.headers);
  const cc = h.get("x-anl-cc");
  const vary = h.get("x-anl-vary");
  h.delete(FRESH_UNTIL);
  h.delete("x-anl-cc");
  h.delete("x-anl-vary");
  if (cc) h.set("cache-control", cc);
  else h.delete("cache-control");
  if (vary) h.set("vary", vary);
  h.set("x-anl-cache", state);
  return new Response(hit.body, { status: hit.status, headers: h });
}

function marked(res: Response, value: string): Response {
  const out = new Response(res.body, res);
  out.headers.set("x-anl-cache", value);
  return out;
}

async function contentVersion(env: CacheEnv): Promise<string | null> {
  if (!env.DB) return null;
  const v = await env.DB.prepare(`SELECT value FROM app_meta WHERE key = 'content_version'`).first<string>("value");
  return v ?? "0";
}

/**
 * Serves `request` from the edge cache, or renders it with `render` (and
 * stores the answer when it qualifies). Never throws because of the cache.
 */
export async function withEdgeCache(request: Request, env: CacheEnv, ctx: ExecutionContext, build: string, render: () => Promise<Response>): Promise<Response> {
  const url = new URL(request.url);
  const kind = classify(request, url);
  const cache = kind ? (globalThis as { caches?: { default?: Cache } }).caches?.default : undefined;
  if (!kind || !cache) return render();

  let key: Request;
  try {
    const version = await contentVersion(env);
    if (version === null) return render();
    key = await cacheKey(request, url, kind, build, version);
    const hit = await cache.match(key);
    if (hit) {
      const freshUntil = Number(hit.headers.get(FRESH_UNTIL) ?? 0);
      if (!freshUntil || Date.now() < freshUntil || !STALE[kind]) return fromStorage(hit);
      // Past its hour: served now, and rendered again once in the background for the next visit.
      if (!refreshing.has(key.url)) {
        refreshing.add(key.url);
        const again = key;
        ctx.waitUntil(
          render()
            .then((res) => (storable(res, kind) ? store(cache, again, res, kind, request, url) : res.body?.cancel()))
            .catch((e) => console.error("[edge-cache] refresh failed:", (e as Error).message))
            .finally(() => refreshing.delete(again.url))
        );
      }
      return fromStorage(hit, "STALE");
    }
  } catch (e) {
    console.error("[edge-cache] lookup failed; rendering instead:", (e as Error).message);
    return render();
  }

  const res = await render();
  if (!storable(res, kind)) return marked(res, "SKIP");
  ctx.waitUntil(store(cache, key, res.clone(), kind, request, url));
  return marked(res, "MISS");
}

/** Stores a rendered answer under `key`. Never throws. */
async function store(cache: Cache, key: Request, copy: Response, kind: Kind, request: Request, url: URL): Promise<void> {
  try {
    const body = await copy.arrayBuffer();
    if (/^text\/html/.test(copy.headers.get("content-type") ?? "")) {
      // Defence in depth: the page must be in the language of its key.
      const locale = localeOf(request, url);
      const head = new TextDecoder().decode(body.slice(0, 4096));
      if (!new RegExp(`<html[^>]*\\slang="${locale}"`).test(head)) {
        console.error(`[edge-cache] not stored: ${url.pathname} did not render in "${locale}"`);
        return;
      }
    }
    await cache.put(key, forStorage(copy, body, kind));
  } catch (e) {
    console.error("[edge-cache] store failed:", (e as Error).message);
  }
}
