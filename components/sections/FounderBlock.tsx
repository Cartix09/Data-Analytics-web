import { Linkedin } from "lucide-react";
import type { Founder } from "@/content/types";
import { Button } from "@/components/ui/Button";
import { Kicker } from "@/components/ui/Kicker";
import { Reveal } from "@/components/motion/Reveal";
import { MediaImage } from "@/components/ui/MediaImage";

interface Props {
  founder: Founder;
  kicker: string;
  title: string;
  linkedinLabel: string;
  credentialsLabel?: string;
  qualificationsLabel?: string;
  /** Shown with the experience list (About page); the list is hidden while empty. */
  experienceLabel?: string;
  more?: { href: string; label: string };
  full?: boolean;
  titleId?: string;
}

/**
 * Founder profile. Shows the photo uploaded in the CMS; until there is one,
 * a typographic monogram card stands in (never a stock portrait).
 * Qualifications appear only once they are entered in the CMS.
 */
export function FounderBlock({ founder, kicker, title, linkedinLabel, credentialsLabel, qualificationsLabel, experienceLabel, more, full = false, titleId }: Props) {
  const initials = founder.name
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2);
  const paragraphs = full ? founder.bioParagraphs : founder.bioParagraphs.slice(0, 1);
  return (
    <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
      <Reveal className="lg:col-span-5">
        <figure className="surface-dark relative overflow-hidden rounded-xl p-7 sm:p-9">
          <div aria-hidden className="chart-paper pointer-events-none absolute inset-0" />
          <div className="relative">
            {founder.photo ? (
              <MediaImage image={founder.photo} sizes="(min-width: 1024px) 420px, 100vw" className="aspect-[4/5] rounded-md object-cover" />
            ) : (
              <span aria-hidden className="block text-[88px] font-semibold leading-none tracking-[-0.06em] text-fg-inverse sm:text-[112px]">
                {initials}
              </span>
            )}
            <figcaption className="mt-10 border-t border-white/10 pt-5">
              <p className="text-title">{founder.name}</p>
              <p className="mt-1.5 text-[14px] leading-relaxed text-fg-inverse-muted">{founder.shortRole}</p>
              <a
                href={founder.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-flex items-center gap-2 text-[14px] font-medium text-fg-inverse underline-offset-4 hover:underline"
              >
                <Linkedin className="h-4 w-4" aria-hidden /> {linkedinLabel}
              </a>
            </figcaption>
            {founder.quote ? (
              <blockquote className="mt-8 border-l-2 border-accent pl-4 text-[15px] leading-relaxed text-fg-inverse/90">“{founder.quote}”</blockquote>
            ) : null}
          </div>
        </figure>
      </Reveal>
      <Reveal className="lg:col-span-7" delay={80}>
        <Kicker>{kicker}</Kicker>
        <h2 id={titleId} className="mt-4 text-display-sm">
          {title}
        </h2>
        <div className="mt-6 space-y-4 text-[16.5px] leading-relaxed text-fg-muted">
          {paragraphs.map((p) => (
            <p key={p.slice(0, 32)}>{p}</p>
          ))}
        </div>
        {founder.credentials.length ? (
          <div className="mt-8">
            {credentialsLabel ? <p className="text-[12px] font-medium uppercase tracking-[0.08em] text-fg-subtle">{credentialsLabel}</p> : null}
            <ul className="mt-3 divide-y divide-line border-y border-line">
              {founder.credentials.map((c) => (
                <li key={c} className="flex items-start gap-3 py-3 text-[15px] text-fg">
                  <span aria-hidden className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent-ink" />
                  {c}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {founder.experience?.length && experienceLabel ? (
          <div className="mt-8">
            <p className="text-[12px] font-medium uppercase tracking-[0.08em] text-fg-subtle">{experienceLabel}</p>
            <ol className="mt-3 divide-y divide-line border-y border-line">
              {founder.experience.map((x) => (
                <li key={`${x.role}-${x.organisation}-${x.period}`} className="py-4">
                  <p className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <span className="text-[15.5px] font-medium text-fg">
                      {x.role}
                      {x.organisation ? <span className="font-normal text-fg-muted">, {x.organisation}</span> : null}
                    </span>
                    {x.period ? <span className="tabular text-[13.5px] text-fg-subtle">{x.period}</span> : null}
                  </p>
                  {x.summary ? <p className="mt-1.5 text-[14.5px] leading-relaxed text-fg-muted">{x.summary}</p> : null}
                </li>
              ))}
            </ol>
          </div>
        ) : null}
        {founder.qualifications.length && qualificationsLabel ? (
          <div className="mt-8">
            <p className="text-[12px] font-medium uppercase tracking-[0.08em] text-fg-subtle">{qualificationsLabel}</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {founder.qualifications.map((q) => (
                <li key={q} className="rounded-md border border-line-strong bg-white px-3 py-1.5 text-[14px]">
                  {q}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {more ? (
          <div className="mt-8">
            <Button href={more.href} variant="link" arrow>
              {more.label}
            </Button>
          </div>
        ) : null}
      </Reveal>
    </div>
  );
}
