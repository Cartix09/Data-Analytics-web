import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_COOKIE, LOCALE_MAX_AGE, PAGE_LANG_HEADER, isLocale } from "@/lib/locale";

/**
 * Shareable language links: /any/path?lang=az stores the preference and
 * redirects to the clean URL. Runs only for requests carrying ?lang.
 *
 * The bootcamp campaign has its language in the address (/bootcamp is
 * Azerbaijani, /bootcamp/en English): ?lang there switches address instead
 * of setting the site preference, and the page's language is passed to the
 * root layout for <html lang>.
 */
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const lang = req.nextUrl.searchParams.get("lang");

  if (pathname === "/bootcamp" || pathname.startsWith("/bootcamp/")) {
    if (lang !== null) {
      const url = req.nextUrl.clone();
      url.searchParams.delete("lang");
      if (lang === "en" && pathname === "/bootcamp") url.pathname = "/bootcamp/en";
      if (lang === "az" && pathname === "/bootcamp/en") url.pathname = "/bootcamp";
      return NextResponse.redirect(url, 307);
    }
    const headers = new Headers(req.headers);
    headers.set(PAGE_LANG_HEADER, pathname === "/bootcamp/en" || pathname.startsWith("/bootcamp/en/") ? "en" : "az");
    return NextResponse.next({ request: { headers } });
  }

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
    "/bootcamp",
    "/bootcamp/:path*",
  ],
};
