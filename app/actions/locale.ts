"use server";

import { cookies } from "next/headers";
import { LOCALE_COOKIE, LOCALE_MAX_AGE, isLocale } from "@/lib/locale";
import { isSecureRequest } from "@/lib/secure-request";

/**
 * Persists the chosen language. The client calls router.refresh() after
 * this resolves, which re-renders the current route on the server with the
 * new cookie while keeping scroll position and client state.
 */
export async function setLocale(locale: string): Promise<void> {
  if (!isLocale(locale)) return;
  const store = await cookies();
  store.set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: LOCALE_MAX_AGE,
    sameSite: "lax",
    secure: await isSecureRequest(),
  });
}
