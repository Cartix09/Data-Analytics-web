"use client";

import { useMemo, useState } from "react";
import type { Course } from "@/content/types";
import type { Dictionary } from "@/content/i18n/en";
import { Button } from "@/components/ui/Button";
import { CourseCard } from "./CourseCard";
import { cn } from "@/lib/cn";
import { fmt } from "@/lib/locale";

type Filter = "all" | "beginner" | "intermediate" | "cohort" | "selfPaced" | "forTeams";

const FILTERS: Filter[] = ["all", "beginner", "intermediate", "cohort", "selfPaced", "forTeams"];

function matches(c: Course, f: Filter) {
  switch (f) {
    case "beginner":
      return c.level === "Beginner";
    case "intermediate":
      return c.level === "Intermediate";
    case "cohort":
      return c.format === "Cohort";
    case "selfPaced":
      return c.format === "Self-paced";
    case "forTeams":
      return c.audience === "B2B";
    default:
      return true;
  }
}

interface Props {
  courses: Course[];
  t: Dictionary["courseFilters"];
  card: Dictionary["courseCard"];
  filterLabel: string;
  countLabel: string;
  bookingHref: string;
}

export function CourseGrid({ courses, t, card, filterLabel, countLabel, bookingHref }: Props) {
  const [filter, setFilter] = useState<Filter>("all");
  const visible = useMemo(() => courses.filter((c) => matches(c, filter)), [courses, filter]);
  const available = useMemo(() => new Set(FILTERS.filter((f) => courses.some((c) => matches(c, f)))), [courses]);

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div role="group" aria-label={filterLabel} className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
          {FILTERS.filter((f) => available.has(f)).map((f) => {
            const on = f === filter;
            return (
              <button
                key={f}
                type="button"
                aria-pressed={on}
                onClick={() => setFilter(f)}
                className={cn(
                  "press h-9 shrink-0 rounded-full border px-4 text-[13.5px] font-medium transition-colors duration-150",
                  on ? "border-ink bg-ink text-fg-inverse" : "border-line-strong bg-white text-fg hover:border-fg/40"
                )}
              >
                {t[f]}
              </button>
            );
          })}
        </div>
        <p className="tabular text-[13.5px] text-fg-muted" aria-live="polite">
          {fmt(countLabel, { n: visible.length })}
        </p>
      </div>

      {visible.length ? (
        <ul className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((c) => (
            <li key={c.slug} className="subgrid-card [--rows:5]">
              <CourseCard course={c} t={card} className="row-span-5 grid-rows-subgrid" />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-8 rounded-lg border border-dashed border-line-strong bg-white p-8">
          <p className="text-title">{t.emptyTitle}</p>
          <p className="mt-2 max-w-xl text-fg-muted">{t.emptyBody}</p>
          <Button href={bookingHref} className="mt-6" arrow>
            {t.emptyCta}
          </Button>
        </div>
      )}
    </div>
  );
}
