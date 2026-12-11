import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { getLocale } from "@/lib/i18n";
import { getPageDict, getSiteConfig } from "@/lib/content";
import { bookingHref } from "@/lib/booking";

export default async function MarketingLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const [dict, site] = await Promise.all([getPageDict(locale), getSiteConfig()]);
  const book = bookingHref(site);
  return (
    <>
      <a href="#main" className="skip-link">
        {dict.nav.skipToContent}
      </a>
      <Header locale={locale} nav={dict.nav} bookingHref={book} />
      <main id="main" tabIndex={-1} className="outline-none">
        {children}
      </main>
      <Footer dict={dict} locale={locale} site={site} bookingHref={book} />
    </>
  );
}
