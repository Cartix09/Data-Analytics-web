import type { Metadata } from "next";
import { site } from "@/content/site";
import { getLocale } from "@/lib/i18n";
import { getUiDict } from "@/lib/content";
import type { Dictionary } from "@/content/i18n/en";

type PageKey = keyof Dictionary["meta"]["pages"];

/**
 * The social card rendered by app/opengraph-image.tsx. Listed explicitly
 * because a page that sets its own openGraph replaces the parent's, and
 * Next.js then drops the inherited file-based image.
 */
export const OG_IMAGE = { url: "/opengraph-image", width: 1200, height: 630, alt: "ANLYTICS, analytics consulting for business", type: "image/png" };

/** Localized title/description, canonical URL and Open Graph for a page. */
export async function pageMetadata(
  page: PageKey | { title: string; description: string },
  path: string,
  opts: { noindex?: boolean } = {}
): Promise<Metadata> {
  const locale = await getLocale();
  const d = await getUiDict(locale);
  const m = typeof page === "string" ? d.meta.pages[page] : page;
  const url = `${site.url}${path === "/" ? "" : path}`;
  const isHome = path === "/";
  return {
    title: isHome ? { absolute: m.title } : m.title,
    description: m.description,
    alternates: { canonical: url },
    robots: opts.noindex ? { index: false, follow: false } : undefined,
    openGraph: {
      title: isHome ? m.title : `${m.title} · ${site.name}`,
      description: m.description,
      url,
      siteName: site.name,
      locale: d.meta.ogLocale,
      type: "website",
      images: [OG_IMAGE],
    },
    twitter: { card: "summary_large_image", title: m.title, description: m.description, images: [OG_IMAGE.url] },
  };
}
