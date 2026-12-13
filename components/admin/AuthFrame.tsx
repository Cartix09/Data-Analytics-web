import type { ReactNode } from "react";
import { Logo } from "@/components/ui/Logo";

/** The frame around the admin sign-in pages. */
export function AuthFrame({ title, intro, children }: { title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-paper lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="surface-dark relative hidden overflow-hidden bg-ink p-10 lg:flex lg:flex-col lg:justify-between">
        <div aria-hidden className="chart-paper pointer-events-none absolute inset-0" />
        <Logo href="/" className="relative" />
        <div className="relative max-w-md">
          <p className="kicker text-accent">Administration</p>
          <p className="mt-4 text-display-sm text-fg-inverse">Website, courses, students and enquiries in one place.</p>
        </div>
        <p className="relative text-[13px] text-fg-inverse-muted">Access is by invitation only.</p>
      </div>
      <div className="flex items-center justify-center px-5 py-12 sm:px-8">
        <div className="w-full max-w-[25rem]">
          <div className="mb-8 lg:hidden">
            <Logo variant="dark" href="/" />
          </div>
          <h1 className="text-[1.75rem] font-semibold tracking-[-0.02em]">{title}</h1>
          {intro ? <div className="mt-2 text-[14.5px] leading-relaxed text-fg-muted">{intro}</div> : null}
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
}
