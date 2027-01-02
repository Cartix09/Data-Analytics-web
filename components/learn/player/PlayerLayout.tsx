"use client";

import { useEffect, useRef, useState } from "react";
import { PanelRightClose, PanelRightOpen } from "lucide-react";

const KEY = "anl-course-content";

/**
 * Runs while the page is still loading, before the panel is drawn: a student
 * who hid the course content gets the wide video straight away, instead of
 * the panel appearing and then collapsing after the page loads (a layout
 * shift of the whole lesson). globals.css hides .course-panel from it.
 */
const EARLY = `try{if(localStorage.getItem("${KEY}")==="hidden")document.documentElement.dataset.coursePanel="hidden"}catch(e){}`;

/**
 * The lesson and, on large screens, the course content beside it. The
 * student can hide the course content for a wider video; the choice is
 * remembered on this device.
 */
export function PlayerLayout({ children, sidebar, title, labels }: { children: React.ReactNode; sidebar: React.ReactNode; title: string; labels: { hide: string; show: string } }) {
  const [hidden, setHidden] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    try {
      setHidden(localStorage.getItem(KEY) === "hidden");
    } catch {
      // Storage unavailable: keep it shown.
    }
  }, []);
  useEffect(() => {
    const box = list.current;
    const el = box?.querySelector<HTMLElement>('[aria-current="page"]');
    if (box && el) box.scrollTop = Math.max(0, el.offsetTop - box.clientHeight / 3);
  }, [hidden]);
  const set = (h: boolean) => {
    setHidden(h);
    document.documentElement.dataset.coursePanel = h ? "hidden" : "shown";
    try {
      localStorage.setItem(KEY, h ? "hidden" : "shown");
    } catch {
      // Remembered for this page only.
    }
  };
  return (
    <div className="flex">
      <script dangerouslySetInnerHTML={{ __html: EARLY }} />
      <div className="min-w-0 flex-1">{children}</div>
      {hidden ? (
        <button
          type="button"
          onClick={() => set(false)}
          className="fixed right-0 top-[4.5rem] z-30 hidden items-center gap-2 rounded-l-md border border-r-0 border-line bg-white px-3 py-2.5 text-[13.5px] font-medium shadow-card lg:flex"
        >
          <PanelRightOpen className="h-4 w-4" aria-hidden />
          {labels.show}
        </button>
      ) : (
        <aside aria-label={title} className="course-panel sticky top-14 hidden h-[calc(100dvh-3.5rem)] w-[23rem] shrink-0 flex-col border-l border-line bg-white lg:flex">
          <div className="flex h-12 shrink-0 items-center justify-between border-b border-line pl-4 pr-2">
            <h2 className="text-[15px] font-semibold">{title}</h2>
            <button type="button" onClick={() => set(true)} aria-label={labels.hide} title={labels.hide} className="grid h-9 w-9 place-items-center rounded-md text-fg-muted hover:bg-paper hover:text-fg">
              <PanelRightClose className="h-4 w-4" aria-hidden />
            </button>
          </div>
          <div ref={list} className="relative flex-1 overflow-y-auto overscroll-contain">
            {sidebar}
          </div>
        </aside>
      )}
    </div>
  );
}
