"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, CircleCheck } from "lucide-react";
import { cn } from "@/lib/cn";

/** Sends progress to the student's account. Errors are shown, never hidden. */
export async function saveProgress(body: { lessonId: string; completed?: boolean; positionSeconds?: number; durationSeconds?: number; watchedSeconds?: number }, keepalive = false) {
  const res = await fetch("/api/learn/progress", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    keepalive,
  });
  return res.ok;
}

export function MarkComplete({ lessonId, done: initial, label, doneLabel, savingLabel, errorLabel }: { lessonId: string; done: boolean; label: string; doneLabel: string; savingLabel: string; errorLabel: string }) {
  const [done, setDone] = useState(initial);
  const [error, setError] = useState(false);
  // The player can complete the lesson too (then the page refreshes): follow the saved state.
  const [seen, setSeen] = useState(initial);
  if (seen !== initial) {
    setSeen(initial);
    setDone(initial);
  }
  const [pending, start] = useTransition();
  const router = useRouter();
  const toggle = () =>
    start(async () => {
      setError(false);
      const ok = await saveProgress({ lessonId, completed: !done }).catch(() => false);
      if (!ok) return setError(true);
      setDone(!done);
      router.refresh();
    });
  return (
    <span className="inline-flex flex-col gap-1.5">
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        aria-pressed={done}
        className={cn(
          "inline-flex min-h-11 items-center gap-2 rounded-md border px-4 text-[14.5px] font-medium transition-[background-color,border-color,transform] duration-150 active:scale-[0.97] disabled:opacity-70",
          done ? "border-success/30 bg-success/10 text-[#1f6b43]" : "border-line-strong bg-white hover:border-ink"
        )}
      >
        {done ? <CircleCheck className="h-4 w-4" aria-hidden /> : <Check className="h-4 w-4" aria-hidden />}
        {pending ? savingLabel : done ? doneLabel : label}
      </button>
      {error ? (
        <span role="alert" className="text-[13px] text-danger">
          {errorLabel}
        </span>
      ) : null}
    </span>
  );
}

export function ProgressBar({ value, total, label }: { value: number; total: number; label: string }) {
  const pct = total ? Math.round((value / total) * 100) : 0;
  return (
    <div>
      <div className="flex items-baseline justify-between text-[13px] text-fg-muted">
        <span>{label}</span>
        <span className="tabular font-medium text-fg">{pct}%</span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-paper-2" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={label}>
        <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
