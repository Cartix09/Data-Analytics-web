import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Kicker } from "./Kicker";
import { Reveal } from "@/components/motion/Reveal";

interface Props {
  kicker?: string;
  title: ReactNode;
  body?: ReactNode;
  tone?: "light" | "dark";
  align?: "left" | "split";
  action?: ReactNode;
  id?: string;
  className?: string;
  as?: "h1" | "h2";
}

/**
 * Section heading. "split" puts the title left and the body (and action)
 * right on wide screens, which keeps long sections from feeling stacked.
 */
export function SectionHeader({ kicker, title, body, tone = "light", align = "left", action, id, className, as: H = "h2" }: Props) {
  const muted = tone === "dark" ? "text-fg-inverse-muted" : "text-fg-muted";
  if (align === "split") {
    return (
      <Reveal className={cn("grid gap-6 md:grid-cols-12 md:gap-10", className)}>
        <div className="md:col-span-7">
          {kicker ? <Kicker tone={tone}>{kicker}</Kicker> : null}
          <H id={id} className="mt-4 text-display-md">
            {title}
          </H>
        </div>
        {body || action ? (
          <div className="flex flex-col justify-end gap-5 md:col-span-5">
            {body ? <p className={cn("text-lead", muted)}>{body}</p> : null}
            {action}
          </div>
        ) : null}
      </Reveal>
    );
  }
  return (
    <Reveal className={cn("max-w-[46rem]", className)}>
      {kicker ? <Kicker tone={tone}>{kicker}</Kicker> : null}
      <H id={id} className="mt-4 text-display-md">
        {title}
      </H>
      {body ? <p className={cn("mt-5 text-lead", muted)}>{body}</p> : null}
      {action ? <div className="mt-7">{action}</div> : null}
    </Reveal>
  );
}
