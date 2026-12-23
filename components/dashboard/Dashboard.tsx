"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ChevronDown, Info, TrendingDown, TrendingUp } from "lucide-react";
import { LineChart } from "@/components/charts/LineChart";
import { useTweenedArray } from "@/components/charts/useTween";
import {
  PERIODS,
  REGIONS,
  SCENARIOS,
  axisLabel,
  formatDelta,
  formatValue,
  getView,
  pointLabel,
  type Period,
  type Region,
  type Scenario,
} from "@/lib/demo-data";
import type { Dictionary } from "@/content/i18n/en";
import type { Locale } from "@/content/types";
import { cn } from "@/lib/cn";

interface Props {
  t: Dictionary["dashboard"];
  common: Pick<Dictionary["common"], "illustrative" | "illustrativeNote" | "showTable" | "hideTable">;
  locale: Locale;
  /** Hero variant hides the table toggle and uses a shorter chart. */
  variant?: "hero" | "full";
  /** Controlled view. When set, the parent owns the scenario (and usually hides the switcher). */
  scenario?: Scenario;
  /** Views offered in the scenario switcher; false hides the switcher. */
  scenarios?: Scenario[] | false;
  /** Window title override, e.g. the department name. */
  title?: string;
  className?: string;
}

const SERIES_STYLE = {
  actual: { color: "var(--data-1)", dash: undefined as string | undefined },
  plan: { color: "var(--data-3)", dash: "6 4" },
  priorYear: { color: "var(--data-2)", dash: "2 4" },
};

export function Dashboard({ t, common, locale, variant = "hero", scenario: controlled, scenarios = SCENARIOS, title, className }: Props) {
  const [own, setScenario] = useState<Scenario>("sales");
  const scenario = controlled ?? own;
  const [period, setPeriod] = useState<Period>("12m");
  const [region, setRegion] = useState<Region>("all");
  const [tableOpen, setTableOpen] = useState(false);
  const hintId = useId();
  const tableId = useId();

  const view = useMemo(() => getView(scenario, period, region), [scenario, period, region]);

  const target = useMemo<[number, number]>(() => {
    const all = [...view.actual, ...view.plan, ...view.priorYear];
    const min = Math.min(...all);
    const max = Math.max(...all);
    const pad = (max - min) * 0.18 || max * 0.1;
    return [Math.max(0, min - pad), max + pad * 0.5];
  }, [view]);

  // One tween for everything that moves: 3 x 12 line points, the y domain,
  // 5 bars and 4 KPI values.
  const flat = useMemo(
    () => [...view.actual, ...view.plan, ...view.priorYear, target[0], target[1], ...view.bars, ...view.kpis.map((k) => k.value)],
    [view, target]
  );
  // Filters (period, region) keep the measure, so values glide. A new view is a
  // different measure: values jump and the panels cross-fade instead.
  const tw = useTweenedArray(flat, 560, scenario);
  const kpiRef = useRef<HTMLDivElement>(null);
  const chartsRef = useRef<HTMLDivElement>(null);
  const shownScenario = useRef(scenario);
  useEffect(() => {
    if (shownScenario.current === scenario) return;
    shownScenario.current = scenario;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const frames = reduce
      ? [{ opacity: 0.4 }, { opacity: 1 }]
      : [{ opacity: 0.001, transform: "translate3d(0, 6px, 0)" }, { opacity: 1, transform: "none" }];
    const options: KeyframeAnimationOptions = { duration: reduce ? 160 : 280, easing: "cubic-bezier(0.23, 1, 0.32, 1)", fill: "backwards" };
    kpiRef.current?.animate(frames, options);
    chartsRef.current?.animate(frames, { ...options, delay: reduce ? 0 : 40 });
  }, [scenario]);
  const actual = tw.slice(0, 12);
  const plan = tw.slice(12, 24);
  const prior = tw.slice(24, 36);
  const domain: [number, number] = [tw[36], tw[37]];
  const bars = tw.slice(38, 43);
  const kpiValues = tw.slice(43, 47);

  const fmt = (v: number, unit = view.trendUnit) => formatValue(v, unit, locale, { compact: true, daysLabel: t.days });
  const fmtAxis = (v: number) => formatValue(v, view.trendUnit, locale, { compact: true });

  const series = [
    { key: "actual", label: t.series.actual, values: actual, color: SERIES_STYLE.actual.color, area: true },
    { key: "plan", label: t.series.plan, values: plan, color: SERIES_STYLE.plan.color, dashed: true },
    { key: "priorYear", label: t.series.priorYear, values: prior, color: SERIES_STYLE.priorYear.color, dashed: true },
  ];
  const pointLabels = view.labels.map((l) => pointLabel(l, period, locale));
  const axisLabels = view.labels.map((l) => axisLabel(l, locale));
  const barMax = view.barUnit === "percent" ? 100 : Math.max(...view.bars);
  const categories = t.categories[scenario];

  return (
    <section
      aria-label={t.ariaLabel}
      className={cn("dash relative overflow-hidden rounded-xl border border-white/10 bg-ink-2 text-fg-inverse shadow-panel", className)}
    >
      {/* Title bar */}
      <header className="flex items-start justify-between gap-3 border-b border-white/[0.07] px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <p className="text-[13px] font-semibold tracking-[-0.01em]">{title ?? t.windowTitle}</p>
          <p className="mt-0.5 text-pretty text-[12px] leading-snug text-fg-inverse-muted">
            {t.periodsLong[period]} · {t.regions[region]} · {t.vsPrior}
          </p>
        </div>
        <span
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 px-2.5 py-1 text-[11px] font-medium text-fg-inverse-muted"
          title={common.illustrativeNote}
        >
          <Info className="h-3 w-3" aria-hidden />
          {common.illustrative}
          <span className="sr-only">. {common.illustrativeNote}</span>
        </span>
      </header>

      {/* Filters: one row above the charts */}
      <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.07] px-4 py-3 sm:px-5">
        {scenarios ? (
          <Segmented
            label={t.scenarioLabel}
            value={scenario}
            onChange={setScenario}
            options={scenarios.map((s) => ({ value: s, label: t.scenarios[s] }))}
            className="w-full sm:w-auto sm:min-w-[15rem]"
          />
        ) : null}
        <Segmented
          label={t.periodLabel}
          value={period}
          onChange={setPeriod}
          options={PERIODS.map((p) => ({ value: p, label: t.periods[p], title: t.periodsLong[p] }))}
          className="min-w-[7.5rem] flex-none"
        />
        <label className="relative min-w-[10.5rem] flex-1 sm:ml-auto sm:flex-none">
          <span className="sr-only">{t.regionLabel}</span>
          <select
            value={region}
            onChange={(e) => setRegion(e.target.value as Region)}
            className="h-9 w-full appearance-none rounded-md border border-white/10 bg-white/[0.04] pl-3 pr-8 text-base text-fg-inverse outline-none transition-colors hover:border-white/20 focus-visible:border-accent sm:w-auto sm:text-[13px]"
          >
            {REGIONS.map((r) => (
              <option key={r} value={r} className="bg-ink-2 text-fg-inverse">
                {t.regionLabel}: {t.regions[r]}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-inverse-muted" aria-hidden />
        </label>
      </div>

      {/* KPIs: label, value and delta rows line up across tiles (subgrid). */}
      <div ref={kpiRef} className="dash-kpis grid grid-cols-2 gap-px bg-white/[0.07]">
        {view.kpis.map((k, i) => {
          const good = k.lowerIsBetter ? k.delta <= 0 : k.delta >= 0;
          const Icon = k.delta >= 0 ? TrendingUp : TrendingDown;
          return (
            <div key={`${scenario}-${k.key}`} className="subgrid-card bg-ink-2 px-4 py-3.5 sm:px-5" style={{ ["--rows" as string]: 3 }}>
              <p className="text-[12px] leading-4 text-fg-inverse-muted">{t.kpis[k.key]}</p>
              <p className="tabular mt-1.5 text-[20px] font-semibold leading-7 tracking-[-0.02em] sm:text-[22px]">
                {fmt(k.unit === "count" ? Math.round(kpiValues[i]) : kpiValues[i], k.unit)}
              </p>
              <p className={cn("mt-1 inline-flex items-center gap-1 text-[11.5px] leading-4", good ? "text-[#5fd08f]" : "text-[#f2867f]")}>
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />
                <span className="tabular font-medium">{formatDelta(k.delta, k.deltaIsPoints, locale, t.pp)}</span>
                <span className="sr-only">{t.vsPrior}</span>
              </p>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div ref={chartsRef} className="dash-charts grid gap-6 px-4 pb-4 pt-5 sm:px-5">
        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
            <p className="text-[13px] font-medium">
              {t.charts.trend} <span className="text-fg-inverse-muted">· {t.kpis[view.kpis[0].key]}, {t.granularity[period]}</span>
            </p>
            <ul className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[11.5px] text-fg-inverse-muted" aria-label={t.legend}>
              {series.map((s) => (
                <li key={s.key} className="inline-flex items-center gap-1.5">
                  <svg width="16" height="4" aria-hidden>
                    <line x1="0" x2="16" y1="2" y2="2" style={{ stroke: s.color }} strokeWidth="2" strokeDasharray={SERIES_STYLE[s.key as keyof typeof SERIES_STYLE].dash} />
                  </svg>
                  {s.label}
                </li>
              ))}
            </ul>
          </div>
          <LineChart
            series={series}
            axisLabels={axisLabels}
            pointLabels={pointLabels}
            domain={domain}
            targetDomain={target}
            format={(v) => fmt(v)}
            formatAxis={fmtAxis}
            ariaLabel={`${t.charts.trend}: ${t.kpis[view.kpis[0].key]}, ${t.periodsLong[period]}`}
            describedBy={hintId}
            height={variant === "hero" ? 196 : 236}
          />
        </div>

        <div className="min-w-0">
          <p className="mb-3 text-[13px] font-medium">{t.charts.byCategory}</p>
          <ul className="space-y-3.5">
            {categories.map((c, i) => {
              const pct = Math.max(0, Math.min(100, (view.bars[i] / barMax) * 100));
              return (
                <li key={c} className="text-[12px]">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="truncate text-fg-inverse-muted">{c}</span>
                    <span className="tabular shrink-0 font-medium">{fmt(bars[i], view.barUnit)}</span>
                  </div>
                  <span className="relative mt-1.5 block h-2 overflow-hidden rounded-[3px] bg-white/[0.06]">
                    <span
                      className="absolute inset-0 rounded-[3px] transition-[clip-path] duration-500 ease-out"
                      style={{ background: "var(--data-1)", clipPath: `inset(0 ${(100 - pct).toFixed(2)}% 0 0 round 0 3px 3px 0)` }}
                    />
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] px-4 py-3 text-[11.5px] text-fg-inverse-muted sm:px-5">
        <p id={hintId} className="min-w-0 flex-1">
          {t.hint}
        </p>
        {variant === "full" ? (
          <button
            type="button"
            onClick={() => setTableOpen((v) => !v)}
            aria-expanded={tableOpen}
            aria-controls={tableId}
            className="press inline-flex h-8 items-center rounded-md border border-white/10 px-3 text-[12px] font-medium text-fg-inverse transition-colors hover:border-white/25"
          >
            {tableOpen ? common.hideTable : common.showTable}
          </button>
        ) : null}
      </footer>

      {/* Table view: always present for screen readers, visible on demand. */}
      <div id={tableId} className={variant === "full" ? "acc-panel" : "sr-only"} data-open={tableOpen}>
        <div>
          <div
            className={variant === "full" ? "overflow-x-auto border-t border-white/[0.07] px-4 pb-4 pt-3 sm:px-5" : undefined}
            {...(variant === "full" ? { tabIndex: 0, role: "region", "aria-label": t.tableCaption } : {})}
          >
            <table className="tabular w-full min-w-[22rem] text-left text-[12px]">
              <caption className="pb-2 text-left text-[12px] text-fg-inverse-muted">
                {t.tableCaption}: {t.kpis[view.kpis[0].key]}, {t.periodsLong[period]}, {t.regions[region]}
              </caption>
              <thead>
                <tr className="text-fg-inverse-muted">
                  <th scope="col" className="py-1.5 pr-3 font-medium">
                    {t.period}
                  </th>
                  <th scope="col" className="py-1.5 pr-3 text-right font-medium">
                    {t.series.actual}
                  </th>
                  <th scope="col" className="py-1.5 pr-3 text-right font-medium">
                    {t.series.plan}
                  </th>
                  <th scope="col" className="py-1.5 text-right font-medium">
                    {t.series.priorYear}
                  </th>
                </tr>
              </thead>
              <tbody>
                {view.actual.map((v, i) => (
                  <tr key={i} className="border-t border-white/[0.06]">
                    <th scope="row" className="py-1.5 pr-3 font-normal text-fg-inverse-muted">
                      {pointLabels[i]}
                    </th>
                    <td className="py-1.5 pr-3 text-right">{fmt(v)}</td>
                    <td className="py-1.5 pr-3 text-right">{fmt(view.plan[i])}</td>
                    <td className="py-1.5 text-right">{fmt(view.priorYear[i])}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- */

interface SegmentedProps<T extends string> {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; title?: string }[];
  className?: string;
}

/** Radio group with a sliding thumb. Equal-width columns, so no measuring. */
function Segmented<T extends string>({ label, value, onChange, options, className }: SegmentedProps<T>) {
  const idx = Math.max(0, options.findIndex((o) => o.value === value));
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKey = (e: React.KeyboardEvent, i: number) => {
    let next = i;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (i + 1) % options.length;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (i - 1 + options.length) % options.length;
    else return;
    e.preventDefault();
    onChange(options[next].value);
    refs.current[next]?.focus();
  };

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn("relative grid h-9 rounded-md border border-white/10 bg-white/[0.03] p-[3px]", className)}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      <span
        aria-hidden
        className="absolute bottom-[3px] left-[3px] top-[3px] rounded-[5px] bg-white/[0.11] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)] transition-transform duration-[240ms] ease-out"
        style={{ width: `calc((100% - 6px) / ${options.length})`, transform: `translateX(${idx * 100}%)` }}
      />
      {options.map((o, i) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            title={o.title}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => onKey(e, i)}
            className={cn(
              "relative z-[1] truncate rounded-[5px] px-2.5 text-[12.5px] font-medium transition-colors duration-200",
              on ? "text-fg-inverse" : "text-fg-inverse-muted hover:text-fg-inverse"
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
