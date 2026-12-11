"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { ArrowRight, Check, CircleAlert } from "lucide-react";
import { Dashboard } from "@/components/dashboard/Dashboard";
import { Button } from "@/components/ui/Button";
import type { Dictionary } from "@/content/i18n/en";
import type { BusinessFunction, BusinessFunctionKey, Locale } from "@/content/types";
import { cn } from "@/lib/cn";

interface Props {
  functions: BusinessFunction[];
  services: { slug: string; title: string }[];
  t: Dictionary["consultingPage"]["functions"];
  dash: Dictionary["dashboard"];
  common: Dictionary["common"];
  locale: Locale;
  initial?: string;
  ctaHref: string;
}

/**
 * Solutions by department. One tab per business function; choosing one
 * swaps the illustrative dashboard (which tweens to the new numbers), the
 * challenges, the solutions, the deliverables and the related services.
 *
 * Keyboard: arrow keys move between tabs and select them, Home and End jump
 * to the ends (WAI-ARIA tabs pattern with automatic activation). The chosen
 * department is mirrored in the URL (?team=) so a view can be shared.
 */
export function FunctionExplorer({ functions, services, t, dash, common, locale, initial, ctaHref }: Props) {
  const keys = functions.map((f) => f.key);
  const [active, setActive] = useState<BusinessFunctionKey>(keys.includes(initial as BusinessFunctionKey) ? (initial as BusinessFunctionKey) : keys[0]);
  const tabs = useRef<Record<string, HTMLButtonElement | null>>({});
  const f = functions.find((x) => x.key === active) ?? functions[0];
  if (!f) return null;

  const select = (key: BusinessFunctionKey, focus = false) => {
    setActive(key);
    if (focus) tabs.current[key]?.focus();
    const url = new URL(window.location.href);
    url.searchParams.set("team", key);
    window.history.replaceState(window.history.state, "", url);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = keys.indexOf(active);
    const next =
      e.key === "ArrowRight" || e.key === "ArrowDown"
        ? keys[(i + 1) % keys.length]
        : e.key === "ArrowLeft" || e.key === "ArrowUp"
          ? keys[(i - 1 + keys.length) % keys.length]
          : e.key === "Home"
            ? keys[0]
            : e.key === "End"
              ? keys[keys.length - 1]
              : null;
    if (!next) return;
    e.preventDefault();
    select(next, true);
  };

  const related = f.services.map((slug) => services.find((s) => s.slug === slug)).filter((s): s is { slug: string; title: string } => !!s);

  return (
    <div>
      <div role="tablist" aria-label={t.tablist} onKeyDown={onKeyDown} className="flex flex-wrap gap-2">
        {functions.map((fn) => {
          const on = fn.key === active;
          return (
            <button
              key={fn.key}
              ref={(el) => {
                tabs.current[fn.key] = el;
              }}
              type="button"
              role="tab"
              id={`fn-tab-${fn.key}`}
              aria-selected={on}
              aria-controls="fn-panel"
              tabIndex={on ? 0 : -1}
              onClick={() => select(fn.key)}
              className={cn(
                "press min-h-[40px] rounded-full border px-4 text-[14px] font-medium transition-[background-color,color,border-color] duration-200 ease-out focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                on ? "border-white bg-white text-ink" : "border-white/15 text-fg-inverse-muted hover:border-white/30 hover:text-fg-inverse"
              )}
            >
              {fn.label}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id="fn-panel"
        aria-labelledby={`fn-tab-${f.key}`}
        className="mt-8 grid gap-8 xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] xl:gap-10"
      >
        <div className="min-w-0">
          <Dashboard t={dash} common={common} locale={locale} variant="hero" scenario={f.key} scenarios={false} title={f.label} />
        </div>

        <div key={f.key} className="min-w-0">
          <h3 className="fade-swap text-title-lg text-fg-inverse">{f.question}</h3>

          <div className="mt-7 grid gap-7 sm:grid-cols-2 xl:grid-cols-1">
            <div className="fade-swap" style={{ ["--d" as string]: "40ms" }}>
              <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-fg-inverse-muted">{t.challenges}</p>
              <ul className="mt-3.5 space-y-2.5">
                {f.challenges.map((c) => (
                  <li key={c} className="flex items-start gap-2.5 text-[15px] leading-snug text-fg-inverse/85">
                    <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-data-2" aria-hidden />
                    {c}
                  </li>
                ))}
              </ul>
            </div>
            <div className="fade-swap" style={{ ["--d" as string]: "80ms" }}>
              <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-fg-inverse-muted">{t.solutions}</p>
              <ul className="mt-3.5 space-y-2.5">
                {f.solutions.map((s) => (
                  <li key={s} className="flex items-start gap-2.5 text-[15px] leading-snug text-fg-inverse">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="fade-swap mt-7" style={{ ["--d" as string]: "120ms" }}>
            <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-fg-inverse-muted">{t.deliverables}</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {f.deliverables.map((d) => (
                <li key={d} className="rounded-md border border-white/[0.12] bg-white/[0.04] px-3 py-1.5 text-[13.5px] text-fg-inverse">
                  {d}
                </li>
              ))}
            </ul>
          </div>

          <div className="fade-swap mt-8 flex flex-col gap-5 border-t border-white/10 pt-6 sm:flex-row sm:items-center sm:justify-between" style={{ ["--d" as string]: "160ms" }}>
            {related.length ? (
              <div className="min-w-0">
                <p className="sr-only">{t.services}</p>
                <ul className="flex flex-col gap-1.5" aria-label={t.services}>
                  {related.map((s) => (
                    <li key={s.slug}>
                      <Link href={`/consulting#${s.slug}`} className="group text-[14px] font-medium text-accent underline-offset-4 hover:underline">
                        {s.title}
                        <ArrowRight className="nudge-x ml-1.5 inline h-3.5 w-3.5 align-[-2px]" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <span />
            )}
            <Button href={ctaHref} variant="accent" arrow className="shrink-0">
              {t.cta}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
