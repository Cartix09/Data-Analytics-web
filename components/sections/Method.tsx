import type { MethodStep } from "@/content/types";
import { Reveal } from "@/components/motion/Reveal";

/** Four steps on a single rail. Horizontal from lg, vertical on phones. */
export function Method({ steps, tone = "dark" }: { steps: MethodStep[]; tone?: "dark" | "light" }) {
  const dark = tone === "dark";
  return (
    <ol className="relative grid gap-10 lg:grid-cols-4 lg:gap-8">
      <span aria-hidden className={`absolute left-[11px] top-2 bottom-2 w-px lg:left-0 lg:right-0 lg:top-[11px] lg:bottom-auto lg:h-px lg:w-auto ${dark ? "bg-white/12" : "bg-line-strong"}`} />
      {steps.map((s, i) => (
        <Reveal as="li" key={s.number} delay={i * 70} className="relative pl-10 lg:pl-0 lg:pt-10">
          <span
            aria-hidden
            className={`absolute left-0 top-0 inline-flex h-[23px] w-[23px] items-center justify-center rounded-full border ${dark ? "border-accent/60 bg-ink" : "border-accent-ink/40 bg-paper"}`}
          >
            <span className={`h-[7px] w-[7px] rounded-full ${dark ? "bg-accent" : "bg-accent-ink"}`} />
          </span>
          <p className={`tabular font-mono text-[12.5px] ${dark ? "text-accent" : "text-accent-ink"}`}>{s.number}</p>
          <h3 className="mt-2 text-title-lg">{s.title}</h3>
          <p className={`mt-3 text-[15px] leading-relaxed ${dark ? "text-fg-inverse-muted" : "text-fg-muted"}`}>{s.body}</p>
        </Reveal>
      ))}
    </ol>
  );
}
