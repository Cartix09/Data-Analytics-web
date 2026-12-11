import { LINKS } from "./data/shared";

/**
 * Locale-independent site constants. Editable values (email, booking link,
 * social links) are overridden by Sanity "Site settings" via
 * lib/content.ts#getSiteConfig.
 */
function resolveSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}

export const site = {
  name: "ANLYTICS",
  url: resolveSiteUrl(),
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || "hello@anlytics.com",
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
