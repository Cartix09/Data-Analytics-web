import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import "./globals.css";
import { JsonLd, organizationLd, websiteLd } from "@/lib/jsonld";
import { site } from "@/content/site";
import { getDict, getLocale } from "@/lib/i18n";
import { getUiDict } from "@/lib/content";
import { RevealObserver } from "@/components/motion/RevealObserver";
import { preloadFonts } from "@/lib/fonts";
import { OG_IMAGE } from "@/lib/seo";
import { PAGE_LANG_HEADER, isLocale } from "@/lib/locale";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const d = (await getUiDict(locale)).meta;
  return {
    metadataBase: new URL(site.url),
    title: { default: d.siteTitle, template: `%s · ${site.name}` },
    description: d.siteDescription,
    applicationName: site.name,
    authors: [{ name: site.founder.name, url: site.founder.linkedin }],
    creator: site.founder.name,
    publisher: site.name,
    openGraph: {
      title: d.siteTitle,
      description: d.siteDescription,
      siteName: site.name,
      type: "website",
      locale: d.ogLocale,
      url: site.url,
      images: [OG_IMAGE],
    },
    twitter: { card: "summary_large_image", title: d.siteTitle, description: d.siteDescription, images: [OG_IMAGE.url] },
    icons: { icon: "/favicon.svg" },
    formatDetection: { telephone: false, email: false, address: false },
  };
}

export const viewport: Viewport = {
  themeColor: "#0b0c0e",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  colorScheme: "light",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // A page with its language in the address (the bootcamp campaign) wins over the site preference.
  const fixed = (await headers()).get(PAGE_LANG_HEADER);
  const locale = isLocale(fixed) ? fixed : await getLocale();
  preloadFonts(locale);
  return (
    <html lang={getDict(locale).meta.htmlLang} data-scroll-behavior="smooth">
      <body className="font-sans antialiased">
        <JsonLd data={[organizationLd(), websiteLd()]} />
        {children}
        <RevealObserver />
      </body>
    </html>
  );
}
