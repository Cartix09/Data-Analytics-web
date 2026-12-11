import type { ProblemItem } from "@/content/types";
import { Reveal } from "@/components/motion/Reveal";
import { cn } from "@/lib/cn";

/**
 * The business problems ANLYTICS solves, set as a numbered findings list
 * (the way an audit report reads) rather than a grid of icon cards.
 */
export function Problems({ items, tone = "light", className }: { items: ProblemItem[]; tone?: "light" | "dark"; className?: string }) {
  const dark = tone === "dark";
  return (
    <ol className={cn("grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3", className)}>
      {items.map((p, i) => (
        <Reveal as="li" key={p.title} delay={(i % 3) * 60} className={cn("group relative border-t pb-9 pt-6", dark ? "border-white/15" : "border-line-strong")}>
          <span aria-hidden className="absolute left-0 top-[-1px] h-[2px] w-8 bg-accent-ink transition-[width] duration-300 ease-out group-hover:w-16" />
          <span className={cn("tabular font-mono text-[12.5px]", dark ? "text-fg-inverse-muted" : "text-fg-subtle")}>{String(i + 1).padStart(2, "0")}</span>
          <h3 className="mt-3 text-title">{p.title}</h3>
          <p className={cn("mt-2.5 text-[15px] leading-relaxed", dark ? "text-fg-inverse-muted" : "text-fg-muted")}>{p.body}</p>
        </Reveal>
      ))}
    </ol>
  );
}
