/**
 * WhatsApp click-to-chat links (https://wa.me/<number>?text=<message>).
 *
 * The number and the pre-filled messages are edited in the admin panel
 * (Website content > Contact details and links > WhatsApp). The constants
 * below are the defaults until something is saved there; this file is the
 * only place in the code that holds the number.
 *
 * Opening a link never sends anything: WhatsApp opens with the message
 * typed in and the visitor decides whether to press Send.
 */

/** Alish's business number (Poland), as supplied by him. */
export const WHATSAPP_DEFAULT = "+48 502 909 557";

export type WaContext = "general" | "course" | "consulting" | "training" | "portal";

type Localized = { en: string; az: string };

export const WA_DEFAULTS: Record<WaContext, Localized> = {
  course: {
    en: "Hello Alish, I am interested in the {course} course and would like to learn more about the programme.",
    az: "Salam, Alish. {course} kursu ilə maraqlanıram və proqram haqqında daha ətraflı məlumat almaq istərdim.",
  },
  consulting: {
    en: "Hello Alish, I would like to discuss an analytics consulting project for our company.",
    az: "Salam, Alish. Şirkətimiz üçün analitika konsaltinqi layihəsini müzakirə etmək istərdim.",
  },
  training: {
    en: "Hello Alish, I would like to discuss corporate training in data analytics for our team.",
    az: "Salam, Alish. Komandamız üçün data analitikası üzrə korporativ təlimi müzakirə etmək istərdim.",
  },
  general: {
    en: "Hello Alish, I have a question about ANLYTICS.",
    az: "Salam, Alish. ANLYTICS ilə bağlı bir sualım var.",
  },
  portal: {
    en: "Hello Alish, I am a student on the {course} course and have a question.",
    az: "Salam, Alish. {course} kursunun tələbəsiyəm və bir sualım var.",
  },
};

export interface WhatsAppConfig {
  /** As entered, for display ("+48 502 909 557"). */
  number: string;
  /** Digits only, as wa.me expects them (no +, spaces or leading zeros). */
  digits: string;
  /** Show the small floating button on public pages. */
  floating: boolean;
  /** Admin overrides per context and language; empty means the default above. */
  messages: Partial<Record<WaContext, Partial<Localized>>>;
}

/** Digits of a valid international number, or null. */
export function waDigits(raw: string | undefined | null): string | null {
  if (!raw || !/^\+?[\d\s().-]+$/.test(raw.trim())) return null;
  const d = raw.replace(/\D/g, "");
  return d.length >= 8 && d.length <= 15 && !d.startsWith("0") ? d : null;
}

/** The pre-filled message for a page, in the visitor's language. */
export function waMessage(cfg: Pick<WhatsAppConfig, "messages">, ctx: WaContext, locale: "en" | "az", vars: { course?: string } = {}): string {
  // A course message without a course name falls back to the general one.
  const use: WaContext = (ctx === "course" || ctx === "portal") && !vars.course ? "general" : ctx;
  const custom = cfg.messages[use]?.[locale]?.trim();
  const text = custom || WA_DEFAULTS[use][locale];
  return text.replace(/\{course\}/g, vars.course ?? "").replace(/\s{2,}/g, " ").trim();
}

export function waHref(cfg: WhatsAppConfig, ctx: WaContext, locale: "en" | "az", vars: { course?: string } = {}): string {
  return `https://wa.me/${cfg.digits}?text=${encodeURIComponent(waMessage(cfg, ctx, locale, vars))}`;
}

/** wa.me link to someone else's number (an applicant), without a message. */
export function waContactHref(raw: string | null | undefined): string | null {
  const d = waDigits(raw);
  return d ? `https://wa.me/${d}` : null;
}
