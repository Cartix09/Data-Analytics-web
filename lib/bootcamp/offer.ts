import type { BcLocale, BootcampCopy, BootcampModule, BootcampSettings, Intent } from "@/content/bootcamp/types";

/** What the page shows right now, derived from the settings and the date. */
export interface OfferState {
  phase: "upcoming" | "open" | "closed";
  /** The early registration price applies. */
  early: boolean;
  /** The price to pay today. */
  price: number;
  regularPrice: number;
  currency: string;
  /** The early bonus is offered (only while the early price applies). */
  bonus: boolean;
  /** Early places, when a seat limit is set. */
  seats?: number;
  /** Places left, only when the settings say to show a count. */
  seatsLeft?: number;
  /** Last day of the early price, YYYY-MM-DD. */
  earlyEndsOn?: string;
  startsOn?: string;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Baku is UTC+4 all year (no daylight saving). */
const bakuStart = (day: string) => new Date(`${day}T00:00:00+04:00`).getTime();
const bakuEnd = (day: string) => new Date(`${day}T23:59:59.999+04:00`).getTime();

export function offerState(s: BootcampSettings, now: Date = new Date()): OfferState {
  const t = now.getTime();
  const startsOn = s.startsOn && DAY.test(s.startsOn) ? s.startsOn : undefined;
  const endsOn = s.endsOn && DAY.test(s.endsOn) ? s.endsOn : undefined;
  const earlyEndsOn = s.early.endsOn && DAY.test(s.early.endsOn) ? s.early.endsOn : undefined;

  const phase: OfferState["phase"] = s.status === "closed" || (endsOn && t > bakuEnd(endsOn)) ? "closed" : startsOn && t < bakuStart(startsOn) ? "upcoming" : "open";

  const seats = s.early.seats && s.early.seats > 0 ? Math.floor(s.early.seats) : undefined;
  const taken = Math.max(0, Math.floor(s.availability.taken || 0));
  const seatsFull = seats !== undefined && taken >= seats;
  const early = phase !== "closed" && s.early.enabled && s.early.price > 0 && s.early.price < s.regularPrice && !seatsFull && !(earlyEndsOn && t > bakuEnd(earlyEndsOn));

  return {
    phase,
    early,
    price: early ? s.early.price : s.regularPrice,
    regularPrice: s.regularPrice,
    currency: s.currency,
    bonus: early && s.bonusEnabled,
    seats,
    seatsLeft: early && seats !== undefined && s.availability.show ? Math.max(0, seats - taken) : undefined,
    earlyEndsOn: early ? earlyEndsOn : undefined,
    startsOn,
  };
}

/** "{name}" placeholders. Unknown names are left as they are. */
export function fill(template: string, values: Record<string, string | number | undefined>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (values[k] === undefined ? m : String(values[k])));
}

export const money = (amount: number, currency: string) => `${amount} ${currency}`;

/** 15 yanvar 2027 / 15 January 2027 */
export function formatDay(day: string, copy: BootcampCopy): string {
  const [y, m, d] = day.split("-").map(Number);
  return `${d} ${copy.dates.months[m - 1] ?? ""} ${y}`;
}

/** The pre-filled WhatsApp/Instagram message for an intent. */
export function buildMessage(
  copy: Pick<BootcampCopy, "messages" | "meta"> & { modules: BootcampModule[] },
  intent: Intent,
  picked: number[],
  source?: string
): string {
  const word = copy.meta.htmlLang === "en" ? "Module" : "Modul";
  const names = picked
    .slice()
    .sort((a, b) => a - b)
    .map((n) => {
      const m = copy.modules.find((x) => x.n === n);
      return m ? `${word} ${n} (${m.title})` : "";
    })
    .filter(Boolean)
    .join(", ");
  const base = intent === "modules" ? fill(copy.messages.modules, { modules: names || "…" }) : copy.messages[intent];
  return source ? `${base}\n\n${fill(copy.messages.source, { source })}` : base;
}

export const whatsappHref = (digits: string, text: string) => `https://wa.me/${digits.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;

export const localePath = (locale: BcLocale) => (locale === "az" ? "/bootcamp" : "/bootcamp/en");
