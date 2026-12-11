import type { CaseStudy } from "@/content/types";
import { Reveal } from "@/components/motion/Reveal";
import { SanityImage } from "@/components/ui/SanityImage";

interface Labels {
  challenge: string;
  approach: string;
  result: string;
  kinds: { consulting: string; training: string };
}

/**
 * Client-approved case studies from the CMS. Renders nothing when there are
 * none: the page never shows placeholder or invented work.
 */
export function CaseStudies({ items, labels }: { items: CaseStudy[]; labels: Labels }) {
  if (!items.length) return null;
  return (
    <div className="space-y-6">
      {items.map((c, i) => (
        <Reveal as="article" key={c.slug} delay={i * 60} className="grid gap-8 rounded-xl border border-line bg-white p-6 sm:p-9 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-5">
            <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-accent-ink">
              {labels.kinds[c.kind]}
              {c.sector ? ` · ${c.sector}` : ""}
            </p>
            <h3 className="mt-3 text-title-lg">{c.title}</h3>
            {c.client ? <p className="mt-2 text-[14.5px] text-fg-muted">{c.client}</p> : null}
            {c.images[0] ? <SanityImage image={c.images[0]} sizes="(min-width: 1024px) 420px, 100vw" className="mt-6 rounded-md border border-line" /> : null}
          </div>
          <dl className="grid gap-6 lg:col-span-7">
            {(
              [
                [labels.challenge, c.challenge],
                [labels.approach, c.approach],
                [labels.result, c.result],
              ] as const
            )
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div key={k} className="border-t border-line pt-4">
                  <dt className="text-[12px] font-semibold uppercase tracking-[0.08em] text-fg-subtle">{k}</dt>
                  <dd className="mt-2 text-[15.5px] leading-relaxed text-fg">{v}</dd>
                </div>
              ))}
          </dl>
        </Reveal>
      ))}
    </div>
  );
}
