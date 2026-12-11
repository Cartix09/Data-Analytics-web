import { CalendarClock, Mail } from "lucide-react";
import { getLocale } from "@/lib/i18n";
import { getPageDict, getSiteConfig } from "@/lib/content";
import { bookingHref } from "@/lib/booking";
import { pageMetadata } from "@/lib/seo";
import { PageHero } from "@/components/sections/PageHero";
import { Section } from "@/components/ui/Section";
import { Button } from "@/components/ui/Button";
import { ContactForm } from "@/components/forms/ContactForm";
import { Reveal } from "@/components/motion/Reveal";

export const generateMetadata = () => pageMetadata("contact", "/contact");

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ intent?: string }> }) {
  const locale = await getLocale();
  const [{ intent }, dict, site] = await Promise.all([searchParams, getPageDict(locale), getSiteConfig()]);
  const t = dict.contactPage;
  const book = bookingHref(site);
  const hasBooking = book.startsWith("http");

  return (
    <>
      <PageHero kicker={t.hero.eyebrow} title={t.hero.title} subtitle={t.hero.subtitle} />
      <Section tone="paper" spacing="tight" className="pt-12 sm:pt-16">
        <div className="grid gap-6 lg:grid-cols-12">
          <Reveal className="rounded-xl border border-line bg-white p-6 shadow-card sm:p-9 lg:col-span-8">
            <h2 className="text-title-lg">{t.formTitle}</h2>
            <p className="mt-1.5 text-[14.5px] text-fg-muted">{t.formNote}</p>
            <div className="mt-8">
              <ContactForm t={dict.forms} common={dict.common} locale={locale} email={site.email} initialIntent={intent} />
            </div>
          </Reveal>
          <Reveal delay={80} className="flex flex-col gap-4 lg:col-span-4">
            <div className="surface-dark relative overflow-hidden rounded-xl p-7">
              <div aria-hidden className="chart-paper pointer-events-none absolute inset-0" />
              <div className="relative">
                <CalendarClock className="h-6 w-6 text-accent" aria-hidden />
                <p className="mt-5 text-title">{t.callTitle}</p>
                <p className="mt-2 text-[14.5px] leading-relaxed text-fg-inverse-muted">{hasBooking ? t.callBody : t.callUnavailable}</p>
                {hasBooking ? (
                  <Button href={book} variant="accent" className="mt-6" arrow="external">
                    {t.callCta}
                  </Button>
                ) : null}
              </div>
            </div>
            <a href={`mailto:${site.email}`} className="lift group rounded-xl border border-line bg-white p-7">
              <Mail className="h-6 w-6 text-accent-ink" aria-hidden />
              <p className="mt-5 text-[13.5px] text-fg-muted">{t.emailTitle}</p>
              <p className="mt-1 break-all text-[16px] font-medium">{site.email}</p>
            </a>
          </Reveal>
        </div>
      </Section>
    </>
  );
}
