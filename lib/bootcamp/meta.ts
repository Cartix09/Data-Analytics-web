import type { Metadata } from "next";
import type { BootcampData } from "./get";
import { localePath } from "./offer";

/** Page metadata. Only a live campaign is indexed; drafts and closed campaigns are not. */
export function bootcampMetadata(d: BootcampData): Metadata {
  const { title, description, ogLocale } = d.copy.meta;
  const path = localePath(d.locale);
  const index = d.settings.status === "live";
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: path, languages: { az: "/bootcamp", en: "/bootcamp/en", "x-default": "/bootcamp" } },
    robots: index ? { index: true, follow: true } : { index: false, follow: false },
    openGraph: { title, description, url: path, siteName: "ANLYTICS", locale: ogLocale, type: "website" },
    twitter: { card: "summary_large_image", title, description },
  };
}
