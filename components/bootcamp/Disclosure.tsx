"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

interface Props {
  id: string;
  open: boolean;
  onToggle: () => void;
  header: ReactNode;
  children: ReactNode;
  className?: string;
  buttonClassName?: string;
  /** Heading level of the row; the button sits inside it. */
  as?: "h3" | "h4";
}

/**
 * An expandable row. The panel animates its height with grid rows (no
 * measuring) and is inert while closed, so its links cannot be tabbed to
 * and screen readers skip it.
 */
export function Disclosure({ id, open, onToggle, header, children, className, buttonClassName, as: H = "h3" }: Props) {
  return (
    <div className={cn("bc-disc", className)} data-open={open}>
      <H className="m-0">
        <button
          type="button"
          id={`${id}-btn`}
          aria-expanded={open}
          aria-controls={`${id}-panel`}
          onClick={onToggle}
          className={cn("flex w-full cursor-pointer items-center gap-4 border-0 bg-transparent p-0 text-left font-[inherit] text-inherit [-webkit-tap-highlight-color:transparent]", buttonClassName)}
        >
          {header}
        </button>
      </H>
      <div id={`${id}-panel`} role="region" aria-labelledby={`${id}-btn`} className="bc-disc-panel" inert={!open}>
        <div className="bc-disc-inner">{children}</div>
      </div>
    </div>
  );
}
