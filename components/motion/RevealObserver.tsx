"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * One observer for the whole page. On each route it scans for
 * [data-reveal] elements; those already on screen are left alone, those
 * below the fold are marked "pending" (hidden by CSS) and revealed once
 * when they scroll into view. A passive scroll check catches elements a
 * fast fling or End key jumps past, so nothing can stay hidden.
 */
export function RevealObserver() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const pending = new Set<Element>();
    const reveal = (el: Element) => {
      el.setAttribute("data-rv", "in");
      pending.delete(el);
      io.unobserve(el);
    };
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting || e.boundingClientRect.top < 0) reveal(e.target);
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.01 }
    );

    const vh = window.innerHeight;
    const els = Array.from(document.querySelectorAll("[data-reveal]:not([data-rv])"));
    const tops = els.map((el) => el.getBoundingClientRect().top); // read all, then write
    els.forEach((el, i) => {
      if (tops[i] > vh * 0.96) {
        el.setAttribute("data-rv", "pending");
        pending.add(el);
        io.observe(el);
      } else {
        el.setAttribute("data-rv", "done");
      }
    });

    let raf = 0;
    const check = () => {
      raf = 0;
      const h = window.innerHeight;
      const list = Array.from(pending);
      const hits = list.filter((el) => el.getBoundingClientRect().top < h);
      hits.forEach(reveal);
      if (!pending.size) window.removeEventListener("scroll", onScroll);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    if (pending.size) window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [pathname]);

  return null;
}
