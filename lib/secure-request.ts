import "server-only";
import { headers } from "next/headers";

/**
 * Whether the current request arrived over HTTPS. Cookies are marked Secure
 * (and session cookies get the __Host- prefix) only then, so a plain-http
 * preview (a local Worker preview, or `pnpm dev` opened from a phone on the
 * LAN) can still keep the language and session cookies. On Cloudflare every
 * production request is HTTPS (cf-visitor says so) and HSTS is sent.
 */
export async function isSecureRequest(): Promise<boolean> {
  const h = await headers();
  const visitor = h.get("cf-visitor");
  if (visitor) return visitor.includes('"https"');
  const proto = h.get("x-forwarded-proto");
  if (proto) return proto.split(",")[0].trim() === "https";
  return !isLocalHost(h.get("host") ?? "");
}

/** A Host header naming this computer or the local network (localhost, 127.0.0.1, a .local name, a private address). */
export function isLocalHost(hostHeader: string): boolean {
  const host = hostHeader.replace(/:\d+$/, "").toLowerCase();
  return host === "localhost" || host === "127.0.0.1" || host === "[::1]" || host.endsWith(".local") || /^(10|192\.168|172\.(1[6-9]|2\d|3[01]))\./.test(host);
}
