import Link from "@/components/ui/DynamicLink";
import type { Locale } from "@/content/types";
import type { Dictionary } from "@/content/i18n/en";
import { Logo } from "@/components/ui/Logo";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { cn } from "@/lib/cn";
import { AccountMenu } from "./AccountMenu";

/**
 * The learning area's own header: the ANLYTICS mark back to the website,
 * the student's courses and notes, language, account. Slimmer than the
 * website header so lessons get the screen.
 */
export function LearnHeader({ locale, dict, user, current, children }: { locale: Locale; dict: Dictionary; user?: { email: string; name: string } | null; current?: "courses" | "notes"; children?: React.ReactNode }) {
  const t = dict.learn.app;
  const links = [
    { href: "/learn", label: t.nav.courses, current: current === "courses" },
    { href: "/learn/notes", label: t.nav.notes, current: current === "notes" },
  ];
  return (
    <>
    <a href="#main" className="skip-link">
      {dict.nav.skipToContent}
    </a>
    <header className="sticky top-0 z-40 border-b border-white/10 bg-ink text-fg-inverse">
      <div className="mx-auto flex h-14 max-w-[90rem] items-center gap-3 px-4 sm:gap-5 sm:px-6">
        <Logo label={dict.nav.home} className="shrink-0" />
        <Link href="/learn" className="hidden border-l border-white/15 pl-4 text-[14px] text-fg-inverse-muted transition-colors hover:text-fg-inverse md:block">
          {t.label}
        </Link>
        {children ? <div className="min-w-0 flex-1">{children}</div> : <div className="flex-1" />}
        {user ? (
          <nav aria-label={t.label} className="hidden items-center gap-1 sm:flex">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                aria-current={l.current ? "page" : undefined}
                className={cn("relative rounded-md px-3 py-2 text-[14px] transition-colors hover:bg-white/10", l.current ? "text-fg-inverse" : "text-fg-inverse-muted")}
              >
                {l.label}
                {l.current ? <span aria-hidden className="absolute inset-x-3 -bottom-[9px] h-0.5 rounded-full bg-accent" /> : null}
              </Link>
            ))}
          </nav>
        ) : null}
        <LanguageSwitcher locale={locale} label={dict.nav.language} pendingLabel={dict.nav.switchingLanguage} className={user ? "hidden sm:grid" : undefined} />
        {user ? (
          <AccountMenu
            email={user.email}
            name={user.name}
            links={links}
            labels={{ account: t.nav.account, menu: t.nav.menu, signOut: dict.learn.dashboard.signOut, site: t.nav.site }}
            language={<LanguageSwitcher locale={locale} label={dict.nav.language} pendingLabel={dict.nav.switchingLanguage} />}
          />
        ) : (
          <Link href="/" className="text-[14px] text-fg-inverse-muted hover:text-fg-inverse">
            {t.nav.site}
          </Link>
        )}
      </div>
    </header>
    </>
  );
}
