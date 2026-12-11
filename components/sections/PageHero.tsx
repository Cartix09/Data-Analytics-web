import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { cn } from "@/lib/cn";

interface Props {
  kicker?: string;
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  breadcrumbs?: { href: string; label: string }[];
  breadcrumbLabel?: string;
  aside?: ReactNode;
  children?: ReactNode;
  className?: string;
}

/**
 * Dark page opening used by every inner page. Entrance runs in CSS on first
 * paint (no hydration swap), staggered 60ms per line.
 */
export function PageHero({ kicker, title, subtitle, actions, breadcrumbs, breadcrumbLabel = "Breadcrumb", aside, children, className }: Props) {
  return (
    <section className={cn("surface-dark relative overflow-hidden pb-16 pt-[calc(var(--header-h)+3rem)] sm:pb-20 lg:pt-[calc(var(--header-h)+4.5rem)]", className)}>
      <div aria-hidden className="chart-paper pointer-events-none absolute inset-0" />
      <Container className="relative">
        <div className={cn("grid gap-12", aside ? "lg:grid-cols-12 lg:items-end" : undefined)}>
          <div className={cn(aside ? "lg:col-span-7" : "max-w-[52rem]")}>
            {breadcrumbs?.length ? (
              <nav aria-label={breadcrumbLabel} className="enter mb-6" style={{ ["--d" as string]: "0ms" }}>
                <ol className="flex flex-wrap items-center gap-1.5 text-[13px] text-fg-inverse-muted">
                  {breadcrumbs.map((b, i) => (
                    <li key={b.href} className="inline-flex items-center gap-1.5">
                      {i > 0 ? <ChevronRight className="h-3.5 w-3.5 opacity-60" aria-hidden /> : null}
                      {i < breadcrumbs.length - 1 ? (
                        <Link href={b.href} className="hover:text-fg-inverse">
                          {b.label}
                        </Link>
                      ) : (
                        <span aria-current="page" className="text-fg-inverse">
                          {b.label}
                        </span>
                      )}
                    </li>
                  ))}
                </ol>
              </nav>
            ) : null}
            {kicker ? (
              <p className="kicker enter text-accent" style={{ ["--d" as string]: "40ms" }}>
                {kicker}
              </p>
            ) : null}
            <h1 className="enter mt-5 text-display-lg" style={{ ["--d" as string]: "90ms" }}>
              {title}
            </h1>
            {subtitle ? (
              <p className="enter mt-6 max-w-[40rem] text-lead text-fg-inverse-muted" style={{ ["--d" as string]: "150ms" }}>
                {subtitle}
              </p>
            ) : null}
            {actions ? (
              <div className="enter mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap" style={{ ["--d" as string]: "210ms" }}>
                {actions}
              </div>
            ) : null}
          </div>
          {aside ? (
            <div className="enter-panel lg:col-span-5" style={{ ["--d" as string]: "200ms" }}>
              {aside}
            </div>
          ) : null}
        </div>
        {children}
      </Container>
    </section>
  );
}
