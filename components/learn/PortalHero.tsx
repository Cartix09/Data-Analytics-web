import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Container } from "@/components/ui/Container";

export function PortalHero({ kicker, title, subtitle, back, aside }: { kicker: string; title: ReactNode; subtitle?: ReactNode; back?: { href: string; label: string }; aside?: ReactNode }) {
  return (
    <section className="surface-dark relative overflow-hidden pb-12 pt-[calc(var(--header-h)+2.5rem)] sm:pb-14">
      <div aria-hidden className="chart-paper pointer-events-none absolute inset-0" />
      <Container className="relative">
        {back ? (
          <Link href={back.href} className="enter mb-6 inline-flex items-center gap-1.5 text-[13.5px] text-fg-inverse-muted hover:text-fg-inverse">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> {back.label}
          </Link>
        ) : null}
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div className="max-w-3xl">
            <p className="kicker enter text-accent">{kicker}</p>
            <h1 className="enter mt-4 text-display-md" style={{ ["--d" as string]: "70ms" }}>
              {title}
            </h1>
            {subtitle ? (
              <div className="enter mt-4 text-[16px] leading-relaxed text-fg-inverse-muted" style={{ ["--d" as string]: "140ms" }}>
                {subtitle}
              </div>
            ) : null}
          </div>
          {aside ? <div className="enter shrink-0" style={{ ["--d" as string]: "200ms" }}>{aside}</div> : null}
        </div>
      </Container>
    </section>
  );
}
