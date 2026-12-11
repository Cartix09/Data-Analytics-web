import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Service } from "@/content/types";
import { Reveal } from "@/components/motion/Reveal";
import { ServiceIcon } from "./ServiceIcon";

/**
 * Compact service cards. Icon, title, summary, outcomes and link sit on
 * shared subgrid rows, so every row lines up across the four cards in both
 * languages, whatever the text length.
 */
export function ServiceCards({ services, outcomesLabel, linkLabel }: { services: Service[]; outcomesLabel: string; linkLabel: string }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {services.map((s, i) => (
        <Reveal key={s.slug} delay={i * 60} className="subgrid-card [--rows:5]">
          <Link
            href={`/consulting#${s.slug}`}
            className="lift group row-span-5 grid grid-rows-subgrid rounded-lg border border-line bg-white p-6 hover:border-line-strong"
            style={{ gridRow: "span 5" }}
          >
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-accent-wash text-accent-ink">
              <ServiceIcon kind={s.icon} className="h-5 w-5" />
            </span>
            <h3 className="mt-6 text-title">{s.title}</h3>
            <p className="mt-2.5 text-[15px] leading-relaxed text-fg-muted">{s.summary}</p>
            <div className="mt-5 border-t border-line pt-4">
              <p className="sr-only">{outcomesLabel}</p>
              <ul className="space-y-2">
                {s.outcomes.slice(0, 2).map((o) => (
                  <li key={o} className="flex items-start gap-2.5 text-[14px] leading-snug text-fg">
                    <span aria-hidden className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-fg-subtle" />
                    {o}
                  </li>
                ))}
              </ul>
            </div>
            <span className="mt-6 inline-flex items-center gap-1.5 self-end text-[14px] font-medium text-accent-ink">
              {linkLabel}
              <ArrowRight className="nudge-x h-4 w-4" aria-hidden />
            </span>
          </Link>
        </Reveal>
      ))}
    </div>
  );
}
