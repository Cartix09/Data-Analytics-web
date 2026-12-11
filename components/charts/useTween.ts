"use client";

import { useEffect, useRef, useState } from "react";

const easeOutQuart = (t: number) => 1 - (1 - t) ** 4;

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Tweens a flat array of numbers toward `target` with requestAnimationFrame.
 * The array length must stay constant (the demo data guarantees it), so each
 * point moves from where it is to where it should be. Interrupting a tween
 * mid-flight starts the next one from the current on-screen values.
 *
 * When `resetKey` changes the values jump straight to `target`: a tween
 * between different measures (a currency total into a percentage) would
 * show meaningless numbers on the way.
 */
export function useTweenedArray(target: number[], duration = 560, resetKey?: string): number[] {
  // The values on screen and the view they belong to, kept together so a
  // render after a view change never pairs old numbers with new units.
  const [shown, setShown] = useState({ values: target, key: resetKey });
  const current = useRef(target);
  const raf = useRef(0);
  const lastReset = useRef(resetKey);
  const key = target.join(",");

  useEffect(() => {
    const from = current.current;
    const reset = lastReset.current !== resetKey;
    lastReset.current = resetKey;
    if (reset || from.length !== target.length || prefersReducedMotion()) {
      cancelAnimationFrame(raf.current);
      current.current = target;
      setShown({ values: target, key: resetKey });
      return;
    }
    const start = performance.now();
    cancelAnimationFrame(raf.current);
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const e = easeOutQuart(t);
      const next = target.map((v, i) => from[i] + (v - from[i]) * e);
      current.current = next;
      setShown({ values: next, key: resetKey });
      if (t < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, duration, resetKey]);

  // Same render as the view change: show the new view's values straight away.
  return shown.key === resetKey ? shown.values : target;
}

/** Container width via ResizeObserver; `fallback` is used for SSR and the first client render. */
export function useWidth<T extends HTMLElement>(fallback: number) {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const w = Math.round(entries[0].contentRect.width);
      if (w > 0) setWidth(w);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}
