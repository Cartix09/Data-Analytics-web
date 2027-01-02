"use client";

import Link from "@/components/ui/DynamicLink";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  BookOpen, Briefcase, ClipboardList, Megaphone, ExternalLink, FolderLock, History, Home, Image as ImageIcon, Inbox, KeyRound, Languages, LayoutTemplate, LogOut, Menu, Presentation, Search, Settings, ShieldCheck, Users, Wallet, X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { Logo } from "@/components/ui/Logo";
import type { NavItem } from "./nav";

const ICONS: Record<string, typeof Home> = {
  home: Home, layout: LayoutTemplate, briefcase: Briefcase, presentation: Presentation, languages: Languages, image: ImageIcon, inbox: Inbox, clipboard: ClipboardList, folder: FolderLock,
  book: BookOpen, megaphone: Megaphone, users: Users, key: KeyRound, wallet: Wallet, shield: ShieldCheck, history: History, settings: Settings,
};

export function Shell({
  nav,
  user,
  badges,
  signOut,
  children,
}: {
  nav: { group: string; items: NavItem[] }[];
  user: { name: string; email: string; roleLabel: string };
  badges: Record<string, number>;
  signOut: () => Promise<void>;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const active = (item: NavItem) => {
    if (item.href === "/admin") return pathname === "/admin";
    // The most specific item wins (Website content vs. Consulting services).
    const all = nav.flatMap((g) => g.items).filter((i) => i.href !== "/admin" && (pathname === i.href || pathname.startsWith(`${i.href}/`)));
    const best = all.sort((a, b) => b.href.length - a.href.length)[0];
    return best?.href === item.href;
  };

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between px-5">
        <Logo href="/admin" label="ANLYTICS admin home" />
        <span className="rounded bg-white/[0.08] px-1.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-fg-inverse-muted">Admin</span>
      </div>
      <form action="/admin/search" className="px-3 pb-3">
        <label className="relative block">
          <span className="sr-only">Search students, enquiries and courses</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-inverse-muted" aria-hidden />
          <input
            name="q"
            type="search"
            placeholder="Search"
            className="h-9 w-full rounded-md border border-white/10 bg-white/[0.04] pl-9 pr-3 text-[13.5px] text-fg-inverse outline-none placeholder:text-fg-inverse-muted focus:border-accent/60 focus:ring-2 focus:ring-accent/30"
          />
        </label>
      </form>
      <nav className="flex-1 overflow-y-auto px-3 pb-4" aria-label="Admin">
        {nav.map((g) => (
          <div key={g.group || "main"} className="mt-3 first:mt-0">
            {g.group ? <p className="px-2.5 pb-1.5 pt-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-fg-inverse-muted/80">{g.group}</p> : null}
            <ul className="space-y-0.5">
              {g.items.map((item) => {
                const Icon = ICONS[item.icon] ?? Home;
                const on = active(item);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={on ? "page" : undefined}
                      className={cn(
                        "relative flex h-9 items-center gap-2.5 rounded-md px-2.5 text-[14px] transition-colors duration-150",
                        on ? "bg-white/[0.09] font-medium text-fg-inverse" : "text-fg-inverse-muted hover:bg-white/[0.05] hover:text-fg-inverse"
                      )}
                    >
                      {on ? <span className="absolute -left-3 top-2 bottom-2 w-[3px] rounded-r bg-accent" aria-hidden /> : null}
                      <Icon className="h-4 w-4 shrink-0" aria-hidden />
                      <span className="flex-1 truncate">{item.label}</span>
                      {badges[item.href] ? <span className="tabular rounded-full bg-accent px-1.5 text-[11.5px] font-semibold leading-5 text-ink">{badges[item.href]}</span> : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="border-t border-white/[0.08] p-3">
        <div className="px-2.5 py-2">
          <p className="truncate text-[13.5px] font-medium text-fg-inverse">{user.name || user.email}</p>
          <p className="truncate text-[12px] text-fg-inverse-muted">
            {user.roleLabel} · {user.email}
          </p>
        </div>
        <div className="mt-1 flex gap-1">
          <a href="/" target="_blank" rel="noopener noreferrer" className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-md text-[13px] text-fg-inverse-muted hover:bg-white/[0.05] hover:text-fg-inverse">
            <ExternalLink className="h-3.5 w-3.5" aria-hidden /> View site
          </a>
          <form action={signOut} className="flex-1">
            <button type="submit" className="flex h-9 w-full items-center justify-center gap-1.5 rounded-md text-[13px] text-fg-inverse-muted hover:bg-white/[0.05] hover:text-fg-inverse">
              <LogOut className="h-3.5 w-3.5" aria-hidden /> Sign out
            </button>
          </form>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-paper text-fg">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 bg-ink lg:block">{sidebar}</aside>
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-white/90 px-4 backdrop-blur lg:hidden">
        <button type="button" onClick={() => setOpen(true)} className="-ml-2 inline-flex h-10 w-10 items-center justify-center rounded-md hover:bg-paper-2" aria-label="Open menu" aria-expanded={open}>
          <Menu className="h-5 w-5" />
        </button>
        <Logo variant="dark" href="/admin" label="ANLYTICS admin home" />
        <span className="w-10" />
      </div>
      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" className="absolute inset-0 bg-ink/50" onClick={() => setOpen(false)} aria-label="Close menu" />
          <div className="drawer-in absolute inset-y-0 left-0 w-[min(18rem,85vw)] bg-ink shadow-panel">
            <button type="button" onClick={() => setOpen(false)} className="absolute right-2 top-3 z-10 inline-flex h-10 w-10 items-center justify-center rounded-md text-fg-inverse-muted hover:text-fg-inverse" aria-label="Close menu">
              <X className="h-5 w-5" />
            </button>
            {sidebar}
          </div>
        </div>
      ) : null}
      <main id="main" className="lg:pl-64">
        <div className="mx-auto w-full max-w-[84rem] px-4 py-6 sm:px-6 sm:py-8 lg:px-10 lg:py-10">{children}</div>
      </main>
    </div>
  );
}
