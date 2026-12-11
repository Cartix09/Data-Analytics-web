import "server-only";
import { authSecret } from "@/lib/auth/tokens";
import { privateSanityConfigured } from "@/lib/sanity/client";
import { emailConfigured } from "@/lib/email";

/**
 * live  AUTH_SECRET + SANITY_API_READ_TOKEN + RESEND_API_KEY are set: real
 *       enrollments from the private Sanity documents, links sent by email.
 * demo  development only (LEARN_DEMO=1 and NODE_ENV !== production): demo
 *       catalog and enrollments, sign-in link printed to the server console.
 * off   anything else: the portal says it is not open yet. It never falls
 *       back to demo data in production.
 */
export type PortalMode = "live" | "demo" | "off";

export function portalMode(): PortalMode {
  if (process.env.NODE_ENV !== "production" && process.env.LEARN_DEMO === "1") return "demo";
  if (process.env.AUTH_SECRET && authSecret() && privateSanityConfigured && emailConfigured()) return "live";
  return "off";
}
