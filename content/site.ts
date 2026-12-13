import { LINKS } from "./data/shared";

/**
 * Locale-independent site constants. Contact email, booking link and social
 * links are edited in the admin panel (Website > Contact and links) and
 * applied by lib/content.ts#getSiteConfig; these are the defaults.
 */
/** The production address. Canonical URLs, the sitemap and emailed links use it. */
export const PRODUCTION_URL = "https://anlytics.pl";

/**
 * SITE_URL (wrangler.jsonc vars, or .dev.vars locally) wins; NEXT_PUBLIC_SITE_URL
 * is kept for builds outside Cloudflare. A production build without either
 * uses anlytics.pl, never localhost. Read on every call, so the Worker's
 * runtime variables apply.
 */
export function resolveSiteUrl(): string {
  // The old Vercel deployment is a fallback copy: its canonical URLs point at the real domain.
  if (process.env.VERCEL) return PRODUCTION_URL;
  const configured = (process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL)?.trim();
  if (configured) return configured.replace(/\/$/, "");
  return process.env.NODE_ENV === "production" ? PRODUCTION_URL : "http://localhost:3000";
}

export const site = {
  name: "ANLYTICS",
  get url() {
    return resolveSiteUrl();
  },
  /**
   * Public contact address. Empty until a working mailbox is confirmed: the
   * site then offers LinkedIn instead of an address that bounces.
   */
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || "",
  bookingUrl: process.env.NEXT_PUBLIC_BOOKING_URL?.trim() ?? "",
  founder: {
    name: "Alish Niftaliyev",
    role: "Expert Data Analyst, Procter & Gamble · PL-300 Instructor & Mentor",
    linkedin: LINKS.founderLinkedin,
  },
  social: {
    linkedin: LINKS.linkedin,
    youtube: LINKS.youtube,
    instagram: LINKS.instagram,
  },
} as const;

export type Site = typeof site;
