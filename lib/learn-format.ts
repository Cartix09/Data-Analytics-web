import type { Locale } from "@/content/types";
import { fmt } from "@/lib/locale";

/** Formatting shared by the learning pages (server and browser). */

export const money = (minor: number, currency: string) => {
  const v = minor / 100;
  return `${Number.isInteger(v) ? v : v.toFixed(2)} ${currency}`;
};

const intlLocale = (l: Locale) => (l === "az" ? "az" : "en-GB");

/** A calendar date (YYYY-MM-DD, or a time in ms) as "12 January 2027". */
export const longDate = (value: string | number, locale: Locale) =>
  new Intl.DateTimeFormat(intlLocale(locale), { day: "numeric", month: "long", year: "numeric", timeZone: typeof value === "string" ? "UTC" : "Asia/Baku" }).format(
    typeof value === "string" ? new Date(`${value}T00:00:00Z`) : new Date(value)
  );

export const shortDate = (value: string | number, locale: Locale) =>
  new Intl.DateTimeFormat(intlLocale(locale), { day: "numeric", month: "short", timeZone: typeof value === "string" ? "UTC" : "Asia/Baku" }).format(typeof value === "string" ? new Date(`${value}T00:00:00Z`) : new Date(value));

/** "45 min" or "2 h 10 min". */
export const studyTime = (minutes: number, t: { minutes: string; hoursMinutes: string }) =>
  minutes < 60 ? fmt(t.minutes, { n: Math.round(minutes) }) : fmt(t.hoursMinutes, { h: Math.floor(minutes / 60), m: Math.round(minutes % 60) });

export const percent = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

/* ---- Prices and module access (admin forms and their server checks) ---- */

export const CURRENCIES = ["AZN", "USD", "EUR", "PLN"] as const;

/** "390" or "390.50" to minor units; null when empty; undefined when it is not a price. */
export function parsePrice(input: string): number | null | undefined {
  const s = input.trim().replace(",", ".");
  if (!s) return null;
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(s)) return undefined;
  return Math.round(Number(s) * 100);
}

/** Minor units back to the text of a price field. */
export const priceInput = (minor: number | null) => (minor === null ? "" : Number.isInteger(minor / 100) ? String(minor / 100) : (minor / 100).toFixed(2));

export interface ModuleAccessInput {
  releaseOn: string;
  free: boolean;
  price: string;
}

/** What is wrong with a module's access settings, in plain words; null when they are fine. */
export function moduleAccessProblem(input: ModuleAccessInput): string | null {
  if (input.releaseOn && (!/^\d{4}-\d{2}-\d{2}$/.test(input.releaseOn) || Number.isNaN(Date.parse(`${input.releaseOn}T00:00:00Z`)))) return "Choose the release date from the calendar.";
  if (parsePrice(input.price) === undefined) return "Enter the module price as a number, for example 90.";
  return null;
}
