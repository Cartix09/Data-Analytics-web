import "server-only";
import { cache } from "react";
import { LINKS } from "@/content/data/shared";
import { site } from "@/content/site";
import type { ContentBundle, Course, Locale } from "@/content/types";
import { getDict, type Dictionary } from "@/lib/i18n";
import { deliveryConfigured } from "@/lib/forms";
import { loadContent } from "@/lib/cms/store";
import { applyUiOverrides } from "@/lib/cms/ui-text";
import { merge, tr, type RawHero } from "@/lib/content-merge";

/**
 * Single entry point for page content.
 *
 * Published sections come from the database (lib/cms/store.ts), edited in
 * the admin panel. For each collection:
 *   - the database has entries  -> use them, field by field in the visitor's
 *     language, falling back to the English value of the same field;
 *   - it has none (or cannot be read) -> use the typed files in
 *     content/data/<locale>.ts.
 * So the site always renders fully, and a published change shows on the
 * next page view.
 */

const fetchRaw = cache(async () => (await loadContent())?.raw ?? null);

/* ---------------------------------------------------------------- */
/* Public API                                                        */
/* ---------------------------------------------------------------- */

export const getContent = cache(async (locale: Locale): Promise<ContentBundle> => merge(await fetchRaw(), locale));

export async function getCourses(locale: Locale): Promise<Course[]> {
  const { courses } = await getContent(locale);
  return courses.filter((c) => c.published).sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
}

export async function getCourse(locale: Locale, slug: string): Promise<Course | undefined> {
  return (await getCourses(locale)).find((c) => c.slug === slug);
}

/** Every slug in either language, for static params and the sitemap. */
export async function getAllCourseSlugs(): Promise<string[]> {
  const [en, az] = await Promise.all([getCourses("en"), getCourses("az")]);
  return Array.from(new Set([...en, ...az].map((c) => c.slug)));
}

export interface SiteConfig {
  name: string;
  url: string;
  /** Public contact address, or "" when none is confirmed. */
  email: string;
  bookingUrl: string;
  social: { linkedin: string; youtube: string; instagram: string };
  /** Where visitors can reach Alish directly: email when confirmed, otherwise LinkedIn. */
  contact: DirectContact;
  /** Online forms can deliver (team inbox or enquiry log). False: pages show direct contact instead. */
  formsLive: boolean;
}

export interface DirectContact {
  email?: string;
  linkedin: string;
}

/**
 * A booking page that answers 404 or 410 is treated as unset, so every
 * "Book a consultation" button falls back to the contact form instead of a
 * dead page. Checked at most once an hour (data cache); network trouble keeps the link.
 */
async function usableBookingUrl(url: string | undefined): Promise<string | undefined> {
  if (!url || !/^https?:\/\//.test(url)) return url;
  try {
    const res = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(4000), next: { revalidate: 3600, tags: ["booking"] } });
    if (res.status === 404 || res.status === 410) {
      console.warn(`[booking] The configured booking URL answers ${res.status}; using the contact form instead.`);
      return undefined;
    }
  } catch {
    /* unreachable right now: keep the configured link */
  }
  return url;
}

export const getSiteConfig = cache(async (): Promise<SiteConfig> => {
  const raw = await fetchRaw();
  const s = raw?.settings;
  const email = (s?.email || site.email).trim();
  return {
    name: site.name,
    url: site.url,
    email,
    contact: { email: email || undefined, linkedin: s?.founderLinkedin || site.founder.linkedin },
    formsLive: deliveryConfigured() || process.env.NODE_ENV !== "production",
    bookingUrl: (await usableBookingUrl(s?.bookingUrl || site.bookingUrl)) ?? "",
    social: {
      linkedin: s?.social?.linkedin || LINKS.linkedin,
      youtube: s?.social?.youtube || LINKS.youtube,
      instagram: s?.social?.instagram || LINKS.instagram,
    },
  };
});

/** Interface text for a locale with the admin's text edits (Translations) applied. */
export const getUiDict = cache(async (locale: Locale): Promise<Dictionary> => applyUiOverrides(getDict(locale), (await loadContent())?.ui, locale));

/** Dictionary for a locale, with text edits and the editable page headers (homepage, consulting, corporate training) applied. */
export const getPageDict = cache(async (locale: Locale) => {
  const dict = await getUiDict(locale);
  const raw = await fetchRaw();
  if (!raw) return dict;
  const home = raw.home;
  const hero = dict.home.hero;
  const pageHero = <H extends { eyebrow: string; title: string; subtitle: string }>(base: H, edit: RawHero): H => ({
    ...base,
    eyebrow: tr(edit?.eyebrow, locale) || base.eyebrow,
    title: tr(edit?.title, locale) || base.title,
    subtitle: tr(edit?.subtitle, locale) || base.subtitle,
  });
  return {
    ...dict,
    home: {
      ...dict.home,
      hero: {
        ...hero,
        eyebrow: tr(home?.eyebrow, locale) || hero.eyebrow,
        h1: tr(home?.h1, locale) || hero.h1,
        subhead: tr(home?.subhead, locale) || hero.subhead,
        microTrust: tr(home?.microTrust, locale) || hero.microTrust,
      },
    },
    consultingPage: { ...dict.consultingPage, hero: pageHero(dict.consultingPage.hero, raw.consulting?.hero) },
    trainingPage: { ...dict.trainingPage, hero: pageHero(dict.trainingPage.hero, raw.training?.hero) },
  };
});
