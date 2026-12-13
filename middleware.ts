import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_COOKIE, LOCALE_MAX_AGE, isLocale } from "@/lib/locale";

/**
 * Shareable language links: /any/path?lang=az stores the preference and
 * redirects to the clean URL. Runs only for requests carrying ?lang.
 */
export function middleware(req: NextRequest) {
  const lang = req.nextUrl.searchParams.get("lang");
  if (lang === null) return NextResponse.next();
  const url = req.nextUrl.clone();
  url.searchParams.delete("lang");
  const res = NextResponse.redirect(url, 307);
  if (isLocale(lang)) {
    res.cookies.set(LOCALE_COOKIE, lang, {
      path: "/",
      maxAge: LOCALE_MAX_AGE,
      sameSite: "lax",
      secure: (req.headers.get("x-forwarded-proto") ?? req.nextUrl.protocol.replace(":", "")).split(",")[0].trim() === "https",
    });
  }
  return res;
}

export const config = {
  matcher: [
    {
      source: "/((?!api|_next|studio|favicon.svg|og).*)",
      has: [{ type: "query", key: "lang" }],
    },
  ],
};
