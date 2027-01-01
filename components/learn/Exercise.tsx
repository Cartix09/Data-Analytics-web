"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Eye } from "lucide-react";

/** Shows an exercise's solution when the student asks for it (recorded, then the page re-renders with it). */
export function RevealSolution({ lessonId, label, pendingLabel, errorLabel }: { lessonId: string; label: string; pendingLabel: string; errorLabel: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState(false);
  return (
    <div>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError(false);
            const res = await fetch("/api/learn/solution", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lessonId }) }).catch(() => null);
            if (!res?.ok) return setError(true);
            router.refresh();
          })
        }
        className="inline-flex min-h-11 items-center gap-2 rounded-md border border-ink bg-white px-4 text-[14.5px] font-medium transition-transform duration-150 active:scale-[0.97] disabled:opacity-70"
      >
        <Eye className="h-4 w-4" aria-hidden />
        {pending ? pendingLabel : label}
      </button>
      {error ? (
        <p role="alert" className="mt-2 text-[13px] text-danger">
          {errorLabel}
        </p>
      ) : null}
    </div>
  );
}
