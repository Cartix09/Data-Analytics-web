import "server-only";
import { authSecret } from "@/lib/auth/tokens";
import { privateSanityConfigured } from "@/lib/sanity/client";
import { senderVerified } from "@/lib/email";
import { kvConfigured } from "@/lib/kv";

/**
 * live  everything a safe launch needs is configured:
 *         AUTH_SECRET (32+ characters)      signs links and sessions
 *         SANITY_API_READ_TOKEN             reads the private enrollment documents
 *         RESEND_API_KEY + RESEND_FROM on a verified domain
 *                                           sign-in links reach any student's inbox
 *         UPSTASH_REDIS_REST_URL/_TOKEN     links are single use across all server
 *                                           instances, rate limits are global
 * demo  development only (LEARN_DEMO=1 and NODE_ENV !== production): demo
 *       catalog and enrollments, sign-in link printed to the server console.
 * off   anything else: the portal says it is not open yet. It never falls
 *       back to demo data in production.
 */
export type PortalMode = "live" | "demo" | "off";

export function portalMode(): PortalMode {
  if (process.env.NODE_ENV !== "production" && process.env.LEARN_DEMO === "1") return "demo";
  if (process.env.AUTH_SECRET && authSecret() && privateSanityConfigured && senderVerified() && kvConfigured) return "live";
  return "off";
}
