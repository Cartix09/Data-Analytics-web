import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Container } from "./Container";

type Tone = "paper" | "paper-2" | "white" | "ink" | "ink-2";

const tones: Record<Tone, string> = {
  paper: "surface-light",
  "paper-2": "bg-paper-2 text-fg",
  white: "surface-white",
  ink: "surface-dark",
  "ink-2": "surface-elevated",
};

interface Props {
  id?: string;
  tone?: Tone;
  children: ReactNode;
  className?: string;
  containerClassName?: string;
  spacing?: "default" | "tight" | "none";
  narrow?: boolean;
  "aria-labelledby"?: string;
}

export function Section({ id, tone = "paper", children, className, containerClassName, spacing = "default", narrow, ...rest }: Props) {
  return (
    <section
      id={id}
      aria-labelledby={rest["aria-labelledby"]}
      className={cn(tones[tone], spacing === "default" && "py-section", spacing === "tight" && "py-section-tight", "relative", className)}
    >
      <Container narrow={narrow} className={containerClassName}>
        {children}
      </Container>
    </section>
  );
}
