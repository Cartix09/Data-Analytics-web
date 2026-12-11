import { Check, CalendarClock, Mail } from "lucide-react";
import { getLocale } from "@/lib/i18n";
import { getContent, getPageDict, getSiteConfig } from "@/lib/content";
import { bookingHref } from "@/lib/booking";
import { pageMetadata } from "@/lib/seo";
import { PageHero } from "@/components/sections/PageHero";
import { Section } from "@/components/ui/Section";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Button } from "@/components/ui/Button";
import { Kicker } from "@/components/ui/Kicker";
import { Dashboard } from "@/components/dashboard/Dashboard";
import { BeforeAfter } from "@/components/sections/BeforeAfter";
import { Method } from "@/components/sections/Method";
import { FaqSection } from "@/components/sections/FaqSection";
import { FinalCta } from "@/components/sections/FinalCta";
import { ServiceIcon } from "@/components/consulting/ServiceIcon";
import { Reveal } from "@/components/motion/Reveal";

export const generateMetadata = () => pageMetadata("consulting", "/consulting");

export default async function ConsultingPage() {
  const locale = await getLocale();
  const [dict, content, site] = await Promise.all([getPageDict(locale), getContent(locale), getSiteConfig()]);
  const t = dict.consultingPage;
  const book = bookingHref(site);
  const external = book.startsWith("http");

  return (
    <>
      <PageHero
        kicker={t.hero.eyebrow}
        title={t.hero.title}
        subtitle={t.hero.subtitle}
        actions={
          <>
            <Button href={book} variant="accent" size="lg" arrow>
              {t.hero.primaryCta}
            </Button>
            <Button href="#method" variant="outline-dark" size="lg">
              {t.hero.secondaryCta}
            </Button>
          </>
        }
      />

      <Section tone="paper" aria-labelledby="services-title">
        <SectionHeader kicker={t.services.eyebrow} title={t.services.title} id="services-title" className="mb-12" />
        <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">
          {content.services.map((s, i) => (
            <Reveal key={s.slug} id={s.slug} delay={40} className="grid scroll-mt-[calc(var(--header-h)+1.5rem)] gap-8 p-7 sm:p-9 lg:grid-cols-12 lg:gap-10">
              <div className="lg:col-span-5">
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-accent-wash text-accent-ink">
                    <ServiceIcon kind={s.icon} className="h-5 w-5" />
                  </span>
                  <span className="tabular font-mono text-[12.5px] text-fg-subtle">{String(i + 1).padStart(2, "0")}</span>
                </div>
                <h3 className="mt-5 text-title-lg">{s.title}</h3>
                <p className="mt-3 text-[16px] leading-relaxed text-fg-muted">{s.summary}</p>
              </div>
              <div className="grid gap-8 sm:grid-cols-2 lg:col-span-7">
                <div>
                  <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-fg-subtle">{t.services.outcomes}</p>
                  <ul className="mt-4 space-y-3">
                    {s.outcomes.map((o) => (
                      <li key={o} className="flex items-start gap-2.5 text-[15px] leading-snug">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent-ink" aria-hidden />
                        {o}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-fg-subtle">{t.services.deliverables}</p>
                  <ul className="mt-4 space-y-3">
                    {s.deliverables.map((d) => (
                      <li key={d} className="flex items-start gap-2.5 text-[15px] leading-snug text-fg-muted">
                        <span aria-hidden className="mt-[8px] h-1 w-1 shrink-0 rounded-full bg-fg-subtle" />
                        {d}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </Section>

      <Section tone="ink" aria-labelledby="scenarios-title">
        <SectionHeader
          tone="dark"
          align="split"
          kicker={t.scenarios.eyebrow}
          title={t.scenarios.title}
          body={t.scenarios.body}
          id="scenarios-title"
          className="mb-12"
        />
        <Reveal>
          <Dashboard t={dict.dashboard} common={dict.common} locale={locale} variant="full" />
        </Reveal>
        <Reveal className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button href={book} variant="accent" arrow>
            {t.scenarios.cta}
          </Button>
          <Button href="/contact?intent=consulting" variant="outline-dark">
            {t.scenarios.secondary}
          </Button>
        </Reveal>
      </Section>

      <Section tone="paper" aria-labelledby="automation-title">
        <SectionHeader align="split" kicker={t.beforeAfter.eyebrow} title={t.beforeAfter.title} body={t.beforeAfter.body} id="automation-title" className="mb-12" />
        <BeforeAfter t={dict.beforeAfter} />
      </Section>

      <Section id="method" tone="white" aria-labelledby="method-title">
        <SectionHeader align="split" kicker={dict.home.method.eyebrow} title={dict.home.method.title} body={dict.home.method.body} id="method-title" className="mb-14" />
        <Method steps={content.method} tone="light" />
      </Section>

      <Section tone="paper-2" aria-labelledby="engagement-title">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-7">
            <SectionHeader kicker={t.engagement.eyebrow} title={t.engagement.title} id="engagement-title" className="mb-10" />
            <ol className="space-y-3">
              {content.engagementModels.map((m, i) => (
                <Reveal as="li" key={m.title} delay={i * 60} className="grid grid-cols-[2.5rem_1fr] gap-4 rounded-lg border border-line bg-white p-6">
                  <span className="tabular font-mono text-[13px] text-accent-ink">{String(i + 1).padStart(2, "0")}</span>
                  <div>
                    <p className="text-title">{m.title}</p>
                    <p className="mt-2 text-[15px] leading-relaxed text-fg-muted">{m.body}</p>
                  </div>
                </Reveal>
              ))}
            </ol>
          </div>
          <div className="lg:col-span-5">
            <SectionHeader kicker={t.stacks.eyebrow} title={t.stacks.title} className="mb-10" />
            <Reveal as="ul" className="flex flex-wrap gap-2">
              {content.stacks.map((s) => (
                <li key={s} className="rounded-md border border-line-strong bg-white px-3.5 py-2 text-[14.5px] font-medium">
                  {s}
                </li>
              ))}
            </Reveal>
          </div>
        </div>
      </Section>

      <FaqSection kicker={t.faq.eyebrow} title={t.faq.title} items={content.faq.consulting} tone="white" />

      <Section id="book" tone="paper" aria-labelledby="book-title">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
          <Reveal className="lg:col-span-6">
            <Kicker>{t.book.eyebrow}</Kicker>
            <h2 id="book-title" className="mt-4 text-display-sm">
              {t.book.title}
            </h2>
            <p className="mt-5 text-[16.5px] leading-relaxed text-fg-muted">{t.book.body}</p>
            <ul className="mt-8 space-y-3">
              {t.book.points.map((p) => (
                <li key={p} className="flex items-start gap-3 text-[15.5px]">
                  <Check className="mt-1 h-4 w-4 shrink-0 text-accent-ink" aria-hidden />
                  {p}
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={80} className="flex flex-col gap-4 lg:col-span-6">
            <div className="surface-dark relative overflow-hidden rounded-xl p-7 sm:p-9">
              <div aria-hidden className="chart-paper pointer-events-none absolute inset-0" />
              <div className="relative">
                <CalendarClock className="h-6 w-6 text-accent" aria-hidden />
                <p className="mt-5 text-title-lg">{dict.contactPage.callTitle}</p>
                <p className="mt-2 text-[15px] leading-relaxed text-fg-inverse-muted">
                  {external ? dict.contactPage.callBody : dict.contactPage.callUnavailable}
                </p>
                <Button href={book} variant="accent" className="mt-7" arrow={external ? "external" : true}>
                  {external ? dict.contactPage.callCta : dict.nav.contact}
                </Button>
              </div>
            </div>
            <a href={`mailto:${site.email}`} className="lift group flex items-center gap-4 rounded-xl border border-line bg-white p-6">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-accent-wash text-accent-ink">
                <Mail className="h-5 w-5" aria-hidden />
              </span>
              <span>
                <span className="block text-[13px] text-fg-muted">{dict.contactPage.emailTitle}</span>
                <span className="block text-[16px] font-medium">{site.email}</span>
              </span>
            </a>
          </Reveal>
        </div>
      </Section>

      <FinalCta
        primary={{ title: t.finalCta.primaryTitle, cta: t.finalCta.primaryCta, href: book }}
        secondary={{ title: t.finalCta.secondaryTitle, cta: t.finalCta.secondaryCta, href: "/courses/corporate-analytics-training" }}
      />
    </>
  );
}
