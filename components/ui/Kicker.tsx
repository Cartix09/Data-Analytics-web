import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function Kicker({ children, className, tone = "light" }: { children: ReactNode; className?: string; tone?: "light" | "dark" }) {
  return <p className={cn("kicker", tone === "dark" ? "text-accent" : "text-accent-ink", className)}>{children}</p>;
}
