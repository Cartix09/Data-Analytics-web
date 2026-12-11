"use client";

import { useRef } from "react";
import { cn } from "@/lib/cn";

interface Props {
  label: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (v: string) => void;
  className?: string;
}

export function RadioChipGroup({ label, options, value, onChange, className }: Props) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const move = (e: React.KeyboardEvent, i: number) => {
    const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const next = (i + d + options.length) % options.length;
    onChange(options[next].value);
    refs.current[next]?.focus();
  };
  return (
    <div role="radiogroup" aria-label={label} className={cn("flex flex-wrap gap-2", className)}>
      {options.map((opt, i) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(opt.value)}
            onKeyDown={(e) => move(e, i)}
            className={cn(
              "press h-10 rounded-md border px-3.5 text-[14px] font-medium transition-colors duration-150",
              active ? "border-ink bg-ink text-fg-inverse" : "border-line-strong bg-white text-fg hover:border-fg/40"
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
