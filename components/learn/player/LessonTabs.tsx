"use client";

import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/cn";

export interface LessonTab {
  id: string;
  label: string;
  content: React.ReactNode;
  /** Only on small screens, where the course content is not beside the lesson. */
  compactOnly?: boolean;
}

/** Overview, notes, materials (and the course content on small screens). Panels stay mounted, so notes keep their text. */
export function LessonTabs({ tabs, label }: { tabs: LessonTab[]; label: string }) {
  const [active, setActive] = useState(tabs[0]?.id);
  const base = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  // Widening the window past the small-screen layout hides that tab: fall back to the first.
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const check = () => {
      if (mq.matches && tabs.find((x) => x.id === active)?.compactOnly) setActive(tabs[0]?.id);
    };
    check();
    mq.addEventListener("change", check);
    return () => mq.removeEventListener("change", check);
  }, [active, tabs]);

  // Arrow keys move between the tabs that are shown (one is for small screens only).
  const move = (from: number, step: number) => {
    for (let k = 1; k <= tabs.length; k++) {
      const n = (((from + step * k) % tabs.length) + tabs.length) % tabs.length;
      const el = refs.current[n];
      if (el && el.offsetParent !== null) {
        setActive(tabs[n].id);
        el.focus();
        return;
      }
    }
  };
  return (
    <div>
      <div role="tablist" aria-label={label} className="-mx-4 flex gap-1 overflow-x-auto border-b border-line px-4 sm:mx-0 sm:px-0">
        {tabs.map((tab, i) => (
          <button
            key={tab.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            id={`${base}-tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={active === tab.id}
            aria-controls={`${base}-panel-${tab.id}`}
            tabIndex={active === tab.id ? 0 : -1}
            onClick={() => setActive(tab.id)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") move(i, 1);
              else if (e.key === "ArrowLeft") move(i, -1);
              else if (e.key === "Home") move(-1, 1);
              else if (e.key === "End") move(tabs.length, -1);
              else return;
              e.preventDefault();
            }}
            className={cn(
              "relative min-h-12 shrink-0 whitespace-nowrap px-3.5 text-[14.5px] font-medium transition-colors",
              active === tab.id ? "text-fg" : "text-fg-muted hover:text-fg",
              tab.compactOnly && "lg:hidden"
            )}
          >
            {tab.label}
            {active === tab.id ? <span aria-hidden className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-ink" /> : null}
          </button>
        ))}
      </div>
      {tabs.map((tab) => (
        <div key={tab.id} id={`${base}-panel-${tab.id}`} role="tabpanel" aria-labelledby={`${base}-tab-${tab.id}`} hidden={active !== tab.id} tabIndex={0} className="pt-6 outline-none">
          {tab.content}
        </div>
      ))}
    </div>
  );
}
