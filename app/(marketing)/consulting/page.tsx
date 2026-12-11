import Link from "next/link";
import { ArrowRight, Check, CircleAlert } from "lucide-react";
import { getLocale } from "@/lib/i18n";
import { getContent, getPageDict, getSiteConfig } from "@/lib/content";
import { bookingHref } from "@/lib/booking";
import { pageMetadata } from "@/lib/seo";
import { PageHero } from "@/components/sections/PageHero";
import { Section } from "@/components/ui/Section";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Button } from "@/components/ui/Button";
import { Problems } from "@/components/sections/Problems";
import { ServiceVisual } from "@/components/consulting/ServiceVisual";
import { FunctionExplorer } from "@/components/consulting/FunctionExplorer";
import { EngagementModels } from "@/components/consulting/EngagementModels";
import { BeforeAfter } from "@/components/sections/BeforeAfter";
import { Method } from "@/components/sections/Method";
import { FounderBlock } from "@/components/sections/FounderBlock";
import { CaseStudies } from "@/components/sections/CaseStudies";
import { Testimonials } from "@/components/sections/Testimonials";
import { FaqSection } from "@/components/sections/FaqSection";
import { EnquirySection } from "@/components/sections/EnquirySection";
import { Reveal } from "@/components/motion/Reveal";

export const generateMetadata = () => pageMetadata("consulting", "/consulting");

/** Earlier anchor names, kept so old links still land on the right service. */
const ANCHOR_ALIASES: Record<string, string> = { "bi-dashboards": "dashboard-builds", "analytics-advisory": "analytics-audit" };

/**
 * The main B2B page: problem, services, solutions by department (with the
 * interactive dashboard), automation example, method, engagement models,
 * expertise, approved client work, FAQ and the project enquiry.
 */
export default async function ConsultingPage({ searchParams }: { searchParams: Promise<{ team?: string; area?: string }> }) {
  const locale = await getLocale();
  const [{ team, area }, dict, content, site] = await Promise.all([searchParams, getPageDict(locale), getContent(locale), getSiteConfig()]);
  const t = dict.consultingPage;
  const areas = content.services.map((s) => ({ slug: s.slug, title: s.title }));
  const consultingCases = content.caseStudies.filter((c) => c.kind === "consulting");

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
            <Button href="#services" variant="outline-dark" size="lg">
              {t.hero.secondaryCta}
            </Button>
          </>
        }
        aside={
          <div className="rounded-xl border border-white/10 bg-ink-2/80 p-6 shadow-panel sm:p-7">
            <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-fg-inverse-muted">{t.hero.startTitle}</p>
            <ol className="mt-5 space-y-5">
              {t.hero.startSteps.map((s, i) => (
                <li key={s} className="grid grid-cols-[2rem_1fr] items-start gap-3">
                  <span className="tabular inline-flex h-8 w-8 items-center justify-center rounded-full border border-accent/40 font-mono text-[12px] text-accent">
                    {i + 1}
                  </span>
                  <span className="pt-1 text-[15px] leading-snug text-fg-inverse">{s}</span>
                </li>
              ))}
            </ol>
          </div>
        }
      />

      <Section tone="paper" aria-labelledby="problems-title">
        <SectionHeader align="split" kicker={t.problems.eyebrow} title={t.problems.title} body={t.problems.body} id="problems-title" className="mb-12" />
        <Problems items={content.problems} />
      </Section>

      <Section id="services" tone="white" aria-labelledby="services-title">
        <SectionHeader kicker={t.services.eyebrow} title={t.services.title} id="services-title" className="mb-6" />
        <div>
          {content.services.map((s, i) => (
            <Reveal as="article" key={s.slug} id={s.slug} aria-labelledby={`svc-${s.slug}`} className="grid gap-8 border-t border-line py-10 lg:grid-cols-12 lg:gap-10 lg:py-12">
              <div className="lg:col-span-4">
                {ANCHOR_ALIASES[s.slug] ? <span id={ANCHOR_ALIASES[s.slug]} aria-hidden className="block" /> : null}
                <span className="tabular font-mono text-[12.5px] text-fg-subtle">{String(i + 1).padStart(2, "0")}</span>
                <h3 id={`svc-${s.slug}`} className="mt-2 text-title-lg">
                  {s.title}
                </h3>
                <p className="mt-3 text-[15.5px] leading-relaxed text-fg-muted">{s.summary}</p>
                <ServiceVisual kind={s.icon} t={dict.serviceVisual} className="mt-6 max-w-[22rem]" />
                <Link
                  href={`/consulting?area=${s.slug}#enquiry`}
                  className="group mt-6 inline-flex items-center gap-1.5 text-[14.5px] font-medium text-accent-ink underline-offset-4 hover:underline"
                >
                  {t.services.cta}
                  <ArrowRight className="nudge-x h-4 w-4" aria-hidden />
                </Link>
              </div>
              <div className="grid gap-8 sm:grid-cols-3 lg:col-span-8 lg:gap-8">
                <ServiceList title={t.services.problems} items={s.problems} kind="problem" />
                <ServiceList title={t.services.outcomes} items={s.outcomes} kind="value" />
                <ServiceList title={t.services.deliverables} items={s.deliverables} kind="deliverable" />
              </div>
            </Reveal>
          ))}
        </div>
      </Section>

      <Section id="solutions" tone="ink" aria-labelledby="solutions-title">
        <div aria-hidden className="chart-paper pointer-events-none absolute inset-0 opacity-60" />
        <div className="relative">
          <SectionHeader tone="dark" align="split" kicker={t.functions.eyebrow} title={t.functions.title} body={t.functions.body} id="solutions-title" className="mb-10" />
          <Reveal>
            <FunctionExplorer
              functions={content.functions}
              services={areas}
              t={t.functions}
              dash={dict.dashboard}
              common={dict.common}
              locale={locale}
              initial={team}
              ctaHref="#enquiry"
            />
          </Reveal>
        </div>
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
        <SectionHeader kicker={t.engagement.eyebrow} title={t.engagement.title} id="engagement-title" className="mb-10" />
        <EngagementModels models={content.engagementModels} bestForLabel={t.engagement.bestFor} />
        <Reveal className="mt-12 flex flex-col gap-4 border-t border-line pt-8 lg:flex-row lg:items-center lg:gap-10">
          <p className="shrink-0 text-[15px] font-semibold">{t.stacks.title}</p>
          <ul className="flex flex-1 flex-wrap gap-2" aria-label={t.stacks.eyebrow}>
            {content.stacks.map((s) => (
              <li key={s} className="rounded-md border border-line-strong bg-white px-3 py-1.5 text-[14px] font-medium">
                {s}
              </li>
            ))}
          </ul>
        </Reveal>
      </Section>

      <Section tone="paper" aria-labelledby="expertise-title">
        <FounderBlock
          founder={content.founder}
          kicker={t.expertise.eyebrow}
          title={t.expertise.title}
          linkedinLabel={dict.home.founder.linkedin}
          credentialsLabel={t.expertise.credentials}
          qualificationsLabel={t.expertise.qualifications}
          more={{ href: "/about", label: dict.home.founder.readMore }}
          titleId="expertise-title"
        />
      </Section>

      {consultingCases.length ? (
        <Section tone="white" aria-labelledby="cases-title">
          <SectionHeader kicker={t.caseStudies.eyebrow} title={t.caseStudies.title} id="cases-title" className="mb-10" />
          <CaseStudies items={consultingCases} labels={t.caseStudies} />
        </Section>
      ) : null}

      {content.testimonials.length ? (
        <Section tone="paper-2" aria-labelledby="testimonials-title">
          <SectionHeader kicker={t.testimonials.eyebrow} title={t.testimonials.title} id="testimonials-title" className="mb-10" />
          <Testimonials items={content.testimonials} />
        </Section>
      ) : null}

      <FaqSection kicker={t.faq.eyebrow} title={t.faq.title} items={content.faq.consulting} tone="white" />

      <EnquirySection dict={dict} locale={locale} copy={t.enquiry} areas={areas} initialArea={area} email={site.email} book={bookingHref(site)} />
    </>
  );
}

function ServiceList({ title, items, kind }: { title: string; items: string[]; kind: "problem" | "value" | "deliverable" }) {
  if (!items.length) return <div className="hidden sm:block" />;
  return (
    <div>
      <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-fg-subtle">{title}</p>
      <ul className="mt-4 space-y-3">
        {items.map((it) => (
          <li key={it} className={`flex items-start gap-2.5 text-[14.5px] leading-snug ${kind === "deliverable" ? "text-fg-muted" : "text-fg"}`}>
            {kind === "problem" ? (
              <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-data-2" aria-hidden />
            ) : kind === "value" ? (
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent-ink" aria-hidden />
            ) : (
              <span aria-hidden className="mt-[8px] h-1 w-1 shrink-0 rounded-full bg-fg-subtle" />
            )}
            {it}
          </li>
        ))}
      </ul>
    </div>
  );
}
