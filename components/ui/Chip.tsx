import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type Tone = "neutral" | "accent" | "dark" | "success" | "muted";

const tones: Record<Tone, string> = {
  neutral: "border-line bg-white text-fg-muted",
  accent: "border-accent/30 bg-accent-wash text-accent-ink",
  dark: "border-white/12 bg-white/[0.04] text-fg-inverse-muted",
  success: "border-success/25 bg-success/10 text-[#1f7a45]",
  muted: "border-line bg-paper-2 text-fg-muted",
};

export function Chip({ children, tone = "neutral", className }: { children: ReactNode; tone?: Tone; className?: string }) {
  return (
    <span className={cn("inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 text-[12px] font-medium leading-none", tones[tone], className)}>
      {children}
    </span>
  );
}
