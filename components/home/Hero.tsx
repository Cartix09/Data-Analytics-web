import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Dictionary } from "@/content/i18n/en";
import type { Locale } from "@/content/types";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Dashboard } from "@/components/dashboard/Dashboard";

interface Props {
  dict: Dictionary;
  locale: Locale;
  /** The project enquiry. */
  primaryHref: string;
}

/**
 * Text renders on the server and eases in with CSS on first paint; the
 * dashboard is the only client island. Two columns from 1280px, stacked
 * below so the dashboard is never squeezed.
 */
export function Hero({ dict, locale, primaryHref }: Props) {
  const h = dict.home.hero;
  return (
    <section className="surface-dark relative overflow-hidden pb-16 pt-[calc(var(--header-h)+2.5rem)] sm:pb-24 lg:pt-[calc(var(--header-h)+4rem)]">
      <div aria-hidden className="chart-paper pointer-events-none absolute inset-0" />
      <Container className="relative grid items-center gap-12 xl:grid-cols-[minmax(0,5fr)_minmax(0,6.4fr)] xl:gap-14">
        <div className="max-w-[40rem]">
          <p className="kicker enter text-accent">{h.eyebrow}</p>
          <h1 className="enter mt-5 text-display-hero" style={{ ["--d" as string]: "70ms" }}>
            {h.h1}
          </h1>
          <p className="enter mt-6 text-lead text-fg-inverse-muted" style={{ ["--d" as string]: "140ms" }}>
            {h.subhead}
          </p>
          <div className="enter mt-9 flex flex-col gap-3 sm:flex-row" style={{ ["--d" as string]: "210ms" }}>
            <Button href={primaryHref} variant="accent" size="lg" arrow>
              {h.primaryCta}
            </Button>
            <Button href="/consulting" variant="outline-dark" size="lg">
              {h.secondaryCta}
            </Button>
          </div>
          <p className="enter mt-5 text-[14px] text-fg-inverse-muted" style={{ ["--d" as string]: "245ms" }}>
            {h.coursesPrompt}{" "}
            <Link href="/courses" className="group inline-flex items-center gap-1 font-medium text-fg-inverse underline-offset-4 hover:underline">
              {h.coursesLink}
              <ArrowRight className="nudge-x h-3.5 w-3.5" aria-hidden />
            </Link>
          </p>
          <p className="enter mt-8 flex items-start gap-3 border-t border-white/10 pt-6 text-[14px] leading-relaxed text-fg-inverse-muted" style={{ ["--d" as string]: "280ms" }}>
            <span aria-hidden className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
            {h.microTrust}
          </p>
        </div>
        <div className="enter-panel min-w-0" style={{ ["--d" as string]: "180ms" }}>
          <Dashboard t={dict.dashboard} common={dict.common} locale={locale} variant="hero" />
        </div>
      </Container>
    </section>
  );
}
