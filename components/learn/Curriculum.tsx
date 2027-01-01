import Link from "next/link";
import { ChevronDown, CircleCheck, FileDown, FileText, Link2, ListChecks, Lock, PencilRuler, PlayCircle } from "lucide-react";
import type { Locale } from "@/content/types";
import type { Dictionary } from "@/content/i18n/en";
import type { LessonKind, PortalCourse, PortalModule } from "@/lib/server/learning";
import { fmt } from "@/lib/locale";
import { longDate, money } from "@/lib/learn-format";
import { cn } from "@/lib/cn";

export const LESSON_ICON: Record<LessonKind, typeof PlayCircle> = {
  video: PlayCircle,
  text: FileText,
  download: FileDown,
  external: Link2,
  quiz: ListChecks,
  exercise: PencilRuler,
};

/**
 * The course's modules and lessons, with what is done, where the student
 * is and what is locked. Native details elements, so it works before (and
 * without) JavaScript.
 */
export function Curriculum({
  course,
  dict,
  locale,
  currentLessonId,
  variant,
  openModules,
  askHref,
}: {
  course: PortalCourse;
  dict: Dictionary;
  locale: Locale;
  currentLessonId?: string;
  variant: "page" | "sidebar";
  /** Modules shown expanded. */
  openModules: Set<string>;
  askHref?: string | null;
}) {
  const t = dict.learn.app.course;
  const types = dict.learn.lesson.types;
  const side = variant === "sidebar";
  return (
    <ol className={cn(side ? "divide-y divide-line" : "space-y-3")}>
      {course.modules.map((m, i) => (
        <li key={m.id} id={side ? undefined : `module-${m.slug}`} className={cn(!side && "overflow-hidden rounded-xl border border-line bg-white")}>
          <details open={openModules.has(m.id)} className="group">
            <summary className={cn("flex cursor-pointer list-none items-start gap-3 [&::-webkit-details-marker]:hidden", side ? "px-4 py-3.5 hover:bg-paper" : "px-5 py-4 hover:bg-paper/60 sm:px-6")}>
              <span className={cn("mt-[3px] tabular text-[12.5px] font-semibold", m.state === "open" ? "text-accent-ink" : "text-fg-subtle")}>{String(i + 1).padStart(2, "0")}</span>
              <span className="min-w-0 flex-1">
                <span className={cn("block font-semibold", side ? "text-[14.5px] leading-snug" : "text-[16px]")}>{m.title}</span>
                <ModuleMeta m={m} t={t} locale={locale} currency={course.currency} staff={course.staff} />
              </span>
              <ChevronDown className="mt-1 h-4 w-4 shrink-0 text-fg-subtle transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            {!side && m.summary ? <p className="-mt-1 px-5 pb-3 pl-[3.25rem] text-[14px] leading-relaxed text-fg-muted sm:px-6 sm:pl-[3.5rem]">{m.summary}</p> : null}
            {m.lessons.length ? (
              <ul className={cn(side ? "pb-2" : "border-t border-line")}>
                {m.lessons.map((l) => {
                  const Icon = l.completed ? CircleCheck : l.open ? LESSON_ICON[l.type] : Lock;
                  const current = l.id === currentLessonId;
                  const inner = (
                    <>
                      <Icon className={cn("mt-[2px] h-4 w-4 shrink-0", l.completed ? "text-accent-ink" : l.open ? "text-fg-muted" : "text-fg-subtle")} aria-hidden />
                      <span className="min-w-0 flex-1">
                        <span className={cn("block leading-snug", side ? "text-[14px]" : "text-[15px]", !l.open && "text-fg-muted", current && "font-semibold")}>{l.title}</span>
                        <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[12.5px] text-fg-subtle">
                          <span>{types[l.type]}</span>
                          {l.minutes ? <span className="tabular">{fmt(dict.learn.app.dashboard.minutes, { n: l.minutes })}</span> : null}
                          {l.preview && !m.unlocked && l.open ? <span className="rounded bg-accent-wash px-1.5 font-medium text-accent-ink">{t.preview}</span> : null}
                          {l.draft ? <span className="rounded bg-warning/15 px-1.5 font-medium text-[#7a5410]">{t.draft}</span> : null}
                        </span>
                      </span>
                      <span className="sr-only">{l.completed ? dict.learn.lesson.completed : l.open ? "" : dict.learn.dashboard.locked}</span>
                    </>
                  );
                  const row = cn("flex items-start gap-3", side ? "px-4 py-2.5 pl-[2.6rem]" : "px-5 py-3 pl-[3.25rem] sm:px-6 sm:pl-[3.5rem]");
                  return (
                    <li key={l.id} className={cn(!side && "border-t border-line first:border-t-0")}>
                      {l.open ? (
                        <Link
                          href={`/learn/${course.slug}/${m.slug}/${l.slug}`}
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
                })}
              </ul>
            ) : (
              <p className={cn("text-[13.5px] text-fg-muted", side ? "px-4 pb-3 pl-[2.6rem]" : "border-t border-line px-5 py-3 pl-[3.25rem] sm:px-6 sm:pl-[3.5rem]")}>{t.empty}</p>
            )}
            {!side && m.state === "locked" && askHref ? (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line bg-paper/60 px-5 py-3 pl-[3.25rem] text-[13.5px] sm:px-6 sm:pl-[3.5rem]">
                <span className="text-fg-muted">{t.lockedLessons}</span>
                <a href={askHref} target="_blank" rel="noopener noreferrer" className="font-medium text-accent-ink underline-offset-4 hover:underline">
                  {t.askAccess}
                </a>
              </div>
            ) : null}
          </details>
        </li>
      ))}
    </ol>
  );
}

function ModuleMeta({ m, t, locale, currency, staff }: { m: PortalModule; t: Dictionary["learn"]["app"]["course"]; locale: Locale; currency: string; staff: boolean }) {
  const bits: { text: string; tone?: "accent" | "warn" | "muted" }[] = [];
  if (m.state === "open") bits.push({ text: m.total && m.completed === m.total ? t.moduleDone : fmt(t.moduleProgress, { a: m.completed, b: m.total }), tone: m.total && m.completed === m.total ? "accent" : undefined });
  if (m.free) bits.push({ text: t.free, tone: "accent" });
  if (m.state === "scheduled" && m.releaseOn) bits.push({ text: fmt(t.opensOn, { date: longDate(m.releaseOn, locale) }), tone: "warn" });
  if (staff && m.releaseOn && m.releaseOn > new Date().toISOString().slice(0, 10)) bits.push({ text: fmt(t.staffOpensOn, { date: longDate(m.releaseOn, locale) }), tone: "warn" });
  if (m.state === "locked") {
    bits.push({ text: t.notIncluded, tone: "muted" });
    if (m.priceMinor) bits.push({ text: money(m.priceMinor, currency) });
  }
  if (m.draft) bits.push({ text: t.draft, tone: "warn" });
  if (m.state !== "open") bits.push({ text: m.lessons.length === 1 ? t.oneLesson : fmt(t.lessons, { n: m.lessons.length }), tone: "muted" });
  return (
    <span className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12.5px]">
      {bits.map((b) => (
        <span key={b.text} className={cn("tabular", b.tone === "accent" ? "font-medium text-accent-ink" : b.tone === "warn" ? "font-medium text-[#7a5410]" : b.tone === "muted" ? "text-fg-subtle" : "text-fg-muted")}>
          {b.text}
        </span>
      ))}
    </span>
  );
}
