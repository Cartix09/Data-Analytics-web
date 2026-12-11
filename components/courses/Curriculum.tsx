"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import type { CurriculumWeek } from "@/content/types";
import type { Dictionary } from "@/content/i18n/en";
import { cn } from "@/lib/cn";

/** Week-by-week accordion; several weeks can be open. SSR markup equals the first client render. */
export function Curriculum({ weeks, t, weekLabel }: { weeks: CurriculumWeek[]; t: Dictionary["courseDetail"]["curriculum"]; weekLabel: string }) {
  const [open, setOpen] = useState<Set<number>>(() => new Set([weeks[0]?.week]));
  const allOpen = open.size === weeks.length;
  const toggle = (w: number) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(w)) n.delete(w);
      else n.add(w);
      return n;
    });

  return (
    <div>
      <div className="mb-4 flex justify-end">
        <button
          type="button"
          onClick={() => setOpen(allOpen ? new Set() : new Set(weeks.map((w) => w.week)))}
          className="text-[13.5px] font-medium text-accent-ink underline-offset-4 hover:underline"
        >
          {allOpen ? t.collapseAll : t.expandAll}
        </button>
      </div>
      <ol className="overflow-hidden rounded-lg border border-line bg-white">
        {weeks.map((w) => {
          const isOpen = open.has(w.week);
          return (
            <li key={w.week} className="border-b border-line last:border-b-0">
              <h3>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`week-${w.week}`}
                  id={`week-${w.week}-btn`}
                  onClick={() => toggle(w.week)}
                  className="grid w-full grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 px-5 py-4 text-left transition-colors hover:bg-paper sm:grid-cols-[6rem_1fr_auto] sm:px-6"
                >
                  <span className="tabular col-start-1 row-start-1 text-[12px] font-medium uppercase tracking-[0.06em] text-accent-ink sm:text-[12.5px]">
                    {weekLabel} {String(w.week).padStart(2, "0")}
                  </span>
                  <span className="col-start-1 row-start-2 text-[16px] font-medium leading-snug sm:col-start-2 sm:row-start-1">{w.title}</span>
                  <ChevronDown className={cn("col-start-2 row-span-2 row-start-1 h-4 w-4 text-fg-muted sm:col-start-3 sm:row-span-1 transition-transform duration-300 ease-out", isOpen && "rotate-180")} aria-hidden />
                </button>
              </h3>
              <div id={`week-${w.week}`} role="region" aria-labelledby={`week-${w.week}-btn`} className="acc-panel" data-open={isOpen}>
                <div>
                  <div className="grid gap-5 px-5 pb-6 sm:grid-cols-[6rem_1fr] sm:px-6">
                    <span className="hidden sm:block" />
                    <div className="grid gap-5 md:grid-cols-2">
                      <div>
                        <p className="text-[12px] font-medium uppercase tracking-[0.08em] text-fg-subtle">{t.goals}</p>
                        <ul className="mt-2.5 space-y-2">
                          {w.goals.map((g) => (
                            <li key={g} className="flex items-start gap-2.5 text-[14.5px] leading-snug text-fg-muted">
                              <span aria-hidden className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-fg-subtle" />
                              {g}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="text-[12px] font-medium uppercase tracking-[0.08em] text-fg-subtle">{t.deliverable}</p>
                        <p className="mt-2.5 rounded-md border border-line bg-paper px-3.5 py-3 text-[14.5px] leading-snug">{w.deliverable}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
