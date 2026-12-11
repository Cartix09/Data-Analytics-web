import type { Dictionary } from "@/content/i18n/en";
import { ContactLink } from "@/components/forms/FormStatus";
import type { DirectContact } from "@/lib/content";
import type { Locale } from "@/content/types";
import { PageHero } from "@/components/sections/PageHero";
import { Section } from "@/components/ui/Section";

const UPDATED = { en: "11 December 2026", az: "11 dekabr 2026" } as const;

export function LegalPage({ doc, legal, locale, contact, direct }: { doc: Dictionary["legal"]["privacy"]; legal: Dictionary["legal"]; locale: Locale; contact: DirectContact; direct: Dictionary["forms"]["direct"] }) {
  return (
    <>
      <PageHero title={doc.title} subtitle={doc.intro} />
      <Section tone="paper" narrow>
        <p className="text-[13.5px] text-fg-subtle">
          {legal.updated}: {UPDATED[locale]}
        </p>
        <div className="mt-8 divide-y divide-line border-y border-line">
          {doc.sections.map((s) => (
            <section key={s.h} className="grid gap-3 py-8 md:grid-cols-[14rem_1fr] md:gap-10">
              <h2 className="text-title">{s.h}</h2>
              <p className="text-[16px] leading-relaxed text-fg-muted">{s.p}</p>
            </section>
          ))}
        </div>
        <p className="mt-8 text-[15px] text-fg-muted">
          <ContactLink contact={contact} t={direct} className="font-medium text-accent-ink underline-offset-4 hover:underline" />
        </p>
      </Section>
    </>
  );
}
