import { CalendarDays, FileText, GraduationCap, Video } from "lucide-react";
import { getLocale } from "@/lib/i18n";
import { getContent, getPageDict, getSiteConfig } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";
import { isRealUrl } from "@/content/data/shared";
import { PageHero } from "@/components/sections/PageHero";
import { Section } from "@/components/ui/Section";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Kicker } from "@/components/ui/Kicker";
import { AvailabilityForm } from "@/components/forms/AvailabilityForm";
import { DirectContactPanel } from "@/components/forms/FormStatus";
import { Reveal } from "@/components/motion/Reveal";

export const generateMetadata = () => pageMetadata("studentHub", "/login", { noindex: true });

export default async function StudentHubPage() {
  const locale = await getLocale();
  const [dict, content, site] = await Promise.all([getPageDict(locale), getContent(locale), getSiteConfig()]);
  const t = dict.studentHub;
  const hub = content.studentHub;
  const classroom = isRealUrl(hub.googleClassroomUrl);

  return (
    <>
      <PageHero
        kicker={t.hero.eyebrow}
        title={t.hero.title}
        subtitle={t.hero.subtitle}
        actions={
          <Button href="/learn" variant="accent" size="lg" arrow>
            {t.portalCta}
          </Button>
        }
      />

      <Section tone="paper" spacing="tight" className="pt-12 sm:pt-16">
        <div className="grid gap-4 lg:grid-cols-2">
          <Reveal className="flex flex-col rounded-xl border border-line bg-white p-7 sm:p-8">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-md bg-accent-wash text-accent-ink">
              <GraduationCap className="h-5 w-5" aria-hidden />
            </span>
            <Kicker className="mt-6">{t.classroom.eyebrow}</Kicker>
            <h2 className="mt-3 text-title-lg">{t.classroom.title}</h2>
            <p className="mt-3 text-[15.5px] leading-relaxed text-fg-muted">{t.classroom.body}</p>
            <div className="mt-auto pt-7">
              {classroom ? (
                <Button href={hub.googleClassroomUrl} arrow="external">
                  {t.classroom.cta}
                </Button>
              ) : (
                <p className="text-[14px] text-fg-subtle">{t.classroom.pending}</p>
              )}
            </div>
          </Reveal>

          <Reveal delay={70} className="rounded-xl border border-line bg-white p-7 sm:p-8">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-md bg-accent-wash text-accent-ink">
              <Video className="h-5 w-5" aria-hidden />
            </span>
            <Kicker className="mt-6">{t.teams.eyebrow}</Kicker>
            <h2 className="mt-3 text-title-lg">{t.teams.title}</h2>
            <p className="mt-3 text-[15.5px] leading-relaxed text-fg-muted">{t.teams.body}</p>
            <ul className="mt-6 divide-y divide-line border-y border-line">
              {hub.teamsSessions.map((s) => (
                <li key={s.day} className="flex items-center justify-between gap-4 py-3.5">
                  <span className="flex items-center gap-3">
                    <CalendarDays className="h-4 w-4 text-fg-subtle" aria-hidden />
                    <span>
                      <span className="block text-[15px] font-medium">{s.day}</span>
                      <span className="block text-[13px] text-fg-muted">{s.label}</span>
                    </span>
                  </span>
                  {isRealUrl(s.url) ? (
                    <Button href={s.url} size="sm" variant="secondary" arrow="external">
                      {t.teams.cta}
                    </Button>
                  ) : (
                    <Chip tone="muted">{t.teams.pending}</Chip>
                  )}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </Section>

      <Section tone="white" aria-labelledby="materials-title">
        <SectionHeader kicker={t.materials.eyebrow} title={t.materials.title} body={t.materials.body} id="materials-title" className="mb-10" />
        <ul className="grid gap-4 md:grid-cols-3">
          {hub.materials.map((m, i) => (
            <Reveal as="li" key={m.title} delay={i * 60} className="subgrid-card [--rows:4] rounded-lg border border-line bg-paper p-6">
              <div className="flex items-center justify-between">
                <FileText className="h-5 w-5 text-accent-ink" aria-hidden />
                {m.tag ? <Chip>{m.tag}</Chip> : null}
              </div>
              <h3 className="mt-5 text-title">{m.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-fg-muted">{m.description}</p>
              <div className="mt-6">
                {isRealUrl(m.url) ? (
                  <Button href={m.url} variant="link" arrow="external">
                    {t.materials.cta}
                  </Button>
                ) : (
                  <span className="text-[14px] text-fg-subtle">{t.materials.pending}</span>
                )}
              </div>
            </Reveal>
          ))}
        </ul>
      </Section>

      <Section tone="paper" aria-labelledby="availability-title">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
          <Reveal className="lg:col-span-5">
            <Kicker>{t.availability.eyebrow}</Kicker>
            <h2 id="availability-title" className="mt-4 text-display-sm">
              {t.availability.title}
            </h2>
            <p className="mt-5 text-[16px] leading-relaxed text-fg-muted">{t.availability.body}</p>
          </Reveal>
          <Reveal delay={80} className="rounded-xl border border-line bg-white p-6 shadow-card sm:p-8 lg:col-span-7">
            {site.formsLive ? (
              <AvailabilityForm t={dict.forms} hub={t.availability} locale={locale} contact={site.contact} slots={hub.availabilitySlots} />
            ) : (
              <DirectContactPanel contact={site.contact} t={dict.forms.direct} />
            )}
          </Reveal>
        </div>
      </Section>
    </>
  );
}
