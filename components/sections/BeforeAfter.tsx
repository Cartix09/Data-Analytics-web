import { ArrowRight, Check, Clock } from "lucide-react";
import type { Dictionary } from "@/content/i18n/en";
import { Reveal } from "@/components/motion/Reveal";

/**
 * Manual report vs automated model. Steps line up row by row across the two
 * columns (shared grid rows), so the comparison reads straight across.
 */
export function BeforeAfter({ t }: { t: Dictionary["beforeAfter"] }) {
  const rows = Math.max(t.beforeSteps.length, t.afterSteps.length);
  return (
    <Reveal className="overflow-hidden rounded-xl border border-line bg-white shadow-card">
      <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-3.5 sm:px-7">
        <p className="text-[13.5px] font-semibold">{t.label}</p>
        <p className="text-[12px] text-fg-subtle">{t.note}</p>
      </div>
      <div className="grid md:grid-cols-[1fr_auto_1fr]" style={{ gridTemplateRows: `auto repeat(${rows}, auto) auto` }}>
        {/* Before */}
        <div className="grid grid-rows-subgrid md:col-start-1 md:row-start-1" style={{ gridRow: `span ${rows + 2}` }}>
          <div className="px-5 pb-3 pt-6 sm:px-7">
            <p className="kicker text-fg-subtle">{t.before}</p>
            <p className="mt-2 text-title">{t.beforeTitle}</p>
          </div>
          {t.beforeSteps.map((s) => (
            <div key={s.t} className="flex items-start justify-between gap-4 border-t border-dashed border-line px-5 py-3.5 sm:px-7">
              <span className="flex items-start gap-3 text-[14.5px] text-fg-muted">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden />
                {s.t}
              </span>
              {s.v ? <span className="tabular shrink-0 text-[13.5px] font-medium text-fg">{s.v}</span> : null}
            </div>
          ))}
          <div className="mt-auto flex items-center justify-between border-t border-line bg-paper px-5 py-4 sm:px-7">
            <span className="text-[15px] font-semibold">{t.beforeTotal}</span>
          </div>
        </div>

        <div aria-hidden className="hidden items-center justify-center border-x border-line bg-paper px-3 md:col-start-2 md:row-span-full md:flex">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line-strong bg-white">
            <ArrowRight className="h-4 w-4 text-fg-muted" />
          </span>
        </div>

        {/* After */}
        <div className="grid grid-rows-subgrid border-t border-line md:col-start-3 md:row-start-1 md:border-t-0" style={{ gridRow: `span ${rows + 2}` }}>
          <div className="px-5 pb-3 pt-6 sm:px-7">
            <p className="kicker text-accent-ink">{t.after}</p>
            <p className="mt-2 text-title">{t.afterTitle}</p>
          </div>
          {t.afterSteps.map((s) => (
            <div key={s.t} className="flex items-start justify-between gap-4 border-t border-dashed border-line px-5 py-3.5 sm:px-7">
              <span className="flex items-start gap-3 text-[14.5px] text-fg">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent-ink" aria-hidden />
                {s.t}
              </span>
              <span className="tabular shrink-0 rounded-sm bg-accent-wash px-1.5 py-0.5 text-[12.5px] font-medium text-accent-ink">{s.v}</span>
            </div>
          ))}
          <div className="mt-auto flex items-center justify-between border-t border-line bg-accent-wash/60 px-5 py-4 sm:px-7">
            <span className="text-[15px] font-semibold text-accent-ink">{t.afterTotal}</span>
          </div>
        </div>
      </div>
    </Reveal>
  );
}
