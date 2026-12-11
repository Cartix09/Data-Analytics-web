"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { Check, CircleCheck } from "lucide-react";
import { cn } from "@/lib/cn";
import { fmt } from "@/lib/locale";

/**
 * Lesson progress, stored in localStorage on this device only (the portal
 * keeps no learning records on the server). Nothing renders from storage
 * until after hydration, so server and client markup always match.
 */
const KEY = "anl_progress_v1";
const listeners = new Set<() => void>();

function read(): Record<string, true> {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}");
  } catch {
    return {};
  }
}
function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => e.key === KEY && cb();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}
function useProgress() {
  const raw = useSyncExternalStore(subscribe, () => localStorage.getItem(KEY) ?? "{}", () => "{}");
  const done = (() => {
    try {
      return JSON.parse(raw) as Record<string, true>;
    } catch {
      return {};
    }
  })();
  const set = useCallback((id: string, value: boolean) => {
    const cur = read();
    if (value) cur[id] = true;
    else delete cur[id];
    localStorage.setItem(KEY, JSON.stringify(cur));
    listeners.forEach((l) => l());
  }, []);
  return { done, set };
}

function useMounted() {
  const [m, setM] = useState(false);
  useEffect(() => setM(true), []);
  return m;
}

export function ProgressSummary({ ids, template, className }: { ids: string[]; template: string; className?: string }) {
  const { done } = useProgress();
  const mounted = useMounted();
  const n = mounted ? ids.filter((id) => done[id]).length : 0;
  const pct = ids.length ? Math.round((n / ids.length) * 100) : 0;
  return (
    <div className={className}>
      <div className="h-1.5 overflow-hidden rounded-full bg-line" aria-hidden>
        <div className="h-full origin-left rounded-full bg-accent-ink transition-transform duration-500 ease-out" style={{ transform: `scaleX(${pct / 100})` }} />
      </div>
      <p className="tabular mt-2 text-[13px] text-fg-muted">{fmt(template, { a: n, b: ids.length })}</p>
    </div>
  );
}

export function LessonDone({ id, label }: { id: string; label: string }) {
  const { done } = useProgress();
  const mounted = useMounted();
  if (!mounted || !done[id]) return null;
  return (
    <span className="inline-flex shrink-0 items-center text-success">
      <CircleCheck className="h-4 w-4" aria-hidden />
      <span className="sr-only">{label}</span>
    </span>
  );
}

export function MarkComplete({ id, label, doneLabel }: { id: string; label: string; doneLabel: string }) {
  const { done, set } = useProgress();
  const mounted = useMounted();
  const isDone = mounted && !!done[id];
  return (
    <button
      type="button"
      aria-pressed={isDone}
      onClick={() => set(id, !isDone)}
      className={cn(
        "press inline-flex h-11 items-center gap-2 rounded-md border px-4 text-[14.5px] font-medium transition-colors",
        isDone ? "border-success/30 bg-success/10 text-[#1f7a45]" : "border-line-strong bg-white hover:border-fg/40"
      )}
    >
      <Check className={cn("h-4 w-4 transition-opacity", isDone ? "opacity-100" : "opacity-40")} aria-hidden />
      {isDone ? doneLabel : label}
    </button>
  );
}
