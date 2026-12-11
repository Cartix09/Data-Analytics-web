import type { CaseStudy } from "@/content/types";
import { Reveal } from "@/components/motion/Reveal";
import { SanityImage } from "@/components/ui/SanityImage";

interface Labels {
  challenge: string;
  before: string;
  approach: string;
  technologies: string;
  deliverables: string;
  result: string;
  screenshots: string;
  anonymised: string;
  cta: string;
  kinds: { consulting: string; training: string };
}

/**
 * Client-approved case studies from the CMS. Renders nothing when there are
 * none: the page never shows placeholder or invented work. Client names
 * appear only for named case studies, outcomes only once the client has
 * confirmed them (both enforced in lib/content.ts).
 */
export function CaseStudies({ items, labels }: { items: CaseStudy[]; labels: Labels }) {
  if (!items.length) return null;
  return (
    <div className="space-y-6">
      {items.map((c, i) => {
        const [lead, ...more] = c.images;
        const story = (
          [
            [labels.challenge, c.challenge],
            [labels.before, c.before],
            [labels.approach, c.approach],
            [labels.result, c.result],
          ] as const
        ).filter(([, v]) => v);
        return (
          <Reveal as="article" key={c.slug} delay={i * 60} className="grid gap-8 rounded-xl border border-line bg-white p-6 sm:p-9 lg:grid-cols-12 lg:gap-10">
            <div className="min-w-0 lg:col-span-5">
              <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-accent-ink">
                {labels.kinds[c.kind]}
                {c.sector ? ` · ${c.sector}` : ""}
              </p>
              <h3 className="mt-3 text-title-lg">{c.title}</h3>
              <p className="mt-2 text-[14.5px] text-fg-muted">{c.client || labels.anonymised}</p>
              {lead ? <SanityImage image={lead} sizes="(min-width: 1024px) 420px, 100vw" className="mt-6 rounded-md border border-line" /> : null}
              {c.technologies.length ? (
                <div className="mt-6">
                  <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-fg-subtle">{labels.technologies}</p>
                  <ul className="mt-2.5 flex flex-wrap gap-1.5">
                    {c.technologies.map((t) => (
                      <li key={t} className="rounded-full border border-line bg-paper px-2.5 py-1 text-[12.5px] text-fg-muted">
                        {t}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
            <div className="min-w-0 lg:col-span-7">
              <dl className="grid gap-6">
                {story.map(([k, v]) => (
                  <div key={k} className="border-t border-line pt-4">
                    <dt className="text-[12px] font-semibold uppercase tracking-[0.08em] text-fg-subtle">{k}</dt>
                    <dd className="mt-2 whitespace-pre-line text-[15.5px] leading-relaxed text-fg">{v}</dd>
                  </div>
                ))}
                {c.deliverables.length ? (
                  <div className="border-t border-line pt-4">
                    <dt className="text-[12px] font-semibold uppercase tracking-[0.08em] text-fg-subtle">{labels.deliverables}</dt>
                    <dd className="mt-2">
                      <ul className="space-y-1.5 text-[15px] leading-relaxed text-fg">
                        {c.deliverables.map((d) => (
                          <li key={d} className="flex gap-2.5">
                            <span className="mt-[0.6em] h-1 w-1 shrink-0 rounded-full bg-accent" aria-hidden />
                            {d}
                          </li>
                        ))}
                      </ul>
                    </dd>
                  </div>
                ) : null}
              </dl>
              {more.length ? (
                <div className="mt-6 border-t border-line pt-4">
                  <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-fg-subtle">{labels.screenshots}</p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {more.map((img) => (
                      <SanityImage key={img.url} image={img} sizes="(min-width: 1024px) 300px, (min-width: 640px) 50vw, 100vw" className="rounded-md border border-line" />
                    ))}
                  </div>
                </div>
              ) : null}
              <a href="#enquiry" className="mt-6 inline-flex text-[14.5px] font-medium text-accent-ink underline-offset-4 hover:underline">
                {labels.cta}
              </a>
            </div>
          </Reveal>
        );
      })}
    </div>
  );
}
