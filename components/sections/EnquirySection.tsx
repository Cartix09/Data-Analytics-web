import { cn } from "@/lib/cn";
import { CalendarClock, Check, Linkedin, Mail } from "lucide-react";
import type { Dictionary } from "@/content/i18n/en";
import type { Locale } from "@/content/types";
import { Section } from "@/components/ui/Section";
import { Kicker } from "@/components/ui/Kicker";
import { Reveal } from "@/components/motion/Reveal";
import { ProjectEnquiryForm } from "@/components/forms/ProjectEnquiryForm";
import { DirectContactPanel } from "@/components/forms/FormStatus";
import { bookingHref } from "@/lib/booking";
import type { SiteConfig } from "@/lib/content";
import { waHref } from "@/lib/whatsapp";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";

interface Props {
  dict: Dictionary;
  locale: Locale;
  copy: { eyebrow: string; title: string; body: string; points?: string[] };
  areas: { slug: string; title: string }[];
  initialArea?: string;
  site: SiteConfig;
  id?: string;
  /** Which WhatsApp message and booking label fit the page. */
  topic?: "consulting" | "training";
}

/**
 * Project enquiry block: the form, plus the honest alternatives. The "book a
 * call" card appears only when a working booking page is configured, the
 * email card only when a public mailbox is confirmed (LinkedIn otherwise),
 * and the form only when a delivery channel is configured.
 */
export function EnquirySection({ dict, locale, copy, areas, initialArea, site, id = "enquiry", topic = "consulting" }: Props) {
  const c = dict.contactPage;
  const d = dict.forms.direct;
  const book = bookingHref(site);
  const external = book.startsWith("http");
  const contact = site.contact;
  const wa = site.whatsapp;
  const waDirect = wa ? { href: waHref(wa, topic, locale), label: topic === "training" ? dict.whatsapp.training : dict.whatsapp.consulting, number: wa.number } : null;
  return (
    <Section id={id} tone="paper" aria-labelledby={`${id}-title`}>
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
        <Reveal className="lg:col-span-5">
          <Kicker>{copy.eyebrow}</Kicker>
          <h2 id={`${id}-title`} className="mt-4 text-display-sm">
            {copy.title}
          </h2>
          <p className="mt-5 text-[16.5px] leading-relaxed text-fg-muted">{copy.body}</p>
          {copy.points?.length ? (
            <ul className="mt-8 space-y-3">
              {copy.points.map((p) => (
                <li key={p} className="flex items-start gap-3 text-[15.5px]">
                  <Check className="mt-1 h-4 w-4 shrink-0 text-accent-ink" aria-hidden />
                  {p}
                </li>
              ))}
            </ul>
          ) : null}
          <div className="mt-10 flex flex-col gap-3">
            {external ? (
              <a href={book} target="_blank" rel="noopener noreferrer" className="lift group flex items-center gap-4 rounded-xl border border-line bg-white p-5">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-accent-wash text-accent-ink">
                  <CalendarClock className="h-5 w-5" aria-hidden />
                </span>
                <span>
                  <span className="block text-[13px] text-fg-muted">{c.callTitle}</span>
                  <span className="block text-[15.5px] font-medium">{topic === "training" ? dict.booking.training : dict.booking.discovery}</span>
                </span>
              </a>
            ) : null}
            {waDirect ? (
              <a href={waDirect.href} target="_blank" rel="noopener noreferrer" className="lift group flex items-center gap-4 rounded-xl border border-line bg-white p-5" data-wa-card>
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-accent-wash text-accent-ink">
                  <WhatsAppIcon className="h-5 w-5" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[13px] text-fg-muted">WhatsApp · {waDirect.number}</span>
                  <span className="block text-[15.5px] font-medium">{waDirect.label}</span>
                </span>
              </a>
            ) : null}
            {!site.formsLive ? null : contact.email ? (
              <a href={`mailto:${contact.email}`} className="lift group flex items-center gap-4 rounded-xl border border-line bg-white p-5">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-accent-wash text-accent-ink">
                  <Mail className="h-5 w-5" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block text-[13px] text-fg-muted">{c.emailTitle}</span>
                  <span className="block break-all text-[15.5px] font-medium">{contact.email}</span>
                </span>
              </a>
            ) : (
              <a href={contact.linkedin} target="_blank" rel="noopener noreferrer" className="lift group flex items-center gap-4 rounded-xl border border-line bg-white p-5">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-accent-wash text-accent-ink">
                  <Linkedin className="h-5 w-5" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block text-[13px] text-fg-muted">{d.linkedinLabel}</span>
                  <span className="block text-[15.5px] font-medium">{d.linkedin}</span>
                </span>
              </a>
            )}
          </div>
        </Reveal>
        <Reveal delay={80} className={cn("rounded-xl border border-line bg-white p-6 shadow-card sm:p-9 lg:col-span-7", !site.formsLive && "lg:self-start")}>
          {site.formsLive ? (
            <ProjectEnquiryForm key={initialArea ?? "none"} t={dict.forms} common={dict.common} locale={locale} contact={contact} areas={areas} initialArea={initialArea} idPrefix={id} />
          ) : (
            <DirectContactPanel contact={contact} t={d} book={book} whatsapp={waDirect} />
          )}
        </Reveal>
      </div>
    </Section>
  );
}
