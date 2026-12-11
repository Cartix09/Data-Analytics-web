import { preload } from "react-dom";
import type { Locale } from "@/lib/i18n";

/**
 * Inter (SIL Open Font License 1.1, see public/fonts/LICENSE-Inter.txt),
 * self-hosted as two variable-weight subsets declared in app/globals.css.
 *
 * The files are split by unicode-range, so a page only downloads the subset
 * its text needs. English pages use the latin file only; Azerbaijani adds
 * latin-ext for ə, ğ, ş and İ. Preloading per locale keeps English pages from
 * paying for glyphs they never render, and keeps Azerbaijani letters from
 * swapping in late.
 *
 * The file names carry a content hash and are served as immutable (see
 * next.config.ts). If you replace a file, rename it and update both this list
 * and the @font-face rules in app/globals.css.
 */
export const FONT_FILES = {
  latin: "/fonts/inter-latin-586e57b3.woff2",
  latinExt: "/fonts/inter-latin-ext-5d8150c9.woff2",
} as const;

export function preloadFonts(locale: Locale) {
  const opts = { as: "font", type: "font/woff2", crossOrigin: "anonymous" } as const;
  preload(FONT_FILES.latin, opts);
  if (locale === "az") preload(FONT_FILES.latinExt, opts);
}
