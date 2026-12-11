import type { SiteConfig } from "@/lib/content";

/** External booking link when configured, otherwise the contact form preset to consulting. */
export function bookingHref(site: Pick<SiteConfig, "bookingUrl">): string {
  return site.bookingUrl && /^https?:\/\//.test(site.bookingUrl) ? site.bookingUrl : "/contact?intent=consulting";
}
