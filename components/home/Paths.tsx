import { Check } from "lucide-react";
import type { Dictionary } from "@/content/i18n/en";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/motion/Reveal";

/** The two audiences side by side in one panel; rows aligned with subgrid. */
export function Paths({ t }: { t: Dictionary["home"]["paths"] }) {
  const sides = [
    { key: "business", d: t.business, href: "/consulting", cta: t.business.cta, primary: true },
    { key: "learn", d: t.learn, href: "/courses", cta: t.learn.cta, primary: false },
  ] as const;
  return (
    <div className="grid overflow-hidden rounded-xl border border-line bg-white lg:grid-cols-2">
      {sides.map((s, i) => (
        <Reveal
          key={s.key}
          delay={i * 80}
          className={`subgrid-card [--rows:5] p-7 sm:p-10 ${i === 1 ? "border-t border-line bg-paper/60 lg:border-l lg:border-t-0" : ""}`}
        >
          <p className={`kicker ${s.primary ? "text-accent-ink" : "text-fg-muted"}`}>{s.d.label}</p>
          <h3 className="mt-5 text-display-sm">{s.d.title}</h3>
          <p className="mt-4 text-[16px] leading-relaxed text-fg-muted">{s.d.body}</p>
          <ul className="mt-7 grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {s.d.items.map((it) => (
              <li key={it} className="flex items-start gap-2.5 text-[15px]">
                <Check className="mt-[3px] h-4 w-4 shrink-0 text-accent-ink" aria-hidden />
                {it}
              </li>
            ))}
          </ul>
          <div className="mt-9">
            <Button href={s.href} variant={s.primary ? "primary" : "secondary"} arrow>
              {s.cta}
            </Button>
          </div>
        </Reveal>
      ))}
    </div>
  );
}
