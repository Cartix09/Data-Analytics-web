"use client";

import { useEffect, useState } from "react";
import { useRegister } from "./Register";

interface Props {
  price: string;
  sub: string;
  cta: string;
}

/**
 * Phones only (hidden from 768px, where the header stays on screen). Shows
 * after the hero buttons scroll away, and hides while any other place to
 * register is on screen ([data-bc-nosticky]) or the sheet is open.
 */
export function StickyCta({ price, sub, cta }: Props) {
  const { open, isOpen } = useRegister();
  const [past, setPast] = useState(false);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    const hero = document.getElementById("bc-hero-cta");
    const quiet = Array.from(document.querySelectorAll("[data-bc-nosticky]"));
    const visible = new Set<Element>();
    const heroIo = new IntersectionObserver(([e]) => setPast(!e.isIntersecting && e.boundingClientRect.top < 0));
    const quietIo = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) visible.add(e.target);
        else visible.delete(e.target);
      }
      setBlocked(visible.size > 0);
    });
    if (hero) heroIo.observe(hero);
    quiet.forEach((el) => quietIo.observe(el));
    return () => {
      heroIo.disconnect();
      quietIo.disconnect();
    };
  }, []);

  const on = past && !blocked && !isOpen;
  return (
    <div className="bc-sticky" data-on={on} aria-hidden={!on} inert={!on} data-testid="bc-sticky">
      <div className="flex items-center justify-between gap-4">
        <p className="m-0 min-w-0 leading-tight">
          <b className="bc-num block text-[19px] font-[750] tracking-[-0.01em]">{price}</b>
          <span className="bc-muted block truncate text-[13.5px]">{sub}</span>
        </p>
        <button type="button" className="bc-btn bc-btn-gold !min-h-[50px] flex-none px-7" aria-haspopup="dialog" onClick={() => open("join", "sticky")}>
          {cta}
        </button>
      </div>
    </div>
  );
}
