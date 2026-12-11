import type { QA } from "@/content/types";
import { Section } from "@/components/ui/Section";
import { Kicker } from "@/components/ui/Kicker";
import { Reveal } from "@/components/motion/Reveal";
import { JsonLd, faqLd } from "@/lib/jsonld";
import { Faq } from "./Faq";

export function FaqSection({ kicker, title, items, tone = "paper", id = "faq" }: { kicker: string; title: string; items: QA[]; tone?: "paper" | "white"; id?: string }) {
  if (!items.length) return null;
  return (
    <Section id={id} tone={tone} aria-labelledby={`${id}-title`}>
      <JsonLd data={faqLd(items)} />
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
        <Reveal className="lg:col-span-4">
          <div className="lg:sticky lg:top-[calc(var(--header-h)+2rem)]">
            <Kicker>{kicker}</Kicker>
            <h2 id={`${id}-title`} className="mt-4 text-display-sm">
              {title}
            </h2>
          </div>
        </Reveal>
        <Reveal className="lg:col-span-8" delay={60}>
          <Faq items={items} />
        </Reveal>
      </div>
    </Section>
  );
}
