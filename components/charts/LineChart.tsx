"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { useWidth } from "./useTween";

export interface LineSeries {
  key: string;
  label: string;
  values: number[];
  /** CSS color, e.g. "var(--data-1)". */
  color: string;
  dashed?: boolean;
  area?: boolean;
}

interface Props {
  series: LineSeries[];
  /** Short x-axis labels; empty strings are skipped. */
  axisLabels: string[];
  /** Full label per point, used in the tooltip and announcements. */
  pointLabels: string[];
  /** Current (possibly tweening) y domain. */
  domain: [number, number];
  /** Final y domain, used to pick stable tick values. */
  targetDomain: [number, number];
  format: (v: number) => string;
  formatAxis: (v: number) => string;
  ariaLabel: string;
  describedBy?: string;
  height?: number;
}

const PAD = { top: 14, right: 12, bottom: 26, left: 52 };

function niceStep(range: number, count: number) {
  const raw = range / Math.max(1, count);
  const mag = 10 ** Math.floor(Math.log10(raw));
  const n = raw / mag;
  const step = n >= 5 ? 10 : n >= 2 ? 5 : n >= 1 ? 2 : 1;
  return step * mag;
}

function ticks([lo, hi]: [number, number], count = 4): number[] {
  if (!(hi > lo)) return [lo];
  const step = niceStep(hi - lo, count);
  const start = Math.ceil(lo / step) * step;
  const out: number[] = [];
  for (let v = start; v <= hi + step * 1e-6; v += step) out.push(Math.round(v / step) * step);
  return out;
}

/** Monotone cubic interpolation (Fritsch-Carlson): smooth, never overshoots the data. */
function monotonePath(pts: [number, number][]): string {
  const n = pts.length;
  if (n < 2) return "";
  const dx: number[] = [];
  const m: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx.push(pts[i + 1][0] - pts[i][0]);
    m.push((pts[i + 1][1] - pts[i][1]) / dx[i]);
  }
  const t: number[] = [m[0]];
  for (let i = 1; i < n - 1; i++) {
    if (m[i - 1] * m[i] <= 0) t.push(0);
    else {
      const w1 = 2 * dx[i] + dx[i - 1];
      const w2 = dx[i] + 2 * dx[i - 1];
      t.push((w1 + w2) / (w1 / m[i - 1] + w2 / m[i]));
    }
  }
  t.push(m[n - 2]);
  let d = `M${pts[0][0].toFixed(2)},${pts[0][1].toFixed(2)}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += `C${(pts[i][0] + h).toFixed(2)},${(pts[i][1] + h * t[i]).toFixed(2)} ${(pts[i + 1][0] - h).toFixed(2)},${(
      pts[i + 1][1] -
      h * t[i + 1]
    ).toFixed(2)} ${pts[i + 1][0].toFixed(2)},${pts[i + 1][1].toFixed(2)}`;
  }
  return d;
}

export function LineChart({
  series,
  axisLabels,
  pointLabels,
  domain,
  targetDomain,
  format,
  formatAxis,
  ariaLabel,
  describedBy,
  height = 220,
}: Props) {
  const [wrapRef, width] = useWidth<HTMLDivElement>(560);
  const svgRef = useRef<SVGSVGElement>(null);
  const [active, setActive] = useState<number | null>(null);
  const touchActive = useRef(false);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const liveId = `lc-${uid}-live`;
  const clipId = `lc-${uid}-clip`;

  const n = series[0]?.values.length ?? 0;
  const yTicks = useMemo(() => ticks(targetDomain, height < 200 ? 3 : 4), [targetDomain, height]);
  // Left gutter sized to the longest tick label ("1,00 mln $" in AZ is much wider than "$1.00M").
  const left = useMemo(() => Math.max(40, Math.ceil(Math.max(0, ...yTicks.map((t) => formatAxis(t).length)) * 6.4) + 14), [yTicks, formatAxis]);
  const pad = useMemo(() => ({ ...PAD, left }), [left]);
  const iw = Math.max(10, width - pad.left - pad.right);
  const ih = height - pad.top - pad.bottom;
  const [lo, hi] = domain;
  const x = useCallback((i: number) => pad.left + (n <= 1 ? 0 : (i / (n - 1)) * iw), [n, iw, pad.left]);
  const y = useCallback((v: number) => pad.top + ih - ((v - lo) / (hi - lo || 1)) * ih, [lo, hi, ih, pad.top]);

  // Thin x labels on narrow charts so they never collide.
  const labelEvery = iw / Math.max(1, axisLabels.filter(Boolean).length) < 34 ? 2 : 1;
  let shown = 0;

  const paths = series.map((s) => {
    const pts = s.values.map((v, i) => [x(i), y(v)] as [number, number]);
    const line = monotonePath(pts);
    const area = s.area ? `${line}L${x(n - 1).toFixed(2)},${pad.top + ih}L${x(0).toFixed(2)},${pad.top + ih}Z` : null;
    return { s, line, area };
  });

  const indexFromClientX = (clientX: number) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    const px = ((clientX - rect.left) / rect.width) * width;
    const i = Math.round(((px - pad.left) / iw) * (n - 1));
    return Math.max(0, Math.min(n - 1, i));
  };

  // A tap elsewhere on the page dismisses a touch-opened tooltip.
  useEffect(() => {
    if (active === null || !touchActive.current) return;
    const onDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) {
        touchActive.current = false;
        setActive(null);
      }
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [active, wrapRef]);

  const onKey = (e: React.KeyboardEvent) => {
    const last = n - 1;
    let next: number | null = active;
    if (e.key === "ArrowRight") next = active === null ? 0 : Math.min(last, active + 1);
    else if (e.key === "ArrowLeft") next = active === null ? last : Math.max(0, active - 1);
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = last;
    else if (e.key === "Escape") next = null;
    else return;
    e.preventDefault();
    setActive(next);
  };

  const ax = active === null ? 0 : x(active);
  const tooltipLeft = active !== null && ax > pad.left + iw / 2;
  const announce =
    active === null
      ? ""
      : `${pointLabels[active]}: ${series.map((s) => `${s.label} ${format(s.values[active])}`).join(", ")}`;

  return (
    <div
      ref={wrapRef}
      className="relative select-none outline-none focus-visible:ring-2 focus-visible:ring-accent/70 focus-visible:ring-offset-0 rounded-md"
      style={{ height }}
      tabIndex={0}
      role="group"
      aria-label={ariaLabel}
      aria-describedby={describedBy}
      onKeyDown={onKey}
      onBlur={() => {
        if (!touchActive.current) setActive(null);
      }}
    >
      <svg
        ref={svgRef}
        width="100%"
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="xMidYMid meet"
        className="block overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <clipPath id={clipId}>
            <rect x={pad.left} y={pad.top - 4} width={iw} height={ih + 8} />
          </clipPath>
        </defs>

        {/* Grid and y axis */}
        {yTicks.map((t) => {
          const ty = y(t);
          if (ty < pad.top - 1 || ty > pad.top + ih + 1) return null;
          return (
            <g key={t}>
              <line x1={pad.left} x2={pad.left + iw} y1={ty} y2={ty} style={{ stroke: "var(--chart-grid)" }} strokeWidth={1} shapeRendering="crispEdges" />
              <text x={pad.left - 10} y={ty} dy="0.32em" textAnchor="end" className="tabular" style={{ fill: "var(--chart-axis)", fontSize: 11 }}>
                {formatAxis(t)}
              </text>
            </g>
          );
        })}
        <line x1={pad.left} x2={pad.left + iw} y1={pad.top + ih} y2={pad.top + ih} style={{ stroke: "var(--chart-baseline)" }} strokeWidth={1} shapeRendering="crispEdges" />

        {/* X labels */}
        {axisLabels.map((l, i) => {
          if (!l) return null;
          const show = shown++ % labelEvery === 0;
          if (!show) return null;
          return (
            <text key={i} x={x(i)} y={height - 6} textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"} style={{ fill: "var(--chart-axis)", fontSize: 11 }}>
              {l}
            </text>
          );
        })}

        {/* Series */}
        <g clipPath={`url(#${clipId})`}>
          {paths.map(({ s, area }) => (area ? <path key={`${s.key}-a`} d={area} style={{ fill: s.color, opacity: 0.1 }} /> : null))}
          {paths.map(({ s, line }) => (
            <path
              key={s.key}
              d={line}
              fill="none"
              style={{ stroke: s.color }}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={s.dashed ? "5 5" : undefined}
            />
          ))}
        </g>

        {/* Crosshair */}
        {active !== null ? (
          <g>
            <line x1={ax} x2={ax} y1={pad.top} y2={pad.top + ih} style={{ stroke: "var(--chart-crosshair)" }} strokeWidth={1} />
            {series.map((s) => (
              <circle key={s.key} cx={ax} cy={y(s.values[active])} r={4.5} style={{ fill: s.color, stroke: "var(--chart-surface)" }} strokeWidth={2} />
            ))}
          </g>
        ) : null}

        {/* Hit area: larger than the marks; pans vertically on touch. */}
        <rect
          x={pad.left - 8}
          y={0}
          width={iw + 16}
          height={height}
          fill="transparent"
          style={{ touchAction: "pan-y", cursor: "crosshair" }}
          onPointerDown={(e) => {
            touchActive.current = e.pointerType !== "mouse";
            setActive(indexFromClientX(e.clientX));
          }}
          onPointerMove={(e) => {
            if (e.pointerType === "mouse" || e.buttons > 0) setActive(indexFromClientX(e.clientX));
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === "mouse") setActive(null);
          }}
        />
      </svg>

      {/* Tooltip: one box listing every series, values first. */}
      {active !== null ? (
        <div
          data-chart-tooltip
          className="pointer-events-none absolute top-1 z-10 min-w-[132px] rounded-md border border-white/10 bg-ink-3/95 px-3 py-2 text-[12px] leading-5 text-fg-inverse shadow-panel"
          style={{
            left: tooltipLeft ? undefined : Math.min(ax + 12, width - 140),
            right: tooltipLeft ? Math.min(width - ax + 12, width - 140) : undefined,
          }}
        >
          <div className="mb-1 text-[11px] font-medium text-fg-inverse-muted">{pointLabels[active]}</div>
          {series.map((s) => (
            <div key={s.key} className="flex items-center gap-2 whitespace-nowrap">
              <svg width="14" height="4" aria-hidden className="shrink-0">
                <line x1="0" x2="14" y1="2" y2="2" style={{ stroke: s.color }} strokeWidth="2" strokeDasharray={s.dashed ? "3 2" : undefined} />
              </svg>
              <span className="tabular font-semibold">{format(s.values[active])}</span>
              <span className="text-fg-inverse-muted">{s.label}</span>
            </div>
          ))}
        </div>
      ) : null}

      <p id={liveId} className="sr-only" aria-live="polite">
        {announce}
      </p>
    </div>
  );
}
