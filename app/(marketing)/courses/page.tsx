import { getLocale } from "@/lib/i18n";
import { getCourses, getPageDict, getSiteConfig } from "@/lib/content";
import { bookingHref } from "@/lib/booking";
import { pageMetadata } from "@/lib/seo";
import { PageHero } from "@/components/sections/PageHero";
import { Section } from "@/components/ui/Section";
import { Button } from "@/components/ui/Button";
import { WhatsAppButton } from "@/components/contact/WhatsAppButton";
import { Kicker } from "@/components/ui/Kicker";
import { CourseGrid } from "@/components/courses/CourseGrid";
import { Reveal } from "@/components/motion/Reveal";

export const generateMetadata = () => pageMetadata("courses", "/courses");

export default async function CoursesPage() {
  const locale = await getLocale();
  const [dict, courses, site] = await Promise.all([getPageDict(locale), getCourses(locale), getSiteConfig()]);
  const t = dict.coursesPage;
  const book = bookingHref(site);

  return (
    <>
      <PageHero kicker={t.hero.eyebrow} title={t.hero.title} subtitle={t.hero.subtitle} />

      <Section tone="paper" spacing="tight" className="pt-12 sm:pt-16">
        <CourseGrid courses={courses} t={dict.courseFilters} card={dict.courseCard} filterLabel={t.filterLabel} countLabel={t.resultsCount} bookingHref={book} />
      </Section>

      <Section tone="paper" spacing="tight" className="pt-0">
        <div className="grid gap-4 lg:grid-cols-5">
          <Reveal className="surface-dark relative overflow-hidden rounded-xl p-8 sm:p-10 lg:col-span-3">
            <div aria-hidden className="chart-paper pointer-events-none absolute inset-0" />
            <div className="relative">
              <Kicker tone="dark">{t.teams.eyebrow}</Kicker>
              <h2 className="mt-4 max-w-xl text-display-sm">{t.teams.title}</h2>
              <p className="mt-4 max-w-xl text-[16px] leading-relaxed text-fg-inverse-muted">{t.teams.body}</p>
              <Button href="/corporate-training" variant="accent" className="mt-8" arrow>
                {t.teams.cta}
              </Button>
            </div>
          </Reveal>
          <Reveal delay={80} className="rounded-xl border border-line bg-white p-8 sm:p-10 lg:col-span-2">
            <Kicker>{t.notSure.eyebrow}</Kicker>
            <h2 className="mt-4 text-title-lg">{t.notSure.title}</h2>
            <p className="mt-3 text-[15.5px] leading-relaxed text-fg-muted">{t.notSure.body}</p>
            <div className="mt-8 flex flex-col items-start gap-5 sm:flex-row sm:flex-wrap sm:items-center">
              <Button href="/contact?intent=course" variant="secondary" arrow>
                {t.notSure.cta}
              </Button>
              <WhatsAppButton config={site.whatsapp} context="general" locale={locale} variant="link" size="md">
                {dict.whatsapp.askCourses}
              </WhatsAppButton>
            </div>
          </Reveal>
        </div>
      </Section>
    </>
  );
}
