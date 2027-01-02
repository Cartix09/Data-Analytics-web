import "server-only";
import { cache } from "react";
import { LINKS } from "@/content/data/shared";
import { site } from "@/content/site";
import type { ContentBundle, Course, Locale } from "@/content/types";
import { getDict, type Dictionary } from "@/lib/i18n";
import { deliveryConfigured } from "@/lib/forms";
import { loadContent } from "@/lib/cms/store";
import { afterResponse } from "@/lib/server/db";
import { applyUiOverrides } from "@/lib/cms/ui-text";
import { merge, tr, type RawBundle, type RawHero } from "@/lib/content-merge";
import { hostAllowed } from "@/lib/cms/validate";
import { WHATSAPP_DEFAULT, waDigits, type WaContext, type WhatsAppConfig } from "@/lib/whatsapp";

type RawSettings = RawBundle["settings"];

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
  /** WhatsApp contact, or null when turned off or no valid number is set. */
  whatsapp: WhatsAppConfig | null;
  /** How course pages take applications. */
  applications: { mode: "builtin" | "google"; googleFormUrl: string };
}

export interface DirectContact {
  email?: string;
  linkedin: string;
}

/** Recent booking page checks in this Worker instance (its data cache is read-only, so it cannot hold them). */
const bookingChecks = new Map<string, { at: number; usable: boolean }>();
const bookingPending = new Map<string, Promise<boolean>>();
const BOOKING_CHECK_MS = 3_600_000;
/** How long a page waits for the check: the booking site usually answers well within this. */
const BOOKING_WAIT_MS = 800;

function checkBooking(url: string): Promise<boolean> {
  const running = bookingPending.get(url);
  if (running) return running;
  const check = fetch(url, { redirect: "follow", signal: AbortSignal.timeout(4000), next: { revalidate: 3600, tags: ["booking"] } })
    .then((res) => {
      void res.body?.cancel().catch(() => undefined); // only the status matters
      if (res.status === 404 || res.status === 410) {
        console.warn(`[booking] The configured booking URL answers ${res.status}; using the contact form instead.`);
        return false;
      }
      return true;
    })
    .catch(() => true) // unreachable right now: keep the configured link
    .then((usable) => {
      bookingChecks.set(url, { at: Date.now(), usable });
      bookingPending.delete(url);
      return usable;
    });
  bookingPending.set(url, check);
  return check;
}

/**
 * A booking page that answers 404 or 410 is treated as unset, so every
 * "Book a consultation" button falls back to the contact form instead of a
 * dead page. Checked at most once an hour per Worker instance. A page waits
 * at most BOOKING_WAIT_MS for the answer (it used to wait up to 4 s on a
 * slow booking site); a slower check finishes after the response and
 * applies from the next page on. Network trouble keeps the link.
 */
async function usableBookingUrl(url: string | undefined): Promise<string | undefined> {
  if (!url || !/^https?:\/\//.test(url)) return url;
  const seen = bookingChecks.get(url);
  if (seen && Date.now() - seen.at < BOOKING_CHECK_MS) return seen.usable ? url : undefined;
  const check = checkBooking(url);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const usable = await Promise.race([check, new Promise<boolean>((done) => (timer = setTimeout(() => done(true), BOOKING_WAIT_MS)))]);
  clearTimeout(timer);
  if (bookingPending.has(url)) afterResponse(check);
  return usable ? url : undefined;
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
    whatsapp: whatsappConfig(s?.whatsapp),
    applications: applicationsConfig(s?.applications),
  };
});

function whatsappConfig(w: NonNullable<RawSettings>["whatsapp"]): WhatsAppConfig | null {
  if (w?.off) return null;
  const number = w?.number?.trim() || WHATSAPP_DEFAULT;
  const digits = waDigits(number);
  if (!digits) return null;
  const messages: WhatsAppConfig["messages"] = {};
  for (const [k, v] of Object.entries(w?.messages ?? {})) if (v && typeof v === "object") messages[k as WaContext] = { en: v.en ?? "", az: v.az ?? "" };
  return { number, digits, floating: !w?.hideFloating, messages };
}

function applicationsConfig(a: NonNullable<RawSettings>["applications"]): SiteConfig["applications"] {
  const url = a?.googleFormUrl?.trim() ?? "";
  const googleFormUrl = url && hostAllowed(url, ["docs.google.com", "forms.gle"]) ? url : "";
  return { mode: a?.mode === "google" && googleFormUrl ? "google" : "builtin", googleFormUrl };
}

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
