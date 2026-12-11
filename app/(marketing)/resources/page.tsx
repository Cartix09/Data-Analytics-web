import { getLocale } from "@/lib/i18n";
import { getContent, getPageDict, getSiteConfig } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";
import { PageHero } from "@/components/sections/PageHero";
import { Section } from "@/components/ui/Section";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Kicker } from "@/components/ui/Kicker";
import { JournalList } from "@/components/resources/JournalList";
import { NewsletterForm } from "@/components/forms/NewsletterForm";
import { Reveal } from "@/components/motion/Reveal";

export const generateMetadata = () => pageMetadata("resources", "/resources");

export default async function ResourcesPage() {
  const locale = await getLocale();
  const [dict, content, site] = await Promise.all([getPageDict(locale), getContent(locale), getSiteConfig()]);
  const t = dict.resourcesPage;

  return (
    <>
      <PageHero kicker={t.hero.eyebrow} title={t.hero.title} subtitle={t.hero.subtitle} />

      <Section tone="paper" aria-labelledby="journal-title">
        <SectionHeader align="split" kicker={t.upcoming.eyebrow} title={t.upcoming.title} body={t.upcoming.body} id="journal-title" className="mb-10" />
        <JournalList
          categories={content.resources.categories}
          posts={content.resources.posts}
          t={{ topics: t.topics, allTopics: t.allTopics, empty: t.empty, comingSoon: dict.common.comingSoon }}
        />
      </Section>

      {/* Sign-ups need a delivery channel; without one the block is left out rather than collecting nothing. */}
      {site.formsLive ? (
      <Section tone="white" aria-labelledby="newsletter-title">
        <Reveal className="grid gap-8 rounded-xl border border-line bg-paper p-7 sm:p-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6">
            <Kicker>{dict.newsletter.heading}</Kicker>
            <h2 id="newsletter-title" className="mt-4 text-title-lg">
              {dict.newsletter.body}
            </h2>
          </div>
          <div className="lg:col-span-6">
            <NewsletterForm t={dict.newsletter} forms={dict.forms} locale={locale} contact={site.contact} source="resources" />
          </div>
        </Reveal>
      </Section>
      ) : null}
    </>
  );
}
