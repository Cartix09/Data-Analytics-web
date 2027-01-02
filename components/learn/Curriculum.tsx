import { ChevronDown } from "lucide-react";
import type { Locale } from "@/content/types";
import type { Dictionary } from "@/content/i18n/en";
import type { PortalCourse, PortalModule } from "@/lib/server/learning";
import { fmt } from "@/lib/locale";
import { longDate, money } from "@/lib/learn-format";
import { cn } from "@/lib/cn";
import { compactLesson, CurriculumRow, type CompactLesson, type RowLabels } from "./CurriculumRow";
import { DeferredLessons } from "./DeferredLessons";

export { LESSON_ICON } from "./CurriculumRow";

// One compact list per module, so the sidebar and the phone tab share it in the page data.
const compactRows = new WeakMap<PortalModule, CompactLesson[]>();
const rowsOf = (m: PortalModule) => {
  let rows = compactRows.get(m);
  if (!rows) compactRows.set(m, (rows = m.lessons.map(compactLesson)));
  return rows;
};
const labelCache = new WeakMap<Dictionary, RowLabels>();
const rowLabels = (dict: Dictionary): RowLabels => {
  let l = labelCache.get(dict);
  if (!l)
    labelCache.set(
      dict,
      (l = { types: dict.learn.lesson.types, minutes: dict.learn.app.dashboard.minutes, preview: dict.learn.app.course.preview, draft: dict.learn.app.course.draft, completed: dict.learn.lesson.completed, locked: dict.learn.dashboard.locked })
    );
  return l;
};

/**
 * The course's modules and lessons, with what is done, where the student
 * is and what is locked. Native details elements; the expanded modules
 * are rendered on the server, and a collapsed module builds its lesson rows
 * when it is opened (see DeferredLessons).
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
  const labels = rowLabels(dict);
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
              openModules.has(m.id) ? (
                <ul className={cn(side ? "pb-2" : "border-t border-line")}>
                  {m.lessons.map((l) => (
                    <CurriculumRow key={l.id} l={l} href={`/learn/${course.slug}/${m.slug}/${l.slug}`} side={side} current={l.id === currentLessonId} moduleUnlocked={m.unlocked} labels={labels} />
                  ))}
                </ul>
              ) : (
                <DeferredLessons lessons={rowsOf(m)} courseSlug={course.slug} moduleSlug={m.slug} moduleUnlocked={m.unlocked} side={side} labels={labels} currentLessonId={currentLessonId} />
              )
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
