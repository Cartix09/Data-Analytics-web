"use client";

import { useState } from "react";
import type { BootcampCopy } from "@/content/bootcamp/types";
import { Disclosure } from "./Disclosure";

/**
 * The seven modules as a route (they are a sequence). Each row carries a
 * thin bar for its video hours against the longest module, so the list
 * also shows where the time goes. Module 0 is open first, as in Alish's draft.
 */
export function Programme({ p }: { p: BootcampCopy["programme"] }) {
  const [open, setOpen] = useState<Set<number>>(() => new Set([0]));
  const max = Math.max(...p.modules.map((m) => m.hours ?? 0), 1);
  const toggle = (n: number) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(n)) next.delete(n);
      else next.add(n);
      return next;
    });

  return (
    <ol className="bc-route m-0 list-none p-0" aria-label={p.title}>
      {p.modules.map((m) => {
        const isOpen = open.has(m.n);
        return (
          <li key={m.n} className="border-b border-line last:border-b-0">
            <Disclosure
              id={`bc-mod-${m.n}`}
              open={isOpen}
              onToggle={() => toggle(m.n)}
              buttonClassName="min-h-[88px] py-4"
              header={
                <>
                  <span className="bc-node bc-num" data-free={m.free || undefined} aria-hidden>
                    {m.n}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="text-[1.3rem] font-[700] leading-tight tracking-[-0.015em]">{m.title}</span>
                      {m.free ? <span className="bc-free">{p.free}</span> : null}
                    </span>
                    <span className="mt-2 flex items-center gap-3">
                      <span className="bc-muted bc-num flex-none text-[14.5px]">{m.length}</span>
                      {m.hours ? (
                        <span className="bc-hours w-full max-w-[220px]" aria-hidden>
                          <span style={{ width: `${(m.hours / max) * 100}%` }} />
                        </span>
                      ) : null}
                    </span>
                  </span>
                  <span className="bc-plus" aria-hidden />
                </>
              }
            >
              <div className="grid max-w-[70ch] gap-3 pb-7 pl-[60px] pr-2">
                <p>{m.text}</p>
                <p>
                  <b>{p.projectLabel}</b> {m.project}
                </p>
              </div>
            </Disclosure>
          </li>
        );
      })}
    </ol>
  );
}

/** Questions and answers; any bonus sentence is already resolved by the page. */
export function Faq({ items }: { items: { q: string; a: string }[] }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div className="border-t border-line">
      {items.map((it, i) => {
        return (
          <Disclosure
            key={i}
            id={`bc-faq-${i}`}
            open={open === i}
            onToggle={() => setOpen((o) => (o === i ? null : i))}
            className="border-b border-line"
            buttonClassName="min-h-[72px] justify-between py-5 text-[1.125rem] font-[650] leading-snug tracking-[-0.01em]"
            header={
              <>
                <span>{it.q}</span>
                <span className="bc-plus" aria-hidden />
              </>
            }
          >
            <p className="bc-muted max-w-[68ch] pb-6 pr-10 text-[17px]">
              {it.a}
            </p>
          </Disclosure>
        );
      })}
    </div>
  );
}
