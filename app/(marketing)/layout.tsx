import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { getLocale } from "@/lib/i18n";
import { getPageDict, getSiteConfig } from "@/lib/content";
import { bookingHref } from "@/lib/booking";
import { isPreview } from "@/lib/sanity/client";
import { VisualEditing } from "next-sanity";

export default async function MarketingLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const [dict, site, preview] = await Promise.all([getPageDict(locale), getSiteConfig(), isPreview()]);
  const book = bookingHref(site);
  return (
    <>
      <a href="#main" className="skip-link">
        {dict.nav.skipToContent}
      </a>
      <Header locale={locale} nav={dict.nav} ctaHref="/contact" />
      <main id="main" tabIndex={-1} className="outline-none">
        {children}
      </main>
      <Footer dict={dict} locale={locale} site={site} bookingHref={book} />
      {preview ? (
        <>
          {/* Click-to-edit overlays for editors in the Sanity Presentation tool. */}
          <VisualEditing />
          <div className="fixed bottom-4 left-4 z-[60] flex items-center gap-3 rounded-full bg-ink px-4 py-2 text-[13px] text-fg-inverse shadow-panel">
            <span className="h-2 w-2 rounded-full bg-accent" aria-hidden />
            {dict.preview.label}
            <a href="/api/draft-mode/disable" className="font-medium text-accent underline-offset-4 hover:underline">
              {dict.preview.exit}
            </a>
          </div>
        </>
      ) : null}
    </>
  );
}
