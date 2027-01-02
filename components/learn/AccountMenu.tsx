"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "@/components/ui/DynamicLink";
import { ChevronDown, LogOut, Menu } from "lucide-react";
import { signOut } from "@/app/actions/portal";
import { cn } from "@/lib/cn";

/** The signed-in person's menu in the learning header: who is signed in, the main links on small screens, sign out. */
export function AccountMenu({ email, name, links, labels, language }: { email: string; name: string; links: { href: string; label: string; current?: boolean }[]; labels: { account: string; menu: string; signOut: string; site: string }; language?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);
  const initial = (name || email).trim().charAt(0).toUpperCase() || "?";
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        aria-label={labels.account}
        onClick={() => setOpen((o) => !o)}
        className="flex h-10 items-center gap-2 rounded-md px-1.5 text-fg-inverse transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
      >
        <span aria-hidden className="grid h-8 w-8 place-items-center rounded-full bg-white/12 text-[13px] font-semibold sm:hidden">
          <Menu className="h-4 w-4" />
        </span>
        <span aria-hidden className="hidden h-8 w-8 place-items-center rounded-full bg-accent/20 text-[13px] font-semibold text-accent sm:grid">
          {initial}
        </span>
        <ChevronDown className={cn("hidden h-3.5 w-3.5 transition-transform sm:block", open && "rotate-180")} aria-hidden />
      </button>
      {open ? (
        <div id={id} className="absolute right-0 top-[calc(100%+6px)] z-50 w-[min(18rem,calc(100vw-2rem))] origin-top-right rounded-lg border border-line bg-white p-1.5 text-fg shadow-lift">
          <div className="px-3 pb-2.5 pt-2">
            {name ? <p className="truncate text-[14px] font-semibold">{name}</p> : null}
            <p className="truncate text-[13px] text-fg-muted">{email}</p>
          </div>
          <div className="border-t border-line pt-1.5 sm:hidden">
            {links.map((l) => (
              <Link key={l.href} href={l.href} onClick={() => setOpen(false)} aria-current={l.current ? "page" : undefined} className={cn("block rounded-md px-3 py-2.5 text-[14.5px] hover:bg-paper", l.current && "font-semibold")}>
                {l.label}
              </Link>
            ))}
            {language ? <div className="rounded-md bg-ink px-3 py-2.5">{language}</div> : null}
          </div>
          <div className="border-t border-line pt-1.5">
            <Link href="/" className="block rounded-md px-3 py-2.5 text-[14.5px] hover:bg-paper">
              {labels.site}
            </Link>
            <form action={signOut}>
              <button type="submit" className="flex w-full items-center gap-2 rounded-md px-3 py-2.5 text-left text-[14.5px] hover:bg-paper">
                <LogOut className="h-4 w-4 text-fg-muted" aria-hidden />
                {labels.signOut}
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
