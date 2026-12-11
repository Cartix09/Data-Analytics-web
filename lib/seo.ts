import type { Metadata } from "next";
import { site } from "@/content/site";
import { getDict, getLocale } from "@/lib/i18n";
import type { Dictionary } from "@/content/i18n/en";

type PageKey = keyof Dictionary["meta"]["pages"];

/** Localized title/description, canonical URL and Open Graph for a page. */
export async function pageMetadata(
  page: PageKey | { title: string; description: string },
  path: string,
  opts: { noindex?: boolean } = {}
): Promise<Metadata> {
  const locale = await getLocale();
  const d = getDict(locale);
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
      // The image comes from app/opengraph-image.tsx (a PNG every network can show).
    },
    twitter: { card: "summary_large_image", title: m.title, description: m.description },
  };
}
