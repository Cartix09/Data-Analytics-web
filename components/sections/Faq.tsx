"use client";

import { useId, useState } from "react";
import { Plus } from "lucide-react";
import type { QA } from "@/content/types";
import { cn } from "@/lib/cn";

/**
 * Accordion. Panels animate grid rows in CSS, so the server and client
 * render identical markup (no hydration mismatch) and nothing is measured.
 * Answers stay in the DOM for search engines and find-in-page.
 */
export function Faq({ items, tone = "light", defaultOpen = 0 }: { items: QA[]; tone?: "light" | "dark"; defaultOpen?: number | null }) {
  const [open, setOpen] = useState<number | null>(defaultOpen);
  const base = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const dark = tone === "dark";
  return (
    <div className={cn("border-t", dark ? "border-white/10" : "border-line")}>
      {items.map((it, i) => {
        const isOpen = open === i;
        const btn = `${base}-b${i}`;
        const panel = `${base}-p${i}`;
        return (
          <div key={it.q} className={cn("border-b", dark ? "border-white/10" : "border-line")}>
            <h3>
              <button
                id={btn}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panel}
                onClick={() => setOpen(isOpen ? null : i)}
                className="group flex w-full items-start justify-between gap-6 py-5 text-left"
              >
                <span className={cn("text-[16.5px] font-medium leading-snug tracking-[-0.01em] sm:text-[17.5px]", dark ? "text-fg-inverse" : "text-fg")}>{it.q}</span>
                <span
                  className={cn(
                    "mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-[transform,background-color,border-color] duration-300 ease-out",
                    dark ? "border-white/15 text-fg-inverse" : "border-line-strong text-fg",
                    isOpen && "rotate-45",
                    isOpen && (dark ? "border-accent/50 bg-accent/10" : "border-accent-ink/30 bg-accent-wash")
                  )}
                  aria-hidden
                >
                  <Plus className="h-3.5 w-3.5" />
                </span>
              </button>
            </h3>
            <div id={panel} role="region" aria-labelledby={btn} className="acc-panel" data-open={isOpen}>
              <div>
                <p className={cn("max-w-[44rem] pb-6 pr-10 text-[15.5px] leading-relaxed", dark ? "text-fg-inverse-muted" : "text-fg-muted")}>{it.a}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
