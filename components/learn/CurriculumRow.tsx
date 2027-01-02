import Link from "@/components/ui/DynamicLink";
import { CircleCheck, FileDown, FileText, Link2, ListChecks, Lock, PencilRuler, PlayCircle } from "lucide-react";
import type { LessonKind, PortalLesson } from "@/lib/server/learning";
import { fmt } from "@/lib/locale";
import { cn } from "@/lib/cn";

export const LESSON_ICON: Record<LessonKind, typeof PlayCircle> = {
  video: PlayCircle,
  text: FileText,
  download: FileDown,
  external: Link2,
  quiz: ListChecks,
  exercise: PencilRuler,
};

/** What a curriculum row shows of a lesson. */
export type CompactLesson = Pick<PortalLesson, "id" | "slug" | "title" | "type" | "minutes" | "completed" | "open" | "preview" | "draft">;
export const compactLesson = (l: PortalLesson): CompactLesson => ({ id: l.id, slug: l.slug, title: l.title, type: l.type, minutes: l.minutes, completed: l.completed, open: l.open, preview: l.preview, draft: l.draft });

export interface RowLabels {
  types: Record<LessonKind, string>;
  /** Template with {n}. */
  minutes: string;
  preview: string;
  draft: string;
  completed: string;
  locked: string;
}

/**
 * One lesson in the course content. Shared by the server-rendered list and
 * the rows a collapsed module adds when it is opened, so both look the same.
 * Links do not prefetch: a course can list hundreds of lessons, and each
 * prefetch would be a request to the Worker.
 */
export function CurriculumRow({ l, href, side, current, moduleUnlocked, labels }: { l: CompactLesson; href: string; side: boolean; current: boolean; moduleUnlocked: boolean; labels: RowLabels }) {
  const Icon = l.completed ? CircleCheck : l.open ? LESSON_ICON[l.type] : Lock;
  const inner = (
    <>
      <Icon className={cn("mt-[2px] h-4 w-4 shrink-0", l.completed ? "text-accent-ink" : l.open ? "text-fg-muted" : "text-fg-subtle")} aria-hidden />
      <span className="min-w-0 flex-1">
        <span className={cn("block leading-snug", side ? "text-[14px]" : "text-[15px]", !l.open && "text-fg-muted", current && "font-semibold")}>{l.title}</span>
        <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[12.5px] text-fg-subtle">
          <span>{labels.types[l.type]}</span>
          {l.minutes ? <span className="tabular">{fmt(labels.minutes, { n: l.minutes })}</span> : null}
          {l.preview && !moduleUnlocked && l.open ? <span className="rounded bg-accent-wash px-1.5 font-medium text-accent-ink">{labels.preview}</span> : null}
          {l.draft ? <span className="rounded bg-warning/15 px-1.5 font-medium text-[#7a5410]">{labels.draft}</span> : null}
        </span>
      </span>
      <span className="sr-only">{l.completed ? labels.completed : l.open ? "" : labels.locked}</span>
    </>
  );
  const row = cn("flex items-start gap-3", side ? "px-4 py-2.5 pl-[2.6rem]" : "px-5 py-3 pl-[3.25rem] sm:px-6 sm:pl-[3.5rem]");
  return (
    <li className={cn(!side && "border-t border-line first:border-t-0")}>
      {l.open ? (
        <Link
          href={href}
          prefetch={false}
          aria-current={current ? "page" : undefined}
          className={cn(row, "relative transition-colors hover:bg-paper", current && "bg-accent-wash/70 before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:bg-accent-ink")}
        >
          {inner}
        </Link>
      ) : (
        <div className={row}>{inner}</div>
      )}
    </li>
  );
}
