import { CalendarClock, CircleCheck, Linkedin, Mail, TriangleAlert } from "lucide-react";
import type { Dictionary } from "@/content/i18n/en";
import type { DirectContact } from "@/lib/content";
import type { SubmitState } from "./useFormSubmit";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";

type Direct = Dictionary["forms"]["direct"];

export const contactHref = (c: DirectContact) => (c.email ? `mailto:${c.email}` : c.linkedin);

/** Inline link to the working direct channel: the public email, otherwise LinkedIn. */
export function ContactLink({ contact, t, className = "font-medium underline underline-offset-2" }: { contact: DirectContact; t: Direct; className?: string }) {
  return contact.email ? (
    <a href={`mailto:${contact.email}`} className={className}>
      {contact.email}
    </a>
  ) : (
    <a href={contact.linkedin} target="_blank" rel="noopener noreferrer" className={className}>
      {t.linkedin}
    </a>
  );
}

export function FormError({ state, errors, contact, t }: { state: SubmitState; errors: Dictionary["forms"]["errors"]; contact: DirectContact; t: Direct }) {
  if (state.status !== "error") return null;
  return (
    <div role="alert" className="flex items-start gap-2.5 rounded-md border border-danger/25 bg-danger/[0.06] px-3.5 py-3 text-[14px] text-[#9b2c25]">
      <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <p>
        {errors[state.error]}
        {state.error !== "rateLimited" ? (
          <>
            {" "}
            <ContactLink contact={contact} t={t} />
          </>
        ) : null}
      </p>
    </div>
  );
}

export function FormSuccess({ title, body, state, contact, t }: { title: string; body: string; state: SubmitState; contact?: DirectContact; t: Direct }) {
  const ref = state.status === "success" ? state.ref : undefined;
  return (
    <div role="status" className="enter flex flex-col items-start gap-3 py-4">
      <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-accent-wash text-accent-ink">
        <CircleCheck className="h-5 w-5" aria-hidden />
      </span>
      <p className="text-title font-semibold">{title}</p>
      <p className="text-[15px] leading-relaxed text-fg-muted">{body}</p>
      {ref ? (
        <p className="text-[14px] text-fg-muted">
          {t.refLabel}: <span className="tabular font-medium text-fg">{ref}</span>
        </p>
      ) : null}
      {contact ? (
        <p className="text-[14px] text-fg-muted">
          {t.urgent} <ContactLink contact={contact} t={t} className="font-medium text-accent-ink underline-offset-2 hover:underline" />
        </p>
      ) : null}
    </div>
  );
}

/**
 * Shown instead of a form when no delivery channel is configured, so nobody
 * fills in a form that cannot reach us. Lists only channels that work.
 */
export function DirectContactPanel({ contact, t, book, whatsapp }: { contact: DirectContact; t: Direct; book?: string; whatsapp?: { href: string; label: string; number: string } | null }) {
  const card = "lift group flex items-center gap-4 rounded-xl border border-line bg-white p-5";
  const icon = "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-accent-wash text-accent-ink";
  return (
    <div data-direct-contact>
      <p className="text-title font-semibold">{t.unavailableTitle}</p>
      <p className="mt-2 text-[15px] leading-relaxed text-fg-muted">{t.unavailableBody}</p>
      <div className="mt-6 flex flex-col gap-3">
        {book?.startsWith("http") ? (
          <a href={book} target="_blank" rel="noopener noreferrer" className={card}>
            <span className={icon}>
              <CalendarClock className="h-5 w-5" aria-hidden />
            </span>
            <span className="text-[15.5px] font-medium">{t.callLabel}</span>
          </a>
        ) : null}
        {whatsapp ? (
          <a href={whatsapp.href} target="_blank" rel="noopener noreferrer" className={card}>
            <span className={icon}>
              <WhatsAppIcon className="h-5 w-5" />
            </span>
            <span className="min-w-0">
              <span className="block text-[13px] text-fg-muted">{whatsapp.label}</span>
              <span className="block text-[15.5px] font-medium">{whatsapp.number}</span>
            </span>
          </a>
        ) : null}
        {contact.email ? (
          <a href={`mailto:${contact.email}`} className={card}>
            <span className={icon}>
              <Mail className="h-5 w-5" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block text-[13px] text-fg-muted">{t.emailLabel}</span>
              <span className="block break-all text-[15.5px] font-medium">{contact.email}</span>
            </span>
          </a>
        ) : null}
        <a href={contact.linkedin} target="_blank" rel="noopener noreferrer" className={card}>
          <span className={icon}>
            <Linkedin className="h-5 w-5" aria-hidden />
          </span>
          <span className="min-w-0">
            <span className="block text-[13px] text-fg-muted">{t.linkedinLabel}</span>
            <span className="block text-[15.5px] font-medium">{t.linkedin}</span>
          </span>
        </a>
      </div>
    </div>
  );
}

/** Off-screen field that only bots fill in. */
export function Honeypot({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
      <label>
        Website
        <input tabIndex={-1} autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} name="website" />
      </label>
    </div>
  );
}
