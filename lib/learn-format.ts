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
