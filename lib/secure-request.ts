import "server-only";
import { headers } from "next/headers";

/**
 * Whether the current request arrived over HTTPS. Cookies are marked Secure
 * only then, so a plain-http preview (e.g. `pnpm start` opened from a phone
 * on the LAN) can still store the language and session cookies. On Vercel
 * every request is HTTPS (and HSTS is sent), so production cookies stay Secure.
 */
export async function isSecureRequest(): Promise<boolean> {
  const proto = (await headers()).get("x-forwarded-proto");
  if (proto) return proto.split(",")[0].trim() === "https";
  return process.env.NODE_ENV === "production";
}
