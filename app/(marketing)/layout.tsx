import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { getLocale } from "@/lib/i18n";
import { getContent, getPageDict, getSiteConfig } from "@/lib/content";
import { waHref } from "@/lib/whatsapp";
import { WhatsAppFloat } from "@/components/contact/WhatsAppFloat";
import { bookingHref } from "@/lib/booking";
import { isPreview } from "@/lib/cms/store";

export default async function MarketingLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const [dict, site, preview, content] = await Promise.all([getPageDict(locale), getSiteConfig(), isPreview(), getContent(locale)]);
  const book = bookingHref(site);
  const wa = site.whatsapp;
  const waMenu = wa ? { href: waHref(wa, "general", locale), label: dict.whatsapp.contact, number: wa.number } : null;
  const courseTitles = Object.fromEntries(content.courses.map((c) => [c.slug, c.title]));
  return (
    <>
      <a href="#main" className="skip-link">
        {dict.nav.skipToContent}
      </a>
      <Header locale={locale} nav={dict.nav} ctaHref="/contact" whatsapp={waMenu} />
      <main id="main" tabIndex={-1} className="outline-none">
        {children}
      </main>
      <Footer dict={dict} locale={locale} site={site} bookingHref={book} />
      {wa?.floating ? <WhatsAppFloat config={wa} locale={locale} courses={courseTitles} label={dict.whatsapp.float} /> : null}
      {preview ? (
        <div className="fixed bottom-4 left-4 z-[60] flex items-center gap-3 rounded-full bg-ink px-4 py-2 text-[13px] text-fg-inverse shadow-panel">
          <span className="h-2 w-2 rounded-full bg-accent" aria-hidden />
          {dict.preview.label}
          <a href="/admin/preview/exit" className="font-medium text-accent underline-offset-4 hover:underline">
            {dict.preview.exit}
          </a>
        </div>
      ) : null}
    </>
  );
}
