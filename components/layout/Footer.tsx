import Link from "next/link";
import { Instagram, Linkedin, Youtube } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { Container } from "@/components/ui/Container";
import { LanguageSwitcher } from "./LanguageSwitcher";
import type { Dictionary } from "@/content/i18n/en";
import type { Locale } from "@/content/types";
import type { SiteConfig } from "@/lib/content";

interface Props {
  dict: Dictionary;
  locale: Locale;
  site: SiteConfig;
  bookingHref: string;
}

export function Footer({ dict, locale, site, bookingHref }: Props) {
  const f = dict.footer;
  const year = new Date().getFullYear();
  const columns = [
    {
      title: f.courses,
      links: [
        { href: "/courses", label: f.links.allCourses },
        { href: "/courses/power-bi-pl-300", label: "Power BI Mastery" },
        { href: "/courses/corporate-analytics-training", label: f.links.corporateTraining },
        { href: "/login", label: f.links.studentHub },
      ],
    },
    {
      title: f.consulting,
      links: [
        { href: "/consulting#dashboard-builds", label: f.links.dashboardBuilds },
        { href: "/consulting#reporting-automation", label: f.links.reportingAutomation },
        { href: "/consulting#analytics-audit", label: f.links.analyticsAudit },
        { href: bookingHref, label: f.links.bookConsultation },
      ],
    },
    {
      title: f.company,
      links: [
        { href: "/about", label: f.links.about },
        { href: "/resources", label: f.links.journal },
        { href: "/contact", label: f.links.contact },
        { href: "/learn", label: f.links.portal },
      ],
    },
  ];
  const social = [
    { href: site.social.linkedin, label: "LinkedIn", Icon: Linkedin },
    { href: site.social.youtube, label: "YouTube", Icon: Youtube },
    { href: site.social.instagram, label: "Instagram", Icon: Instagram },
  ];

  return (
    <footer className="surface-dark border-t border-white/[0.06]">
      <Container className="pb-10 pt-16 sm:pt-20">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Logo label={dict.nav.home} />
            <p className="mt-5 max-w-sm text-[14.5px] leading-relaxed text-fg-inverse-muted">{f.tagline}</p>
            <a href={`mailto:${site.email}`} className="mt-5 inline-block text-[14.5px] text-fg-inverse underline-offset-4 hover:underline">
              {site.email}
            </a>
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:col-span-8">
            {columns.map((col) => (
              <nav key={col.title} aria-label={col.title}>
                <p className="text-[12px] font-medium uppercase tracking-[0.08em] text-fg-inverse-muted">{col.title}</p>
                <ul className="mt-4 space-y-3">
                  {col.links.map((l) => (
                    <li key={l.href + l.label}>
                      {/^https?:/.test(l.href) ? (
                        <a href={l.href} target="_blank" rel="noopener noreferrer" className="text-[14.5px] text-fg-inverse/90 transition-colors hover:text-accent">
                          {l.label}
                        </a>
                      ) : (
                        <Link href={l.href} className="text-[14.5px] text-fg-inverse/90 transition-colors hover:text-accent">
                          {l.label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <div className="mt-16 flex flex-col gap-6 border-t border-white/[0.08] pt-6 md:flex-row md:items-center md:justify-between">
          <p className="text-[13px] leading-relaxed text-fg-inverse-muted">
            © {year} ANLYTICS. {f.rights} <span aria-hidden>·</span> {f.builtBy}
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <div className="flex items-center gap-4 text-[13px] text-fg-inverse-muted">
              <Link href="/legal/privacy" className="hover:text-fg-inverse">
                {f.privacy}
              </Link>
              <Link href="/legal/terms" className="hover:text-fg-inverse">
                {f.terms}
              </Link>
            </div>
            <ul className="flex items-center gap-1">
              {social.map(({ href, label, Icon }) => (
                <li key={label}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-md text-fg-inverse-muted transition-colors hover:bg-white/[0.06] hover:text-fg-inverse"
                  >
                    <Icon className="h-[18px] w-[18px]" aria-hidden />
                  </a>
                </li>
              ))}
            </ul>
            <LanguageSwitcher locale={locale} label={f.language} pendingLabel={dict.nav.switchingLanguage} />
          </div>
        </div>
      </Container>
    </footer>
  );
}
