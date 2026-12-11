import type { Dictionary } from "@/content/i18n/en";
import type { ServiceIcon } from "@/content/types";
import { cn } from "@/lib/cn";

type T = Dictionary["serviceVisual"];

/**
 * Small, decorative pictures of what each service produces: a KPI strip,
 * an automated pipeline, budget against actual, stock within a target band,
 * a star schema and a training track. Plain HTML and SVG, no client
 * JavaScript; the card's own text carries the meaning, so these are hidden
 * from assistive technology. Flow lines move only while the card is hovered.
 */
export function ServiceVisual({ kind, t, className }: { kind: ServiceIcon; t: T; className?: string }) {
  return (
    <div aria-hidden className={cn("svc-visual relative h-[124px] overflow-hidden rounded-md border border-line bg-paper", className)}>
      {kind === "chart" ? <Dashboards t={t} /> : null}
      {kind === "gear" ? <Automation t={t} /> : null}
      {kind === "finance" ? <Finance t={t} /> : null}
      {kind === "supply" ? <Supply t={t} /> : null}
      {kind === "search" ? <Schema t={t} /> : null}
      {kind === "team" ? <Track t={t} /> : null}
    </div>
  );
}

const label = "text-[10px] font-medium leading-none text-fg-muted";

const SPARKS = ["M0 14 L10 11 L20 12 L30 7 L40 8 L50 3", "M0 9 L10 10 L20 6 L30 8 L40 5 L50 6", "M0 12 L10 8 L20 9 L30 9 L40 5 L50 4"];
const STROKES = ["stroke-data-1", "stroke-data-2", "stroke-data-3"];

function Dashboards({ t }: { t: T }) {
  const bars = [38, 52, 44, 61, 57, 70, 64, 78, 72, 86];
  return (
    <div className="flex h-full flex-col gap-2 p-3">
      <div className="grid grid-cols-3 gap-1.5">
        {t.kpis.map((k, i) => (
          <div key={k} className="min-w-0 rounded-sm border border-line bg-white px-2 pb-1.5 pt-2">
            <p className={cn(label, "truncate")}>{k}</p>
            <svg viewBox="0 0 50 16" className="mt-1.5 h-3.5 w-full" preserveAspectRatio="none">
              <path d={SPARKS[i]} fill="none" strokeWidth={1.6} vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" className={STROKES[i]} />
            </svg>
          </div>
        ))}
      </div>
      <div className="flex min-h-0 flex-1 items-end gap-[3px] rounded-sm border border-line bg-white px-2 pt-2">
        {bars.map((h, i) => (
          <span key={i} className="svc-bar flex-1 rounded-t-[2px] bg-data-1/80" style={{ height: `${h}%`, ["--i" as string]: i }} />
        ))}
      </div>
    </div>
  );
}

function Automation({ t }: { t: T }) {
  return (
    <div className="flex h-full items-center justify-between gap-1 px-3">
      <div className="flex flex-col items-center gap-1.5">
        <div className="relative h-11 w-9">
          {[0, 1, 2].map((i) => (
            <span key={i} className="absolute h-8 w-7 rounded-[3px] border border-line-strong bg-white" style={{ left: i * 3, top: i * 3 }} />
          ))}
        </div>
        <span className={label}>{t.sources}</span>
      </div>
      <Flow />
      <div className="flex flex-col items-center gap-1.5">
        <span className="relative inline-flex h-11 w-11 items-center justify-center rounded-md border border-accent-ink/40 bg-accent-wash">
          <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-accent-ink" strokeWidth={1.6}>
            <ellipse cx="12" cy="6" rx="7" ry="2.6" />
            <path d="M5 6v6c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6V6M5 12v6c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6v-6" />
          </svg>
          <span className="tabular absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full border border-line bg-white px-1.5 py-[2px] text-[9px] font-semibold leading-none text-fg">
            {t.schedule}
          </span>
        </span>
        <span className={label}>{t.model}</span>
      </div>
      <Flow />
      <div className="flex flex-col items-center gap-1.5">
        <span className="flex h-11 w-9 flex-col justify-end gap-[3px] rounded-[3px] border border-line-strong bg-white p-1.5">
          <span className="flex h-full items-end gap-[2px]">
            {[45, 70, 55, 90].map((h, i) => (
              <span key={i} className="flex-1 rounded-t-[1px] bg-data-1" style={{ height: `${h}%` }} />
            ))}
          </span>
        </span>
        <span className={label}>{t.report}</span>
      </div>
    </div>
  );
}

function Flow() {
  return (
    <svg viewBox="0 0 40 8" className="h-2 min-w-[18px] flex-1 overflow-visible" preserveAspectRatio="none">
      <line x1="0" y1="4" x2="36" y2="4" className="svc-flow stroke-accent-ink/60" strokeWidth={1.5} strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
      <path d="M34 1 L39 4 L34 7" fill="none" className="stroke-accent-ink/60" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Finance({ t }: { t: T }) {
  const pairs: [number, number][] = [
    [62, 58],
    [66, 70],
    [70, 64],
    [72, 79],
    [76, 71],
    [80, 84],
  ];
  return (
    <div className="flex h-full flex-col p-3">
      <div className="flex items-center gap-3">
        <span className={cn(label, "inline-flex items-center gap-1.5")}>
          <span className="h-2 w-2 rounded-[2px] bg-data-1" />
          {t.actual}
        </span>
        <span className={cn(label, "inline-flex items-center gap-1.5")}>
          <span className="h-2 w-2 rounded-[2px] border border-fg-subtle" />
          {t.budget}
        </span>
      </div>
      <div className="mt-2 flex min-h-0 flex-1 items-end gap-2.5 border-b border-line-strong pb-px">
        {pairs.map(([budget, actual], i) => (
          <div key={i} className="flex h-full flex-1 items-end gap-[2px]">
            <span className="flex-1 rounded-t-[2px] border border-b-0 border-fg-subtle/70" style={{ height: `${budget}%` }} />
            <span className={cn("svc-bar flex-1 rounded-t-[2px]", actual >= budget ? "bg-data-1" : "bg-data-2")} style={{ height: `${actual}%`, ["--i" as string]: i }} />
          </div>
        ))}
      </div>
    </div>
  );
}

function Supply({ t }: { t: T }) {
  return (
    <div className="flex h-full flex-col p-3">
      <div className="flex items-center gap-3">
        <span className={cn(label, "inline-flex items-center gap-1.5")}>
          <span className="h-[2px] w-3 rounded-full bg-data-1" />
          {t.stock}
        </span>
        <span className={cn(label, "inline-flex items-center gap-1.5")}>
          <span className="h-2 w-3 rounded-[2px] bg-accent-wash ring-1 ring-inset ring-accent-ink/25" />
          {t.targetRange}
        </span>
      </div>
      <svg viewBox="0 0 200 70" className="mt-2 min-h-0 w-full flex-1" preserveAspectRatio="none">
        <rect x="0" y="18" width="200" height="26" className="fill-accent-wash" />
        <line x1="0" y1="18" x2="200" y2="18" className="stroke-accent-ink/25" strokeDasharray="2 3" vectorEffect="non-scaling-stroke" />
        <line x1="0" y1="44" x2="200" y2="44" className="stroke-accent-ink/25" strokeDasharray="2 3" vectorEffect="non-scaling-stroke" />
        <path
          d="M0 34 C 15 30, 25 24, 40 27 S 65 38, 80 33 S 105 22, 120 30 S 140 56, 155 52 S 180 34, 200 28"
          fill="none"
          className="svc-line stroke-data-1"
          strokeWidth={2}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <span className="pointer-events-none absolute bottom-[26px] right-[25%] h-2.5 w-2.5 rounded-full border-2 border-white bg-data-2" />
    </div>
  );
}

function Schema({ t }: { t: T }) {
  const [a, b, c, d] = t.dimensions;
  const dim = "absolute rounded-sm border border-line-strong bg-white px-1.5 py-1 text-[10px] font-medium leading-none text-fg-muted";
  return (
    <div className="relative h-full">
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" preserveAspectRatio="none">
        {[
          [22, 22],
          [78, 22],
          [22, 78],
          [78, 78],
        ].map(([x, y]) => (
          <line key={`${x}-${y}`} x1="50" y1="50" x2={x} y2={y} className="stroke-line-strong" strokeWidth={1.2} vectorEffect="non-scaling-stroke" />
        ))}
      </svg>
      <span className={cn(dim, "left-[8%] top-[14%]")}>{a}</span>
      <span className={cn(dim, "right-[8%] top-[14%]")}>{b}</span>
      <span className={cn(dim, "bottom-[14%] left-[8%]")}>{c}</span>
      <span className={cn(dim, "bottom-[14%] right-[8%]")}>{d}</span>
      <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-md border border-accent-ink/50 bg-accent-wash px-2.5 py-1.5 text-[10.5px] font-semibold leading-none text-accent-ink">
        {t.fact}
      </span>
    </div>
  );
}

function Track({ t }: { t: T }) {
  return (
    <div className="flex h-full flex-col justify-center px-3">
      <ol className="relative grid grid-cols-4">
        <span className="absolute left-[12.5%] right-[12.5%] top-[7px] h-[2px] rounded-full bg-line-strong" />
        <span className="svc-progress absolute left-[12.5%] top-[7px] h-[2px] w-[50%] origin-left rounded-full bg-accent-ink" />
        {t.track.map((step, i) => (
          <li key={step} className="relative flex flex-col items-center gap-2 px-0.5 text-center">
            <span
              className={cn(
                "h-4 w-4 rounded-full border-2",
                i < 3 ? "border-accent-ink bg-accent-ink" : "border-accent-ink bg-white",
                i === 3 && "ring-4 ring-accent-wash"
              )}
            />
            <span className="tabular font-mono text-[9px] font-semibold leading-none text-fg-subtle">{String(i + 1).padStart(2, "0")}</span>
            <span className="text-[10px] font-medium leading-tight text-fg">{step}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
