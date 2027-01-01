import type { Metadata } from "next";
import type { BootcampData } from "./get";
import { localePath } from "./offer";

/** The campaign's link preview (public/og/bootcamp.png, drawn in scripts/og/bootcamp.tsx). */
const BOOTCAMP_IMAGE = { url: "/og/bootcamp.png", width: 1200, height: 630, alt: "ANLYTICS Data Analitika Bootcamp: Excel, Statistika, SQL, Power BI, Python", type: "image/png" };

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
    openGraph: { title, description, url: path, siteName: "ANLYTICS", locale: ogLocale, type: "website", images: [BOOTCAMP_IMAGE] },
    twitter: { card: "summary_large_image", title, description, images: [BOOTCAMP_IMAGE.url] },
  };
}
