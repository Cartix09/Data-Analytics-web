/**
 * Cookie names shared by the app and the Worker's edge cache (worker/edge-cache.ts).
 * No imports: the Worker entry bundles this file directly.
 */

/** Signed-in session: `__Host-` prefixed over HTTPS, plain on a local http preview. */
export const SESSION_COOKIE_SECURE = "__Host-anl_session";
export const SESSION_COOKIE_PLAIN = "anl_session";
export const SESSION_COOKIES = [SESSION_COOKIE_SECURE, SESSION_COOKIE_PLAIN] as const;

/** Staff preview of unpublished website changes. */
export const PREVIEW_COOKIE = "anl_preview";
