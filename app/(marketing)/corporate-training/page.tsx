import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { getLocale } from "@/lib/i18n";
import { getContent, getPageDict, getSiteConfig } from "@/lib/content";
import { bookingHref } from "@/lib/booking";
import { pageMetadata } from "@/lib/seo";
import type { ServiceIcon } from "@/content/types";
import { PageHero } from "@/components/sections/PageHero";
import { Section } from "@/components/ui/Section";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Button } from "@/components/ui/Button";
import { Problems } from "@/components/sections/Problems";
import { Dashboard } from "@/components/dashboard/Dashboard";
import { ServiceVisual } from "@/components/consulting/ServiceVisual";
import { Method } from "@/components/sections/Method";
import { CaseStudies } from "@/components/sections/CaseStudies";
import { FaqSection } from "@/components/sections/FaqSection";
import { EnquirySection } from "@/components/sections/EnquirySection";
import { Reveal } from "@/components/motion/Reveal";

export const generateMetadata = () => pageMetadata("training", "/corporate-training");

/** Pictures for the four topic cards, in order. */
const TOPIC_VISUALS: ServiceIcon[] = ["chart", "gear", "search", "team"];

/**
 * Corporate training: a B2B offer for one company at a time. Individual
 * courses and the learning portal stay under /courses and are unaffected.
 */
export default async function CorporateTrainingPage() {
  const locale = await getLocale();
  const [dict, content, site] = await Promise.all([getPageDict(locale), getContent(locale), getSiteConfig()]);
  const t = dict.trainingPage;
  const tr = content.training;
  const areas = content.services.map((s) => ({ slug: s.slug, title: s.title }));
  const trainingArea = content.services.find((s) => s.slug === "corporate-training")?.slug;
  const cases = content.caseStudies.filter((c) => c.kind === "training");
  const trainingLabel = content.functions.find((f) => f.key === "training")?.label ?? t.hero.eyebrow;

  return (
    <>
      <PageHero
        kicker={t.hero.eyebrow}
        title={t.hero.title}
        subtitle={t.hero.subtitle}
        actions={
          <>
            <Button href="#enquiry" variant="accent" size="lg" arrow>
              {t.hero.primaryCta}
            </Button>
            <Button href="#topics" variant="outline-dark" size="lg">
              {t.hero.secondaryCta}
            </Button>
          </>
        }
      >
        <div className="enter-panel mt-14 max-w-[60rem] lg:mt-16" style={{ ["--d" as string]: "260ms" }}>
          <Dashboard t={dict.dashboard} common={dict.common} locale={locale} variant="hero" scenario="training" scenarios={false} title={trainingLabel} />
        </div>
      </PageHero>

      <Section tone="paper" aria-labelledby="benefits-title">
        <SectionHeader kicker={t.benefits.eyebrow} title={t.benefits.title} id="benefits-title" className="mb-12" />
        <Problems items={tr.benefits} />
      </Section>

      <Section id="topics" tone="white" aria-labelledby="topics-title">
        <SectionHeader kicker={t.topics.eyebrow} title={t.topics.title} id="topics-title" className="mb-12" />
        <ul className="grid gap-4 md:grid-cols-2">
          {tr.topics.map((topic, i) => (
            <Reveal as="li" key={topic.title} delay={(i % 2) * 60} className="grid gap-6 rounded-xl border border-line bg-paper/40 p-6 sm:grid-cols-[minmax(0,1fr)_15.5rem] sm:p-7 md:grid-cols-1 xl:grid-cols-[minmax(0,1fr)_15.5rem]">
              <div>
                <span className="tabular font-mono text-[12.5px] text-accent-ink">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-2 text-title">{topic.title}</h3>
                <p className="mt-2.5 text-[15px] leading-relaxed text-fg-muted">{topic.body}</p>
              </div>
              <ServiceVisual kind={TOPIC_VISUALS[i % TOPIC_VISUALS.length]} t={dict.serviceVisual} className="self-center bg-white" />
            </Reveal>
          ))}
        </ul>
      </Section>

      <Section tone="ink" aria-labelledby="formats-title">
        <SectionHeader tone="dark" kicker={t.formats.eyebrow} title={t.formats.title} id="formats-title" className="mb-12" />
        <ul className="grid gap-px overflow-hidden rounded-xl border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
          {tr.formats.map((f, i) => (
            <Reveal as="li" key={f.title} delay={i * 50} className="bg-ink-2 p-6 sm:p-7">
              <span className="tabular font-mono text-[12.5px] text-accent">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="mt-3 text-title">{f.title}</h3>
              <p className="mt-2.5 text-[15px] leading-relaxed text-fg-inverse-muted">{f.body}</p>
            </Reveal>
          ))}
        </ul>
      </Section>

      <Section tone="paper" aria-labelledby="steps-title">
        <SectionHeader kicker={t.steps.eyebrow} title={t.steps.title} id="steps-title" className="mb-14" />
        <Method steps={tr.steps} tone="light" />
      </Section>

      {cases.length ? (
        <Section tone="white" aria-labelledby="examples-title">
          <SectionHeader kicker={t.examples.eyebrow} title={t.examples.title} id="examples-title" className="mb-10" />
          <CaseStudies items={cases} labels={dict.consultingPage.caseStudies} />
        </Section>
      ) : null}

      <FaqSection kicker={t.faq.eyebrow} title={t.faq.title} items={content.faq.training} tone="white" />

      <EnquirySection dict={dict} locale={locale} copy={t.enquiry} areas={areas} initialArea={trainingArea} email={site.email} book={bookingHref(site)} />

      <section className="border-t border-line bg-paper-2">
        <div className="mx-auto flex max-w-content flex-col gap-4 px-5 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-10">
          <div>
            <p className="text-title">{t.individuals.title}</p>
            <p className="mt-1.5 text-[15px] text-fg-muted">{t.individuals.body}</p>
          </div>
          <Link href="/courses" className="group inline-flex shrink-0 items-center gap-1.5 text-[15px] font-medium text-accent-ink underline-offset-4 hover:underline">
            {t.individuals.cta}
            <ArrowRight className="nudge-x h-4 w-4" aria-hidden />
          </Link>
        </div>
      </section>
    </>
  );
}
