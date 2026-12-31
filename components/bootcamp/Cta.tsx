"use client";

import type { ReactNode } from "react";
import type { Intent } from "@/content/bootcamp/types";
import { cn } from "@/lib/cn";
import { useRegister } from "./Register";

interface Props {
  intent: Intent;
  /** Where on the page the button is, for the click counts. */
  placement: string;
  children: ReactNode;
  className?: string;
  variant?: "gold" | "night" | "ghost" | "line";
  size?: "md" | "sm";
}

export function Cta({ intent, placement, children, className, variant = "gold", size = "md" }: Props) {
  const { open } = useRegister();
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      data-cta={placement}
      onClick={() => open(intent, placement)}
      className={cn("bc-btn", `bc-btn-${variant}`, size === "sm" && "bc-btn-sm", className)}
    >
      {children}
    </button>
  );
}
