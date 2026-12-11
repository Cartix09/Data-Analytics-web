import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import type { Course } from "@/content/types";
import type { Dictionary } from "@/content/i18n/en";
import { Chip } from "@/components/ui/Chip";
import { cn } from "@/lib/cn";

/**
 * Course card on five shared subgrid rows (status, title, promise, facts,
 * link), so a long Azerbaijani title never pushes one card's rows out of
 * line with its neighbours. Heights come from content, nothing is clipped.
 */
export function CourseCard({ course, t, className }: { course: Course; t: Dictionary["courseCard"]; className?: string }) {
  return (
    <Link
      href={`/courses/${course.slug}`}
      className={cn(
        "lift subgrid-card group rounded-lg border border-line bg-white p-6 hover:border-line-strong sm:p-7 [--rows:5]",
        className
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Chip tone={course.available ? "success" : "muted"}>
          <span aria-hidden className={cn("h-1.5 w-1.5 rounded-full", course.available ? "bg-success" : "bg-fg-subtle")} />
          {course.available ? t.enrolling : t.comingSoon}
        </Chip>
        <Chip>{t.format[course.format]}</Chip>
        <Chip>{t.level[course.level]}</Chip>
      </div>
      <h3 className="mt-6 text-title-lg">{course.title}</h3>
      <p className="mt-3 text-[15px] leading-relaxed text-fg-muted">{course.outcome}</p>
      <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-4 text-[13.5px] text-fg-muted">
        <span className="inline-flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5" aria-hidden />
          {course.durationLabel}
        </span>
        <span className="min-w-0 max-w-full truncate">{course.topics.slice(0, 3).join(" · ")}</span>
      </div>
      <span className="mt-6 inline-flex items-center gap-1.5 text-[14.5px] font-medium text-accent-ink">
        {course.available ? t.viewCourse : t.joinWaitlist}
        <ArrowRight className="nudge-x h-4 w-4" aria-hidden />
      </span>
    </Link>
  );
}
