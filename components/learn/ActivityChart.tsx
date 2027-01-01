"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";

export interface ActivityBar {
  /** Short date, as shown on the axis. */
  label: string;
  minutes: number;
  /** Tooltip and table text for the day. */
  text: string;
}

/**
 * Minutes studied per day: one series, so no legend. Bars grow from a shared
 * baseline; empty days keep a short tick so the axis stays readable. Hover
 * a day for its value; the same values are in a table for screen
 * readers.
 */
export function ActivityChart({ days, label, caption, floor = 10 }: { days: ActivityBar[]; label: string; caption: string; /** The smallest top of the scale, so a few minutes do not fill the chart. */ floor?: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(floor, ...days.map((d) => d.minutes));
  const shown = hover ?? null;
  return (
    <figure className="m-0">
      <div className="relative">
        <p aria-live="polite" className="mb-2 h-5 text-[13px] tabular text-fg-muted">
          {shown !== null ? days[shown].text : <span className="text-fg-subtle">{caption}</span>}
        </p>
        <div role="img" aria-label={label} className="flex h-24 items-end gap-[3px] border-b border-line-strong" onMouseLeave={() => setHover(null)}>
          {days.map((d, i) => (
            <span key={i} onMouseEnter={() => setHover(i)} className="relative flex h-full min-w-0 flex-1 items-end">
              <span
                className={cn("block w-full rounded-t-[3px] transition-colors", d.minutes > 0 ? (hover === i ? "bg-ink" : "bg-accent-ink") : "bg-line-strong")}
                style={{ height: d.minutes > 0 ? `${Math.max(6, (d.minutes / max) * 100)}%` : "2px" }}
              />
            </span>
          ))}
        </div>
        <div className="mt-1.5 flex justify-between text-[12px] tabular text-fg-subtle" aria-hidden>
          <span>{days[0]?.label}</span>
          <span>{days[Math.floor(days.length / 2)]?.label}</span>
          <span>{days[days.length - 1]?.label}</span>
        </div>
      </div>
      {/* Tables ignore the 1px box of sr-only, so the wrapper hides it. */}
      <div className="sr-only">
      <table>
        <caption>{caption}</caption>
        <tbody>
          {days.map((d, i) => (
            <tr key={i}>
              <td>{d.text}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </figure>
  );
}
