import { Check } from "lucide-react";
import { getLocale } from "@/lib/i18n";
import { getContent, getCourses, getPageDict } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";
import { Hero } from "@/components/home/Hero";
import { TeamsBand } from "@/components/home/TeamsBand";
import { Section } from "@/components/ui/Section";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Button } from "@/components/ui/Button";
import { Kicker } from "@/components/ui/Kicker";
import { ServiceCards } from "@/components/consulting/ServiceCards";
import { Problems } from "@/components/sections/Problems";
import { Method } from "@/components/sections/Method";
import { BeforeAfter } from "@/components/sections/BeforeAfter";
import { CourseCard } from "@/components/courses/CourseCard";
import { FounderBlock } from "@/components/sections/FounderBlock";
import { FaqSection } from "@/components/sections/FaqSection";
import { FinalCta } from "@/components/sections/FinalCta";
import { Reveal } from "@/components/motion/Reveal";

export const generateMetadata = () => pageMetadata("home", "/");

/**
 * Business first: what we solve, the services, the departments we work
 * with and how we work, then corporate training, and individual courses
 * last for professionals.
 */
export default async function HomePage() {
  const locale = await getLocale();
  const [dict, content, courses] = await Promise.all([getPageDict(locale), getContent(locale), getCourses(locale)]);
  const h = dict.home;
  const featured = (courses.some((c) => c.featured) ? courses.filter((c) => c.featured) : courses).slice(0, 3);

  return (
    <>
      <Hero dict={dict} locale={locale} primaryHref="/contact" />

      <Section tone="paper" aria-labelledby="problems-title">
        <SectionHeader align="split" kicker={h.problems.eyebrow} title={h.problems.title} body={h.problems.body} id="problems-title" className="mb-12" />
        <Problems items={content.problems} />
      </Section>

      <Section tone="paper-2" aria-labelledby="services-title">
        <SectionHeader
          align="split"
          kicker={h.services.eyebrow}
          title={h.services.title}
          body={h.services.body}
          id="services-title"
          className="mb-12"
          action={
            <Button href="/consulting" variant="link" arrow className="self-start">
              {h.services.seeAll}
            </Button>
          }
        />
        <ServiceCards services={content.services} visual={dict.serviceVisual} linkLabel={dict.common.learnMore} />
      </Section>

      <Section tone="ink" aria-labelledby="teams-title">
        <div aria-hidden className="chart-paper pointer-events-none absolute inset-0 opacity-60" />
        <div className="relative">
          <SectionHeader tone="dark" align="split" kicker={h.teams.eyebrow} title={h.teams.title} body={h.teams.body} id="teams-title" className="mb-12" />
          <TeamsBand functions={content.functions} label={h.teams.label} />
        </div>
      </Section>

      <Section tone="paper" aria-labelledby="automation-title">
        <SectionHeader align="split" kicker={h.scenarios.eyebrow} title={h.scenarios.title} body={h.scenarios.body} id="automation-title" className="mb-12" />
        <BeforeAfter t={dict.beforeAfter} />
      </Section>

      <Section tone="ink" aria-labelledby="method-title">
        <SectionHeader tone="dark" align="split" kicker={h.method.eyebrow} title={h.method.title} body={h.method.body} id="method-title" className="mb-14" />
        <Method steps={content.method} />
      </Section>

      <Section tone="paper" aria-labelledby="founder-title">
        <FounderBlock
          founder={content.founder}
          kicker={h.founder.eyebrow}
          title={h.founder.title}
          linkedinLabel={h.founder.linkedin}
          more={{ href: "/about", label: h.founder.readMore }}
          titleId="founder-title"
        />
      </Section>

      <Section tone="paper-2" aria-labelledby="training-title">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-16">
          <Reveal className="lg:col-span-6">
            <Kicker>{h.training.eyebrow}</Kicker>
            <h2 id="training-title" className="mt-4 text-display-md">
              {h.training.title}
            </h2>
            <p className="mt-5 max-w-xl text-lead text-fg-muted">{h.training.body}</p>
            <Button href="/corporate-training" variant="primary" size="lg" arrow className="mt-8">
              {h.training.cta}
            </Button>
          </Reveal>
          <Reveal delay={80} as="ul" className="divide-y divide-line rounded-xl border border-line bg-white lg:col-span-6">
            {content.training.benefits.slice(0, 4).map((b) => (
              <li key={b.title} className="flex items-start gap-4 p-5 sm:p-6">
                <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-wash text-accent-ink">
                  <Check className="h-4 w-4" aria-hidden />
                </span>
                <span>
                  <span className="block text-[15.5px] font-semibold">{b.title}</span>
                  <span className="mt-1 block text-[14.5px] leading-relaxed text-fg-muted">{b.body}</span>
                </span>
              </li>
            ))}
          </Reveal>
        </div>
      </Section>

      <Section tone="white" aria-labelledby="courses-title">
        <SectionHeader
          align="split"
          kicker={h.courses.eyebrow}
          title={h.courses.title}
          body={h.courses.body}
          id="courses-title"
          className="mb-12"
          action={
            <Button href="/courses" variant="link" arrow className="self-start">
              {h.courses.viewAll}
            </Button>
          }
        />
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {featured.map((c, i) => (
            <Reveal as="li" key={c.slug} delay={i * 60} className="subgrid-card [--rows:5]">
              <CourseCard course={c} t={dict.courseCard} className="bg-paper/50" />
            </Reveal>
          ))}
        </ul>
      </Section>

      <FaqSection kicker={h.faq.eyebrow} title={h.faq.title} items={content.faq.home} tone="paper" />

      <FinalCta
        primary={{ title: dict.finalCta.consultingTitle, cta: dict.finalCta.consultingCta, href: "/contact" }}
        secondary={{ title: dict.finalCta.coursesTitle, cta: dict.finalCta.coursesCta, href: "/courses" }}
      />
    </>
  );
}
