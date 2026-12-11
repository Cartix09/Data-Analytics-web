import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { BusinessFunction } from "@/content/types";
import { Reveal } from "@/components/motion/Reveal";

/**
 * The question each department asks, linking into the department explorer
 * on the consulting page with that department already selected. The last
 * cell opens the explorer itself, so seven departments fill an even grid.
 */
export function TeamsBand({ functions, label }: { functions: BusinessFunction[]; label: string }) {
  return (
    <nav aria-label={label}>
      <ul className="grid gap-px overflow-hidden rounded-xl border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
        {functions.map((f, i) => (
          <Reveal as="li" key={f.key} delay={(i % 4) * 50}>
            <Link
              href={`/consulting?team=${f.key}#solutions`}
              className="group flex h-full flex-col bg-ink-2 p-6 transition-colors duration-200 hover:bg-ink-3 focus-visible:relative focus-visible:z-10"
            >
              <span className="flex items-center justify-between gap-3 text-[14px] font-semibold text-fg-inverse">
                {f.label}
                <ArrowUpRight
                  className="h-4 w-4 shrink-0 text-fg-inverse-muted transition-[transform,color] duration-200 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent"
                  aria-hidden
                />
              </span>
              <span className="mt-3 text-[15px] leading-relaxed text-fg-inverse-muted">{f.question}</span>
            </Link>
          </Reveal>
        ))}
        <Reveal as="li" delay={150}>
          <Link
            href="/consulting#solutions"
            className="group flex h-full min-h-[7.5rem] items-end bg-ink-2 p-6 text-[15px] font-semibold text-accent transition-colors duration-200 hover:bg-ink-3 focus-visible:relative focus-visible:z-10"
          >
            <span className="inline-flex items-center gap-2">
              {label}
              <ArrowRight className="nudge-x h-4 w-4" aria-hidden />
            </span>
          </Link>
        </Reveal>
      </ul>
    </nav>
  );
}
