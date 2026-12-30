"use client";

import { useState } from "react";
import type { BootcampCopy } from "@/content/bootcamp/types";
import { fill } from "@/lib/bootcamp/offer";

/** Alish's "which of these sound familiar?" list. Nothing leaves the page. */
export function Checklist({ c }: { c: BootcampCopy["checklist"] }) {
  const [ticked, setTicked] = useState<boolean[]>(() => c.items.map(() => false));
  const n = ticked.filter(Boolean).length;
  const total = c.items.length;
  return (
    <div>
      <div className="mb-2 flex items-center gap-4" aria-hidden>
        <div className="bc-meter flex-1">
          <span style={{ transform: `scaleX(${n / total})` }} />
        </div>
        <span className="bc-num w-12 text-right text-[15px] font-semibold text-[rgb(var(--fg-muted-rgb))]">{fill(c.counter, { n, total })}</span>
      </div>
      <ul className="m-0 list-none border-t border-line p-0">
        {c.items.map((t, i) => (
          <li key={i}>
            <label className="bc-check">
              <input
                type="checkbox"
                checked={ticked[i]}
                onChange={() => setTicked((prev) => prev.map((v, j) => (j === i ? !v : v)))}
              />
              <span>{t}</span>
            </label>
          </li>
        ))}
      </ul>
      <p className="mt-6 min-h-[3.2em] text-[19px] font-semibold leading-snug" aria-live="polite">
        {n === 0 ? "" : n < 3 ? c.few : c.many}
      </p>
    </div>
  );
}
