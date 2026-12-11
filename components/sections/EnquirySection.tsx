import { CalendarClock, Check, Mail } from "lucide-react";
import type { Dictionary } from "@/content/i18n/en";
import type { Locale } from "@/content/types";
import { Section } from "@/components/ui/Section";
import { Kicker } from "@/components/ui/Kicker";
import { Reveal } from "@/components/motion/Reveal";
import { ProjectEnquiryForm } from "@/components/forms/ProjectEnquiryForm";

interface Props {
  dict: Dictionary;
  locale: Locale;
  copy: { eyebrow: string; title: string; body: string; points?: string[] };
  areas: { slug: string; title: string }[];
  initialArea?: string;
  email: string;
  /** External booking URL, or a local path when no booking page is configured. */
  book: string;
  id?: string;
}

/**
 * Project enquiry block: the form, plus the honest alternatives. The "book a
 * call" card appears only when a working booking page is configured.
 */
export function EnquirySection({ dict, locale, copy, areas, initialArea, email, book, id = "enquiry" }: Props) {
  const c = dict.contactPage;
  const external = book.startsWith("http");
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
                  <span className="block text-[15.5px] font-medium">{c.callCta}</span>
                </span>
              </a>
            ) : null}
            <a href={`mailto:${email}`} className="lift group flex items-center gap-4 rounded-xl border border-line bg-white p-5">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-accent-wash text-accent-ink">
                <Mail className="h-5 w-5" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block text-[13px] text-fg-muted">{c.emailTitle}</span>
                <span className="block break-all text-[15.5px] font-medium">{email}</span>
              </span>
            </a>
          </div>
        </Reveal>
        <Reveal delay={80} className="rounded-xl border border-line bg-white p-6 shadow-card sm:p-9 lg:col-span-7">
          <ProjectEnquiryForm key={initialArea ?? "none"} t={dict.forms} common={dict.common} locale={locale} email={email} areas={areas} initialArea={initialArea} idPrefix={id} />
        </Reveal>
      </div>
    </Section>
  );
}
