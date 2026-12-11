"use client";

import { useEffect, useOptimistic, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setLocale } from "@/app/actions/locale";
import type { Locale } from "@/content/types";
import { cn } from "@/lib/cn";

interface Props {
  locale: Locale;
  label: string;
  pendingLabel: string;
  className?: string;
}

const OPTIONS: { value: Locale; short: string; name: string }[] = [
  { value: "en", short: "EN", name: "English" },
  { value: "az", short: "AZ", name: "Azərbaycanca" },
];

/**
 * EN | AZ switch. The thumb moves immediately (optimistic), the cookie is
 * saved by a server action, and router.refresh() re-renders the current
 * page in place: same URL, same scroll position, no full reload.
 */
export function LanguageSwitcher({ locale, label, pendingLabel, className }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [shown, setShown] = useOptimistic(locale);

  useEffect(() => {
    const main = document.getElementById("main");
    if (!main) return;
    if (pending) main.setAttribute("data-pending", "true");
    else main.removeAttribute("data-pending");
  }, [pending]);

  const choose = (next: Locale) => {
    if (next === shown) return;
    startTransition(async () => {
      setShown(next);
      await setLocale(next);
      router.refresh();
    });
  };

  const idx = OPTIONS.findIndex((o) => o.value === shown);

  return (
    <div
      role="radiogroup"
      aria-label={label}
      aria-busy={pending || undefined}
      className={cn("relative grid h-8 w-[76px] grid-cols-2 rounded-md border border-white/12 bg-white/[0.03] p-[2px]", className)}
    >
      <span
        aria-hidden
        className="absolute bottom-[2px] left-[2px] top-[2px] w-[calc(50%-2px)] rounded-[5px] bg-white/[0.12] transition-transform duration-[260ms] ease-out"
        style={{ transform: `translateX(${idx * 100}%)` }}
      />
      {OPTIONS.map((o) => {
        const on = o.value === shown;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            lang={o.value}
            aria-label={o.name}
            onClick={() => choose(o.value)}
            onKeyDown={(e) => {
              if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
                e.preventDefault();
                choose(o.value === "en" ? "az" : "en");
              }
            }}
            tabIndex={on ? 0 : -1}
            className={cn(
              "relative z-[1] rounded-[5px] text-[11.5px] font-semibold tracking-[0.06em] transition-colors duration-200",
              on ? "text-fg-inverse" : "text-fg-inverse-muted hover:text-fg-inverse"
            )}
          >
            {o.short}
          </button>
        );
      })}
      <span className="sr-only" aria-live="polite">
        {pending ? pendingLabel : ""}
      </span>
    </div>
  );
}
