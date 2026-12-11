import type { EngagementModel } from "@/content/types";
import { Reveal } from "@/components/motion/Reveal";

/**
 * Engagement models, each opened by a small timeline glyph: one bounded
 * block for a fixed-scope project, a steady monthly rhythm for a retainer,
 * rising steps for a training engagement. The fourth and later models (from
 * the CMS) reuse the first glyph.
 */
export function EngagementModels({ models, bestForLabel }: { models: EngagementModel[]; bestForLabel: string }) {
  return (
    <ol className="grid gap-4 md:grid-cols-3">
      {models.map((m, i) => (
        <Reveal as="li" key={m.title} delay={i * 60} className="flex flex-col rounded-lg border border-line bg-white p-6 sm:p-7">
          <Glyph kind={i % 3} />
          <span className="tabular mt-6 font-mono text-[12.5px] text-accent-ink">{String(i + 1).padStart(2, "0")}</span>
          <h3 className="mt-2 text-title">{m.title}</h3>
          <p className="mt-2.5 text-[15px] leading-relaxed text-fg-muted">{m.body}</p>
          {m.bestFor ? (
            <div className="mt-auto pt-6">
              <p className="border-t border-line pt-4 text-[14px] leading-snug text-fg">
                <span className="block text-[12px] font-semibold uppercase tracking-[0.08em] text-fg-subtle">{bestForLabel}</span>
                <span className="mt-1.5 block">{m.bestFor}</span>
              </p>
            </div>
          ) : null}
        </Reveal>
      ))}
    </ol>
  );
}

function Glyph({ kind }: { kind: number }) {
  return (
    <svg aria-hidden viewBox="0 0 160 32" className="h-8 w-full max-w-[200px]">
      <line x1="0" y1="28" x2="160" y2="28" className="stroke-line-strong" strokeWidth={1} />
      {kind === 0 ? (
        <>
          <rect x="16" y="10" width="112" height="12" rx="3" className="fill-accent-ink" />
          <line x1="16" y1="4" x2="16" y2="28" className="stroke-fg-subtle" strokeWidth={1.2} />
          <line x1="128" y1="4" x2="128" y2="28" className="stroke-fg-subtle" strokeWidth={1.2} />
        </>
      ) : kind === 1 ? (
        [0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={4 + i * 26} y={12} width={20} height={10} rx={2.5} className={i < 4 ? "fill-accent-ink" : "fill-accent-ink/35"} />)
      ) : (
        [0, 1, 2, 3].map((i) => <rect key={i} x={8 + i * 38} y={22 - (i + 1) * 4.5} width={30} height={(i + 1) * 4.5} rx={2.5} className="fill-accent-ink" opacity={0.45 + i * 0.18} />)
      )}
    </svg>
  );
}
