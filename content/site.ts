import { LINKS } from "./data/shared";

/**
 * Locale-independent site constants. Editable values (email, booking link,
 * social links) are overridden by Sanity "Site settings" via
 * lib/content.ts#getSiteConfig.
 */
/**
 * Canonical address for links, the sitemap and social previews.
 *
 * On Vercel this is the project's production domain: Vercel picks the
 * shortest custom domain once one is connected, otherwise the .vercel.app
 * address. So the canonical URL follows the real domain automatically the
 * day it is connected, and never points at a domain that is not live.
 * NEXT_PUBLIC_SITE_URL only applies off Vercel (local and LAN previews).
 */
function resolveSiteUrl(): string {
  const vercel = (process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL)?.trim();
  if (vercel) return `https://${vercel.replace(/^https?:\/\//, "").replace(/\/$/, "")}`;
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/$/, "");
  return "http://localhost:3000";
}

export const site = {
  name: "ANLYTICS",
  url: resolveSiteUrl(),
  /**
   * Public contact address. Empty until a working mailbox is confirmed: the
   * site then offers LinkedIn instead of an address that bounces. Sanity
   * "Site settings" overrides it.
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
