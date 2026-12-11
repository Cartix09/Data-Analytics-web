import { getLocale } from "@/lib/i18n";
import { getContent, getCourses, getPageDict, getSiteConfig } from "@/lib/content";
import { bookingHref } from "@/lib/booking";
import { pageMetadata } from "@/lib/seo";
import { Hero } from "@/components/home/Hero";
import { Paths } from "@/components/home/Paths";
import { Section } from "@/components/ui/Section";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Button } from "@/components/ui/Button";
import { ServiceCards } from "@/components/consulting/ServiceCards";
import { Method } from "@/components/sections/Method";
import { BeforeAfter } from "@/components/sections/BeforeAfter";
import { CourseCard } from "@/components/courses/CourseCard";
import { FounderBlock } from "@/components/sections/FounderBlock";
import { FaqSection } from "@/components/sections/FaqSection";
import { FinalCta } from "@/components/sections/FinalCta";
import { Reveal } from "@/components/motion/Reveal";

export const generateMetadata = () => pageMetadata("home", "/");

export default async function HomePage() {
  const locale = await getLocale();
  const [dict, content, courses, site] = await Promise.all([getPageDict(locale), getContent(locale), getCourses(locale), getSiteConfig()]);
  const book = bookingHref(site);
  const h = dict.home;
  const featured = (courses.some((c) => c.featured) ? courses.filter((c) => c.featured) : courses).slice(0, 3);

  return (
    <>
      <Hero dict={dict} locale={locale} bookingHref={book} />

      <Section tone="paper" aria-labelledby="paths-title">
        <SectionHeader kicker={h.paths.eyebrow} title={h.paths.title} id="paths-title" className="mb-12" />
        <Paths t={h.paths} />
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
        <ServiceCards services={content.services} outcomesLabel={dict.consultingPage.services.outcomes} linkLabel={dict.common.learnMore} />
      </Section>

      <Section tone="ink" aria-labelledby="method-title">
        <SectionHeader tone="dark" align="split" kicker={h.method.eyebrow} title={h.method.title} body={h.method.body} id="method-title" className="mb-14" />
        <Method steps={content.method} />
      </Section>

      <Section tone="paper" aria-labelledby="automation-title">
        <SectionHeader align="split" kicker={h.scenarios.eyebrow} title={h.scenarios.title} body={h.scenarios.body} id="automation-title" className="mb-12" />
        <BeforeAfter t={dict.beforeAfter} />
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
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {featured.map((c, i) => (
            <Reveal as="li" key={c.slug} delay={i * 60} className="subgrid-card [--rows:5]">
              <CourseCard course={c} t={dict.courseCard} className="bg-paper/50" />
            </Reveal>
          ))}
        </ul>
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

      <FaqSection kicker={h.faq.eyebrow} title={h.faq.title} items={content.faq.home} tone="white" />

      <FinalCta
        primary={{ title: dict.finalCta.consultingTitle, cta: dict.finalCta.consultingCta, href: book }}
        secondary={{ title: dict.finalCta.coursesTitle, cta: dict.finalCta.coursesCta, href: "/courses" }}
      />
    </>
  );
}
