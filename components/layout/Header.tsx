"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { Button } from "@/components/ui/Button";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import type { Dictionary } from "@/content/i18n/en";
import type { Locale } from "@/content/types";
import { cn } from "@/lib/cn";

interface Props {
  locale: Locale;
  nav: Dictionary["nav"];
  /** Where the header's call to action leads (the project enquiry). */
  ctaHref: string;
  /** WhatsApp contact for the mobile menu, when turned on. */
  whatsapp?: { href: string; label: string; number: string } | null;
}

export function Header({ locale, nav, ctaHref, whatsapp }: Props) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLDivElement>(null);

  // Business first. Contact sits in the mobile menu; on wider screens the
  // call to action leads there.
  const links = [
    { href: "/consulting", label: nav.consulting },
    { href: "/corporate-training", label: nav.training },
    { href: "/courses", label: nav.courses },
    { href: "/resources", label: nav.resources },
    { href: "/about", label: nav.about },
  ];
  const sheetLinks = [...links, { href: "/contact", label: nav.contact }];
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  // Solid bar once the page moves. One passive listener, state changes only at the threshold.
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      setScrolled(window.scrollY > 8);
    };
    update();
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  const close = useCallback((restoreFocus = true) => {
    setOpen(false);
    if (restoreFocus) menuButton.current?.focus();
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  // Scroll lock that also holds on iOS Safari, plus Escape, focus trap and auto-close on desktop widths.
  useEffect(() => {
    if (!open) return;
    const y = window.scrollY;
    const b = document.body.style;
    const prev = { position: b.position, top: b.top, left: b.left, right: b.right, width: b.width };
    Object.assign(b, { position: "fixed", top: `-${y}px`, left: "0", right: "0", width: "100%" });

    const first = sheet.current?.querySelector<HTMLElement>("a,button");
    first?.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return close();
      if (e.key !== "Tab" || !sheet.current) return;
      const items = Array.from(sheet.current.querySelectorAll<HTMLElement>("a[href],button:not([disabled])"));
      const all = [menuButton.current, ...items].filter(Boolean) as HTMLElement[];
      const i = all.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey && i <= 0) {
        e.preventDefault();
        all[all.length - 1].focus();
      } else if (!e.shiftKey && i === all.length - 1) {
        e.preventDefault();
        all[0].focus();
      }
    };
    const mq = window.matchMedia("(min-width: 1024px)");
    const onMq = () => mq.matches && close(false);
    document.addEventListener("keydown", onKey);
    mq.addEventListener("change", onMq);
    return () => {
      Object.assign(b, prev);
      window.scrollTo({ top: y, behavior: "instant" as ScrollBehavior });
      document.removeEventListener("keydown", onKey);
      mq.removeEventListener("change", onMq);
    };
  }, [open, close]);

  const solid = scrolled || open;

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 h-[var(--header-h)] border-b transition-[background-color,border-color] duration-300",
          solid ? "border-white/[0.08] bg-ink/[0.94] supports-[backdrop-filter]:bg-ink/[0.82] supports-[backdrop-filter]:backdrop-blur-md" : "border-transparent bg-transparent"
        )}
      >
        <div className="mx-auto flex h-full w-full max-w-content items-center gap-6 px-5 sm:px-8 lg:px-10">
          <Logo label={nav.home} />

          <nav aria-label={nav.primary} className="ml-6 hidden lg:block">
            <ul className="flex items-center gap-1">
              {links.map((l) => {
                const active = isActive(l.href);
                return (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative inline-flex h-9 items-center rounded-md px-3 text-[14px] font-medium transition-colors duration-200",
                        active ? "text-fg-inverse" : "text-fg-inverse-muted hover:text-fg-inverse"
                      )}
                    >
                      {l.label}
                      <span
                        aria-hidden
                        className={cn(
                          "absolute inset-x-3 -bottom-[1px] h-[2px] origin-left rounded-full bg-accent transition-transform duration-300 ease-out",
                          active ? "scale-x-100" : "scale-x-0"
                        )}
                      />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="ml-auto flex items-center gap-3">
            <LanguageSwitcher locale={locale} label={nav.language} pendingLabel={nav.switchingLanguage} className="hidden sm:grid" />
            <Link
              href="/login"
              className={cn(
                "hidden h-9 items-center rounded-md px-2 text-[14px] font-medium transition-colors xl:inline-flex",
                isActive("/login") || isActive("/learn") ? "text-fg-inverse" : "text-fg-inverse-muted hover:text-fg-inverse"
              )}
            >
              {nav.studentLogin}
            </Link>
            <Button href={ctaHref} variant="accent" size="sm" className="hidden px-3 min-[360px]:inline-flex">
              <span className="xl:hidden">{nav.discussShort}</span>
              <span className="hidden xl:inline">{nav.discuss}</span>
            </Button>
            <button
              ref={menuButton}
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? nav.closeMenu : nav.openMenu}
              className="press -mr-2 inline-flex h-10 w-10 items-center justify-center rounded-md text-fg-inverse lg:hidden"
            >
              <span className="relative h-5 w-5">
                <Menu className={cn("absolute inset-0 h-5 w-5 transition-[opacity,transform] duration-200", open ? "rotate-45 scale-75 opacity-0" : "opacity-100")} aria-hidden />
                <X className={cn("absolute inset-0 h-5 w-5 transition-[opacity,transform] duration-200", open ? "opacity-100" : "-rotate-45 scale-75 opacity-0")} aria-hidden />
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile sheet: always in the DOM for CSS transitions, inert while closed. */}
      <div
        className={cn("fixed inset-0 z-40 bg-black/50 transition-opacity duration-300 lg:hidden", open ? "opacity-100" : "pointer-events-none opacity-0")}
        aria-hidden
        onClick={() => close(false)}
      />
      <div
        id="mobile-menu"
        ref={sheet}
        inert={!open}
        className={cn(
          "fixed inset-x-0 top-0 z-40 flex h-[100dvh] flex-col overflow-y-auto overscroll-contain bg-ink pt-[var(--header-h)] text-fg-inverse shadow-panel transition-[transform,opacity] duration-[420ms] ease-drawer lg:hidden",
          open ? "translate-y-0 opacity-100" : "-translate-y-3 opacity-0 pointer-events-none"
        )}
      >
        <nav aria-label={nav.menu} className="border-t border-white/[0.08] px-5 pb-2 pt-3 sm:px-8">
          <ul>
            {sheetLinks.map((l, i) => {
              const active = isActive(l.href);
              return (
                <li key={l.href} className="border-b border-white/[0.06]" style={{ transitionDelay: open ? `${60 + i * 35}ms` : "0ms" }}>
                  <Link
                    href={l.href}
                    aria-current={active ? "page" : undefined}
                    className={cn("flex h-14 items-center justify-between text-[22px] font-semibold tracking-[-0.02em]", active ? "text-accent" : "text-fg-inverse")}
                  >
                    {l.label}
                  </Link>
                </li>
              );
            })}
            <li>
              <Link href="/login" className="flex h-14 items-center text-[17px] font-medium text-fg-inverse-muted">
                {nav.studentLogin}
              </Link>
            </li>
          </ul>
        </nav>
        <div className="mt-auto flex flex-col gap-4 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 sm:px-8">
          <div className="flex items-center justify-between">
            <span className="text-[13px] text-fg-inverse-muted">{nav.language}</span>
            <LanguageSwitcher locale={locale} label={nav.language} pendingLabel={nav.switchingLanguage} />
          </div>
          <Button href={ctaHref} variant="accent" size="lg" className="w-full" arrow>
            {nav.discuss}
          </Button>
          {whatsapp ? (
            <Button href={whatsapp.href} variant="outline-dark" size="lg" className="w-full" icon={<WhatsAppIcon className="h-4 w-4 shrink-0 text-accent" />} external>
              {whatsapp.label}
            </Button>
          ) : null}
        </div>
      </div>
    </>
  );
}
