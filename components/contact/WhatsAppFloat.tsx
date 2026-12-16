"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { cn } from "@/lib/cn";
import { waHref, type WhatsAppConfig } from "@/lib/whatsapp";
import type { Locale } from "@/content/types";

/** Pages with their own prominent WhatsApp option, or where a floating button would get in the way. */
const HIDDEN_ON = [/^\/contact/, /^\/learn/, /^\/login/];

/**
 * A small, quiet WhatsApp button in the corner. It appears after the first
 * screen, and steps aside while a form or the footer is on screen, so it
 * never covers a field, a chart or the footer links. Not shown on the
 * contact page, the student portal or sign-in.
 */
export function WhatsAppFloat({ config, locale, courses, label }: { config: WhatsAppConfig; locale: Locale; courses: Record<string, string>; label: string }) {
  const pathname = usePathname() ?? "/";
  const [scrolled, setScrolled] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const hidden = HIDDEN_ON.some((r) => r.test(pathname));

  useEffect(() => {
    if (hidden) return;
    const onScroll = () => setScrolled(window.scrollY > Math.min(480, window.innerHeight * 0.6));
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    const visible = new Set<Element>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) visible.add(e.target);
          else visible.delete(e.target);
        }
        setBlocked(visible.size > 0);
      },
      { rootMargin: "0px 0px -8% 0px" }
    );
    const watch = () => document.querySelectorAll("main form, footer, [data-direct-contact]").forEach((el) => io.observe(el));
    watch();
    // Forms can mount after the page (client components): look again once.
    const late = window.setTimeout(watch, 1200);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(late);
      io.disconnect();
    };
  }, [hidden, pathname]);

  if (hidden) return null;
  // The message follows the page: a course, consulting, corporate training, or a general question.
  const slug = pathname.match(/^\/courses\/([^/]+)/)?.[1];
  const href =
    slug && courses[slug]
      ? waHref(config, "course", locale, { course: courses[slug] })
      : waHref(config, pathname.startsWith("/consulting") ? "consulting" : pathname.startsWith("/corporate-training") ? "training" : "general", locale);
  const show = scrolled && !blocked;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label}
      tabIndex={show ? 0 : -1}
      aria-hidden={!show || undefined}
      data-wa-float
      className={cn(
        "group fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-30 inline-flex h-12 items-center gap-0 overflow-hidden rounded-full border border-white/10 bg-ink pl-[13px] pr-[13px] text-fg-inverse shadow-panel sm:right-6",
        "transition-[opacity,transform,background-color,padding,gap] duration-200 ease-out hover:bg-ink-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2",
        "motion-reduce:transition-none [@media(hover:hover)]:hover:gap-2.5 [@media(hover:hover)]:hover:pr-5",
        show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0"
      )}
    >
      <WhatsAppIcon className="h-[22px] w-[22px] shrink-0 text-accent" />
      <span className="max-w-0 whitespace-nowrap text-[14px] font-medium opacity-0 transition-[max-width,opacity] duration-200 ease-out [@media(hover:hover)]:group-hover:max-w-[16rem] [@media(hover:hover)]:group-hover:opacity-100">
        {label}
      </span>
    </a>
  );
}
