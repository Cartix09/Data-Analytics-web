import { notFound } from "next/navigation";
import { Check, Minus } from "lucide-react";
import { getLocale } from "@/lib/i18n";
import { getContent, getCourse, getPageDict, getSiteConfig } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";
import { site as siteConst } from "@/content/site";
import { JsonLd, breadcrumbLd, courseLd } from "@/lib/jsonld";
import { PageHero } from "@/components/sections/PageHero";
import { Section } from "@/components/ui/Section";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Button } from "@/components/ui/Button";
import { Kicker } from "@/components/ui/Kicker";
import { Curriculum } from "@/components/courses/Curriculum";
import { FounderBlock } from "@/components/sections/FounderBlock";
import { FaqSection } from "@/components/sections/FaqSection";
import { ApplicationForm } from "@/components/forms/ApplicationForm";
import { DirectContactPanel } from "@/components/forms/FormStatus";
import { WhatsAppButton } from "@/components/contact/WhatsAppButton";
import { waHref } from "@/lib/whatsapp";
import { Reveal } from "@/components/motion/Reveal";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const course = await getCourse(await getLocale(), slug);
  if (!course) return {};
  return pageMetadata({ title: course.title, description: course.outcome }, `/courses/${slug}`);
}

export default async function CoursePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const locale = await getLocale();
  const [course, dict, content, site] = await Promise.all([getCourse(locale, slug), getPageDict(locale), getContent(locale), getSiteConfig()]);
  if (!course) notFound();

  const t = dict.courseDetail;
  const card = dict.courseCard;
  const applyCourses = content.courses.map((c) => ({ slug: c.slug, title: c.title, available: c.available }));
  const wa = site.whatsapp;
  const waDirect = wa ? { href: waHref(wa, "course", locale, { course: course.title }), label: dict.whatsapp.contact, number: wa.number } : null;
  const googleForm = site.applications.googleFormUrl;
  const url = `${siteConst.url}/courses/${course.slug}`;

  const facts = [
    { k: t.facts.format, v: card.format[course.format] },
    { k: t.facts.duration, v: course.durationLabel },
    { k: t.facts.level, v: card.level[course.level] },
    { k: t.facts.status, v: course.available ? t.facts.open : t.facts.waitlist },
  ];

  return (
    <>
      <JsonLd
        data={[
          courseLd({ name: course.title, description: course.outcome, url }),
          breadcrumbLd([
            { name: t.breadcrumbCourses, url: `${siteConst.url}/courses` },
            { name: course.title, url },
          ]),
        ]}
      />
      <PageHero
        breadcrumbs={[
          { href: "/courses", label: t.breadcrumbCourses },
          { href: `/courses/${course.slug}`, label: course.title },
        ]}
        breadcrumbLabel={dict.common.breadcrumb}
        kicker={course.eyebrow}
        title={course.heroH1}
        subtitle={course.heroSubhead}
        actions={
          <>
            <Button href="#apply" variant="accent" size="lg" arrow>
              {course.available ? t.applyCta : t.waitlistCta}
            </Button>
            {wa ? (
              <WhatsAppButton config={wa} context="course" locale={locale} course={course.title} variant="outline-dark">
                {dict.whatsapp.askCourse}
              </WhatsAppButton>
            ) : course.curriculum.length ? (
              <Button href="#curriculum" variant="outline-dark" size="lg">
                {t.syllabusCta}
              </Button>
            ) : null}
          </>
        }
      >
        <dl className="enter mt-14 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-white/10 bg-white/10 md:grid-cols-4" style={{ ["--d" as string]: "260ms" }}>
          {facts.map((f) => (
            <div key={f.k} className="bg-ink px-5 py-4">
              <dt className="text-[12px] uppercase tracking-[0.08em] text-fg-inverse-muted">{f.k}</dt>
              <dd className="mt-1.5 text-[15.5px] font-medium">{f.v}</dd>
            </div>
          ))}
        </dl>
      </PageHero>

      {course.outcomes.length ? (
        <Section tone="paper" aria-labelledby="outcomes-title">
          <SectionHeader align="split" kicker={t.outcomes.eyebrow} title={t.outcomes.title} body={t.outcomes.body} id="outcomes-title" className="mb-12" />
          <ol className="grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
            {course.outcomes.map((o, i) => (
              <Reveal as="li" key={o} delay={(i % 3) * 60} className="bg-white p-6 sm:p-7">
                <span className="tabular font-mono text-[12.5px] text-accent-ink">{String(i + 1).padStart(2, "0")}</span>
                <p className="mt-3 text-[16px] leading-relaxed">{o}</p>
              </Reveal>
            ))}
          </ol>
        </Section>
      ) : null}

      {course.audienceFor.length ? (
        <Section tone="white" aria-labelledby="audience-title">
          <SectionHeader kicker={t.audience.eyebrow} title={t.audience.title} id="audience-title" className="mb-12" />
          <div className="grid gap-4 md:grid-cols-2">
            <Reveal className="rounded-xl border border-line bg-paper p-7 sm:p-8">
              <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-accent-ink">{t.audience.fit}</p>
              <ul className="mt-5 space-y-3.5">
                {course.audienceFor.map((a) => (
                  <li key={a} className="flex items-start gap-3 text-[15.5px] leading-relaxed">
                    <Check className="mt-1 h-4 w-4 shrink-0 text-accent-ink" aria-hidden />
                    {a}
                  </li>
                ))}
              </ul>
            </Reveal>
            {course.audienceNotFor.length ? (
              <Reveal delay={70} className="rounded-xl border border-line p-7 sm:p-8">
                <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-fg-subtle">{t.audience.notFit}</p>
                <ul className="mt-5 space-y-3.5">
                  {course.audienceNotFor.map((a) => (
                    <li key={a} className="flex items-start gap-3 text-[15.5px] leading-relaxed text-fg-muted">
                      <Minus className="mt-1 h-4 w-4 shrink-0 text-fg-subtle" aria-hidden />
                      {a}
                    </li>
                  ))}
                </ul>
              </Reveal>
            ) : null}
          </div>
        </Section>
      ) : null}

      {course.curriculum.length ? (
        <Section id="curriculum" tone="paper" aria-labelledby="curriculum-title">
          <SectionHeader align="split" kicker={t.curriculum.eyebrow} title={t.curriculum.title} body={t.curriculum.body} id="curriculum-title" className="mb-10" />
          <Reveal>
            <Curriculum weeks={course.curriculum} t={t.curriculum} weekLabel={dict.common.week} />
          </Reveal>
        </Section>
      ) : null}

      <Section tone={course.curriculum.length ? "white" : "paper"} aria-labelledby="format-title">
        <div className="grid gap-4 lg:grid-cols-3">
          {course.capstone ? (
            <Reveal className="surface-dark relative overflow-hidden rounded-xl p-7 sm:p-9 lg:col-span-2">
              <div aria-hidden className="chart-paper pointer-events-none absolute inset-0" />
              <div className="relative">
                <Kicker tone="dark">{t.capstone.eyebrow}</Kicker>
                <h2 id="format-title" className="mt-4 text-display-sm">
                  {t.capstone.title}
                </h2>
                <p className="mt-5 max-w-2xl text-[16.5px] leading-relaxed text-fg-inverse-muted">{course.capstone}</p>
              </div>
            </Reveal>
          ) : null}
          {course.cadence.length ? (
            <Reveal delay={70} className="rounded-xl border border-line bg-white p-7 sm:p-8">
              <p className="text-title">{t.cadence.title}</p>
              <ul className="mt-5 space-y-3">
                {course.cadence.map((c) => (
                  <li key={c} className="flex items-start gap-3 text-[15px] leading-relaxed text-fg-muted">
                    <span aria-hidden className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent-ink" />
                    {c}
                  </li>
                ))}
              </ul>
            </Reveal>
          ) : null}
        </div>

        {course.prerequisites.length || course.tools.length ? (
          <Reveal className="mt-4 grid gap-8 rounded-xl border border-line bg-white p-7 sm:p-8 md:grid-cols-2">
            <div>
              <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-fg-subtle">{t.tools.prerequisites}</p>
              <ul className="mt-4 space-y-2.5">
                {course.prerequisites.map((p) => (
                  <li key={p} className="flex items-start gap-3 text-[15px] leading-relaxed">
                    <Check className="mt-1 h-4 w-4 shrink-0 text-accent-ink" aria-hidden />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-fg-subtle">{t.tools.tools}</p>
              <ul className="mt-4 flex flex-wrap gap-2">
                {course.tools.map((tool) => (
                  <li key={tool} className="rounded-md border border-line bg-paper px-3 py-1.5 text-[14px]">
                    {tool}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        ) : null}
      </Section>

      {course.differentiators.length ? (
        <Section tone="ink" aria-labelledby="why-title">
          <SectionHeader tone="dark" kicker={t.why.eyebrow} title={t.why.title} id="why-title" className="mb-12" />
          <div className="grid gap-px overflow-hidden rounded-xl border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
            {course.differentiators.map((d, i) => (
              <Reveal key={d.title} delay={i * 60} className="bg-ink p-7">
                <p className="text-title">{d.title}</p>
                <p className="mt-3 text-[15px] leading-relaxed text-fg-inverse-muted">{d.body}</p>
              </Reveal>
            ))}
          </div>
        </Section>
      ) : null}

      <Section tone="paper" aria-labelledby="instructor-title">
        <FounderBlock
          founder={content.founder}
          kicker={t.instructor.eyebrow}
          title={t.instructor.title}
          linkedinLabel={t.instructor.linkedin}
          titleId="instructor-title"
        />
      </Section>

      <FaqSection kicker={t.faq.eyebrow} title={t.faq.title} items={course.faq} tone="white" />

      <Section id="apply" tone="paper-2" aria-labelledby="apply-title">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
          <Reveal className="lg:col-span-5">
            <Kicker>{course.available ? t.apply.eyebrow : t.facts.waitlist}</Kicker>
            <h2 id="apply-title" className="mt-4 text-display-sm">
              {course.available ? t.apply.title : t.apply.waitlistTitle}
            </h2>
            <p className="mt-5 text-[16px] leading-relaxed text-fg-muted">{course.available ? t.apply.body : t.apply.waitlistBody}</p>
            {course.pricingNote ? (
              <div className="mt-8 border-t border-line-strong pt-6">
                <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-fg-subtle">{t.pricing.eyebrow}</p>
                <p className="mt-2 text-[15.5px] font-medium">{course.pricingNote}</p>
                <p className="mt-2 text-[14.5px] leading-relaxed text-fg-muted">{t.pricing.body}</p>
              </div>
            ) : null}
            <div className="mt-8 border-t border-line-strong pt-6">
              <p className="text-[14.5px] text-fg-muted">
                {t.apply.chatFirst}{" "}
                <a href="/contact?intent=course" className="font-medium text-accent-ink underline-offset-4 hover:underline">
                  {t.apply.chatLink}
                </a>
              </p>
              {wa ? (
                <WhatsAppButton config={wa} context="course" locale={locale} course={course.title} size="md" className="mt-4">
                  {dict.whatsapp.askCourse}
                </WhatsAppButton>
              ) : null}
            </div>
          </Reveal>
          <Reveal delay={80} className="rounded-xl border border-line bg-white p-6 shadow-card sm:p-8 lg:col-span-7">
            {site.applications.mode === "google" ? (
              <GoogleFormPanel href={googleForm} t={dict.forms.application} />
            ) : site.formsLive ? (
              <ApplicationForm t={dict.forms} common={dict.common} locale={locale} contact={site.contact} courses={applyCourses} initialCourse={course.slug} />
            ) : (
              <>
                <DirectContactPanel contact={site.contact} t={dict.forms.direct} whatsapp={waDirect} />
                {googleForm ? <GoogleFormPanel href={googleForm} t={dict.forms.application} className="mt-6 border-t border-line pt-6" /> : null}
              </>
            )}
          </Reveal>
        </div>
      </Section>
    </>
  );
}

/** Applications through an external Google Form (admin setting). Opens in a new tab. */
function GoogleFormPanel({ href, t, className }: { href: string; t: { googleFormTitle: string; googleFormBody: string; googleFormCta: string }; className?: string }) {
  return (
    <div className={className}>
      <p className="text-title font-semibold">{t.googleFormTitle}</p>
      <p className="mt-2 text-[15px] leading-relaxed text-fg-muted">{t.googleFormBody}</p>
      <Button href={href} className="mt-6" arrow="external">
        {t.googleFormCta}
      </Button>
    </div>
  );
}
