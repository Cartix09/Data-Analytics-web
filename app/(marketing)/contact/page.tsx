import Link from "next/link";
import { ArrowRight, CalendarClock, Linkedin, Mail } from "lucide-react";
import { getLocale } from "@/lib/i18n";
import { getContent, getPageDict, getSiteConfig } from "@/lib/content";
import { bookingHref } from "@/lib/booking";
import { pageMetadata } from "@/lib/seo";
import { PageHero } from "@/components/sections/PageHero";
import { Section } from "@/components/ui/Section";
import { Button } from "@/components/ui/Button";
import { ContactForm } from "@/components/forms/ContactForm";
import { ProjectEnquiryForm } from "@/components/forms/ProjectEnquiryForm";
import { DirectContactPanel } from "@/components/forms/FormStatus";
import { Reveal } from "@/components/motion/Reveal";

export const generateMetadata = () => pageMetadata("contact", "/contact");

/**
 * Project enquiries by default (companies are the main audience). Course and
 * other questions use the shorter general form: ?intent=course or ?intent=other.
 */
export default async function ContactPage({ searchParams }: { searchParams: Promise<{ intent?: string; area?: string }> }) {
  const locale = await getLocale();
  const [{ intent, area }, dict, content, site] = await Promise.all([searchParams, getPageDict(locale), getContent(locale), getSiteConfig()]);
  const t = dict.contactPage;
  const book = bookingHref(site);
  const hasBooking = book.startsWith("http");
  const general = intent === "course" || intent === "other";
  const areas = content.services.map((s) => ({ slug: s.slug, title: s.title }));
  const initialArea = area ?? (intent === "corporate" ? "corporate-training" : undefined);

  return (
    <>
      <PageHero kicker={t.hero.eyebrow} title={t.hero.title} subtitle={t.hero.subtitle} />
      <Section tone="paper" spacing="tight" className="pt-12 sm:pt-16">
        <div className="grid gap-6 lg:grid-cols-12">
          <Reveal className="rounded-xl border border-line bg-white p-6 shadow-card sm:p-9 lg:col-span-8">
            {site.formsLive ? (
              <>
                <h2 className="text-title-lg">{general ? t.formTitle : t.enquiryTitle}</h2>
                <p className="mt-1.5 text-[14.5px] text-fg-muted">{general ? t.formNote : t.enquiryNote}</p>
                <div className="mt-8">
                  {general ? (
                    <ContactForm t={dict.forms} common={dict.common} locale={locale} contact={site.contact} initialIntent={intent} />
                  ) : (
                    <ProjectEnquiryForm t={dict.forms} common={dict.common} locale={locale} contact={site.contact} areas={areas} initialArea={initialArea} idPrefix="contact-enq" />
                  )}
                </div>
              </>
            ) : (
              <DirectContactPanel contact={site.contact} t={dict.forms.direct} book={book} />
            )}
            <p className={site.formsLive ? "mt-8 border-t border-line pt-5 text-[14px] text-fg-muted" : "hidden"}>
              {general ? t.toEnquiry : t.toGeneral}{" "}
              <Link
                href={general ? "/contact" : "/contact?intent=course"}
                className="group inline-flex items-center gap-1 font-medium text-accent-ink underline-offset-4 hover:underline"
              >
                {general ? t.toEnquiryCta : t.toGeneralCta}
                <ArrowRight className="nudge-x h-3.5 w-3.5" aria-hidden />
              </Link>
            </p>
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
            {site.formsLive ? (
              site.contact.email ? (
                <a href={`mailto:${site.contact.email}`} className="lift group rounded-xl border border-line bg-white p-7">
                  <Mail className="h-6 w-6 text-accent-ink" aria-hidden />
                  <p className="mt-5 text-[13.5px] text-fg-muted">{t.emailTitle}</p>
                  <p className="mt-1 break-all text-[16px] font-medium">{site.contact.email}</p>
                </a>
              ) : (
                <a href={site.contact.linkedin} target="_blank" rel="noopener noreferrer" className="lift group rounded-xl border border-line bg-white p-7">
                  <Linkedin className="h-6 w-6 text-accent-ink" aria-hidden />
                  <p className="mt-5 text-[13.5px] text-fg-muted">{dict.forms.direct.linkedinLabel}</p>
                  <p className="mt-1 text-[16px] font-medium">{dict.forms.direct.linkedin}</p>
                </a>
              )
            ) : null}
          </Reveal>
        </div>
      </Section>
    </>
  );
}
