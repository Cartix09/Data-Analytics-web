import "server-only";
import { cookies } from "next/headers";
import { en, type Dictionary } from "@/content/i18n/en";
import { az } from "@/content/i18n/az";
import type { Locale } from "@/content/types";
import { DEFAULT_LOCALE, LOCALE_COOKIE, isLocale } from "@/lib/locale";

export type { Locale, Dictionary };

const dictionaries: Record<Locale, Dictionary> = { en, az };

/**
 * The visitor's language, from the `anlytics_locale` cookie. English is the
 * default. `?lang=az` links set the cookie in middleware.ts.
 */
export async function getLocale(): Promise<Locale> {
  const store = await cookies();
  const value = store.get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

export function getDict(locale: Locale): Dictionary {
  return dictionaries[locale] ?? en;
}

export { fmt } from "@/lib/locale";
