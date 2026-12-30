import type { Locale } from "@/content/types";

/** Client-safe locale constants (no server imports). */
export const LOCALES: Locale[] = ["en", "az"];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "anlytics_locale";
export const LOCALE_MAX_AGE = 60 * 60 * 24 * 365;
/** Set by middleware for pages whose language is fixed by their address (/bootcamp, /bootcamp/en). */
export const PAGE_LANG_HEADER = "x-anl-page-lang";

export function isLocale(value: unknown): value is Locale {
  return value === "en" || value === "az";
}

export function fmt(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ""));
}
