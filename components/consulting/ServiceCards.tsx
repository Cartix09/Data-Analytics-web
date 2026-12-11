import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Dictionary } from "@/content/i18n/en";
import type { Service } from "@/content/types";
import { Reveal } from "@/components/motion/Reveal";
import { ServiceVisual } from "./ServiceVisual";

/**
 * Service cards for the homepage. Each opens with a small picture of what
 * the service produces rather than an icon. Visual, title, summary and link
 * sit on shared subgrid rows, so rows line up across a line of cards in
 * both languages, whatever the text length.
 */
export function ServiceCards({ services, visual, linkLabel }: { services: Service[]; visual: Dictionary["serviceVisual"]; linkLabel: string }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {services.map((s, i) => (
        <Reveal key={s.slug} delay={(i % 3) * 60} className="subgrid-card [--rows:4]">
          <Link
            href={`/consulting#${s.slug}`}
            className="lift group row-span-4 grid grid-rows-subgrid rounded-lg border border-line bg-white p-5 hover:border-line-strong sm:p-6"
            style={{ gridRow: "span 4" }}
          >
            <ServiceVisual kind={s.icon} t={visual} />
            <h3 className="mt-6 text-title">{s.title}</h3>
            <p className="mt-2.5 text-[15px] leading-relaxed text-fg-muted">{s.summary}</p>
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
