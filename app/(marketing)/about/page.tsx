import { getLocale } from "@/lib/i18n";
import { getContent, getPageDict } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";
import { PageHero } from "@/components/sections/PageHero";
import { Section } from "@/components/ui/Section";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Kicker } from "@/components/ui/Kicker";
import { FounderBlock } from "@/components/sections/FounderBlock";
import { FinalCta } from "@/components/sections/FinalCta";
import { Reveal } from "@/components/motion/Reveal";

export const generateMetadata = () => pageMetadata("about", "/about");

export default async function AboutPage() {
  const locale = await getLocale();
  const [dict, content] = await Promise.all([getPageDict(locale), getContent(locale)]);
  const t = dict.aboutPage;

  return (
    <>
      <PageHero kicker={t.hero.eyebrow} title={t.hero.title} subtitle={t.hero.subtitle} />

      <Section tone="paper" aria-labelledby="founder-title">
        <FounderBlock
          founder={content.founder}
          kicker={t.founder.eyebrow}
          title={t.founder.title}
          credentialsLabel={t.founder.credentials}
          qualificationsLabel={dict.consultingPage.expertise.qualifications}
          experienceLabel={t.founder.experience}
          linkedinLabel={dict.home.founder.linkedin}
          titleId="founder-title"
          full
        />
      </Section>

      <Section tone="white" aria-labelledby="story-title">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
          <Reveal className="lg:col-span-5">
            <Kicker>{t.story.eyebrow}</Kicker>
            <h2 id="story-title" className="mt-4 text-display-sm">
              {t.story.title}
            </h2>
          </Reveal>
          <Reveal delay={80} className="space-y-5 text-[17px] leading-relaxed text-fg-muted lg:col-span-7">
            {t.story.paragraphs.map((p) => (
              <p key={p.slice(0, 24)}>{p}</p>
            ))}
          </Reveal>
        </div>
      </Section>

      <Section tone="ink" aria-labelledby="beliefs-title">
        <SectionHeader tone="dark" kicker={t.beliefs.eyebrow} title={t.beliefs.title} id="beliefs-title" className="mb-12" />
        <ol className="grid gap-px overflow-hidden rounded-xl border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-3">
          {content.founder.beliefs.map((b, i) => (
            <Reveal as="li" key={b.title} delay={(i % 3) * 60} className={`bg-ink p-7 sm:p-8 ${i === content.founder.beliefs.length - 1 && content.founder.beliefs.length % 3 === 2 ? "lg:col-span-2" : ""}`}>
              <span className="tabular font-mono text-[12.5px] text-accent">{String(i + 1).padStart(2, "0")}</span>
              <p className="mt-4 text-title">{b.title}</p>
              <p className="mt-3 text-[15px] leading-relaxed text-fg-inverse-muted">{b.body}</p>
            </Reveal>
          ))}
        </ol>
      </Section>

      <FinalCta
        primary={{ title: dict.finalCta.consultingTitle, cta: dict.finalCta.consultingCta, href: "/contact" }}
        secondary={{ title: dict.finalCta.coursesTitle, cta: dict.finalCta.coursesCta, href: "/courses" }}
      />
    </>
  );
}
