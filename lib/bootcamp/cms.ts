/**
 * The bootcamp campaign's stored content (admin panel) and its built-in
 * content (content/bootcamp), in both directions. Pure: no server APIs, so
 * the editor, the page and the tests share it.
 *
 *   builtInBootcampEntries()  the built-in copy and offer in the stored
 *                             shape: what the editor starts from before
 *                             anything is published.
 *   copyFrom(entries, lang)   the page copy: built-in text, overlaid with
 *                             every published section.
 *   settingsFrom(entries)     the offer and status.
 *
 * A field that is missing from a stored section (for example one added in
 * a later version of the editor) keeps its built-in text; a field that is
 * present is used as stored, so a cleared optional line stays cleared.
 */
import { az } from "@/content/bootcamp/az";
import { en } from "@/content/bootcamp/en";
import { BOOTCAMP_SETTINGS } from "@/content/bootcamp/settings";
import type { BcLocale, BootcampCopy, BootcampModule, BootcampSettings, CampaignStatus } from "@/content/bootcamp/types";
import { BOOTCAMP_OFFER_KEY, BOOTCAMP_STATUS_KEY, BOOTCAMP_TEXT_SECTIONS } from "@/lib/cms/bootcamp-schema";
import type { Field } from "@/lib/cms/schema";

type Obj = Record<string, unknown>;
export type BootcampEntries = Record<string, Obj | null | undefined>;

const isObj = (v: unknown): v is Obj => !!v && typeof v === "object" && !Array.isArray(v);
const obj = (v: unknown): Obj => (isObj(v) ? v : {});
const str = (v: unknown) => (typeof v === "string" ? v : "");
const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const day = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined);

/** Groups that are not page copy; read by their own functions below. */
const NOT_COPY = new Set(["profile", "people"]);

/* ------------------------------------------------------------------ */
/* Built-in copy -> stored shape                                       */
/* ------------------------------------------------------------------ */

function store(fields: Field[], e: Obj, a: Obj, trail: string): Obj {
  const out: Obj = {};
  for (const f of fields) {
    const ev = e[f.name];
    const av = a[f.name];
    switch (f.kind) {
      case "text":
        out[f.name] = f.localized === false ? str(ev) : { en: str(ev), az: str(av) };
        break;
      case "list":
        out[f.name] = { en: strings(ev), az: strings(av) };
        break;
      case "group":
        out[f.name] = store(f.fields, obj(ev), obj(av), `${trail}${f.name}.`);
        break;
      case "items": {
        const al = Array.isArray(av) ? av : [];
        out[f.name] = (Array.isArray(ev) ? ev : []).map((item, i) => ({ _key: `${trail}${f.name}-${i}`.replace(/\./g, "-"), ...store(f.fields, obj(item), obj(al[i]), "") }));
        break;
      }
      case "select":
        out[f.name] = f.numeric ? num(ev) : str(ev);
        break;
      case "toggle":
        out[f.name] = ev === true;
        break;
      case "number":
        out[f.name] = num(ev);
        break;
      case "image":
        out[f.name] = typeof ev === "string" ? ev : null;
        break;
      default:
        out[f.name] = ev ?? "";
    }
  }
  return out;
}

/** The built-in offer and its wording in the stored shape. */
export function builtInOffer(s: BootcampSettings = BOOTCAMP_SETTINGS): Obj {
  return {
    price: { regularPrice: s.regularPrice, currency: s.currency },
    early: { enabled: s.early.enabled, price: s.early.price, endsOn: s.early.endsOn ?? "", seats: s.early.seats ?? null, bonusEnabled: s.bonusEnabled },
    dates: { startsOn: s.startsOn ?? "", endsOn: s.endsOn ?? "" },
    availability: { show: s.availability.show, source: s.availability.source ?? "enrolments", taken: s.availability.taken },
    contacts: {
      whatsapp: `+${s.contacts.whatsappDigits}`,
      instagramDm: s.contacts.instagramDm,
      instagramProfile: s.contacts.instagramProfile,
      instagramHandle: s.contacts.instagramHandle,
      tagMessagesWithSource: s.tagMessagesWithSource,
    },
  };
}

export const BUILT_IN_PROFILE = { name: "Alish Niftaliyev", linkedinUrl: "https://www.linkedin.com/in/alishniftaliyev/" };

/** Every bootcamp section as the editor shows it before anything is stored. */
export function builtInBootcampEntries(): Record<string, Obj> {
  const out: Record<string, Obj> = { [BOOTCAMP_OFFER_KEY]: builtInOffer() };
  for (const def of BOOTCAMP_TEXT_SECTIONS) {
    const data = store(
      def.fields.filter((f) => !NOT_COPY.has(f.name)),
      en as unknown as Obj,
      az as unknown as Obj,
      ""
    );
    if (def.fields.some((f) => f.name === "profile")) data.profile = { photo: null, name: BUILT_IN_PROFILE.name, linkedinUrl: BUILT_IN_PROFILE.linkedinUrl };
    if (def.fields.some((f) => f.name === "people")) data.people = [];
    out[def.key] = data;
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Stored shape -> page copy                                            */
/* ------------------------------------------------------------------ */

function read(fields: Field[], v: Obj, lang: BcLocale, base: Obj): Obj {
  const out: Obj = { ...base };
  for (const f of fields) {
    if (!(f.name in v)) continue;
    const sv = v[f.name];
    switch (f.kind) {
      case "text":
        if (f.localized === false) {
          if (typeof sv === "string") out[f.name] = sv;
        } else if (isObj(sv) && typeof sv[lang] === "string") out[f.name] = (sv[lang] as string).trim();
        break;
      case "list":
        if (isObj(sv) && Array.isArray(sv[lang])) out[f.name] = strings(sv[lang]).map((x) => x.trim()).filter(Boolean);
        break;
      case "group":
        out[f.name] = read(f.fields, obj(sv), lang, obj(base[f.name]));
        break;
      case "items":
        if (Array.isArray(sv)) out[f.name] = sv.filter((i) => isObj(i) && !i._hidden).map((item) => read(f.fields, item as Obj, lang, {}));
        break;
      case "select":
        out[f.name] = f.numeric ? (num(sv) ?? Number(sv)) : sv;
        break;
      case "toggle":
        out[f.name] = sv === true;
        break;
      case "number":
        out[f.name] = num(sv) ?? undefined;
        break;
      default:
        out[f.name] = sv;
    }
  }
  return out;
}

const builtInCopy = (lang: BcLocale): BootcampCopy => (lang === "en" ? en : az);

/** The page copy in one language: built-in, overlaid with the stored sections. */
export function copyFrom(entries: BootcampEntries, lang: BcLocale): BootcampCopy {
  let copy = builtInCopy(lang) as unknown as Obj;
  for (const def of BOOTCAMP_TEXT_SECTIONS) {
    const stored = entries[def.key];
    if (!isObj(stored)) continue;
    copy = read(def.fields.filter((f) => !NOT_COPY.has(f.name)), stored, lang, copy);
  }
  return copy as unknown as BootcampCopy;
}

/* ------------------------------------------------------------------ */
/* Offer, status, profile, testimonials, modules                        */
/* ------------------------------------------------------------------ */

export const CAMPAIGN_STATUSES: CampaignStatus[] = ["draft", "live", "closed"];

export function statusFrom(entries: BootcampEntries): CampaignStatus {
  const s = entries[BOOTCAMP_STATUS_KEY]?.status;
  return CAMPAIGN_STATUSES.includes(s as CampaignStatus) ? (s as CampaignStatus) : BOOTCAMP_SETTINGS.status;
}

/** The offer: built-in values, overlaid with the published offer, and the status set in the admin panel. */
export function settingsFrom(entries: BootcampEntries): BootcampSettings {
  const b = BOOTCAMP_SETTINGS;
  const o = entries[BOOTCAMP_OFFER_KEY];
  const status = statusFrom(entries);
  if (!isObj(o)) return { ...b, status };
  const price = obj(o.price);
  const early = obj(o.early);
  const dates = obj(o.dates);
  const availability = obj(o.availability);
  const contacts = obj(o.contacts);
  const digits = str(contacts.whatsapp).replace(/\D/g, "");
  return {
    ...b,
    status,
    startsOn: "startsOn" in dates ? day(dates.startsOn) : b.startsOn,
    endsOn: "endsOn" in dates ? day(dates.endsOn) : b.endsOn,
    currency: str(price.currency) || b.currency,
    regularPrice: num(price.regularPrice) ?? b.regularPrice,
    early: {
      enabled: "enabled" in early ? early.enabled === true : b.early.enabled,
      price: num(early.price) ?? b.early.price,
      endsOn: "endsOn" in early ? day(early.endsOn) : b.early.endsOn,
      seats: "seats" in early ? (num(early.seats) ?? undefined) : b.early.seats,
    },
    bonusEnabled: "bonusEnabled" in early ? early.bonusEnabled === true : b.bonusEnabled,
    availability: {
      show: availability.show === true,
      source: availability.source === "manual" ? "manual" : "enrolments",
      taken: Math.max(0, Math.floor(num(availability.taken) ?? 0)),
    },
    contacts: {
      whatsappDigits: digits || b.contacts.whatsappDigits,
      instagramDm: str(contacts.instagramDm) || b.contacts.instagramDm,
      instagramProfile: str(contacts.instagramProfile) || b.contacts.instagramProfile,
      instagramHandle: str(contacts.instagramHandle) || b.contacts.instagramHandle,
    },
    tagMessagesWithSource: "tagMessagesWithSource" in contacts ? contacts.tagMessagesWithSource === true : b.tagMessagesWithSource,
  };
}

/** Instructor name, photo media id and link, from the Instructor section. */
export function profileFrom(entries: BootcampEntries): { name: string; photoId: string | null; linkedinUrl: string } {
  const p = obj(entries.bootcampInstructor?.profile);
  return {
    name: str(p.name).trim() || BUILT_IN_PROFILE.name,
    photoId: typeof p.photo === "string" && p.photo ? p.photo : null,
    linkedinUrl: "linkedinUrl" in p ? str(p.linkedinUrl) : BUILT_IN_PROFILE.linkedinUrl,
  };
}

export interface StoredTestimonial {
  quote: string;
  name: string;
  role?: string;
  locale: BcLocale | "all";
  photoId: string | null;
}

/** Approved, visible testimonials only. A testimonial without the permission box ticked is never shown. */
export function testimonialsFrom(entries: BootcampEntries): StoredTestimonial[] {
  const people = entries.bootcampTestimonials?.people;
  if (!Array.isArray(people)) return [];
  return people
    .filter((p): p is Obj => isObj(p) && !p._hidden && p.approved === true && !!str(p.quote).trim() && !!str(p.name).trim())
    .map((p) => ({
      quote: str(p.quote).trim(),
      name: str(p.name).trim(),
      role: str(p.role).trim() || undefined,
      locale: p.language === "az" || p.language === "en" ? p.language : "all",
      photoId: typeof p.photo === "string" && p.photo ? p.photo : null,
    }));
}

/** Media ids the bootcamp sections refer to (photos), for one lookup. */
export function bootcampMediaIds(entries: BootcampEntries): string[] {
  const ids = new Set<string>();
  const photo = profileFrom(entries).photoId;
  if (photo) ids.add(photo);
  for (const t of testimonialsFrom(entries)) if (t.photoId) ids.add(t.photoId);
  return [...ids];
}

export interface CourseModuleRow {
  id: string;
  position: number;
  status: string;
  content: Obj;
}

const loc = (v: unknown, lang: BcLocale) => {
  const o = obj(v);
  return str(o[lang]).trim() || str(o.en).trim() || str(o.az).trim();
};

/**
 * The modules on the page, from the bootcamp course: every module not
 * archived and not hidden from the page, in course order, numbered from 0.
 * A module can be announced before it is published to students.
 */
export function modulesFromCourse(rows: CourseModuleRow[], lang: BcLocale): BootcampModule[] {
  return rows
    .filter((m) => m.status !== "archived" && obj(m.content.campaign).show !== false)
    .sort((a, b) => a.position - b.position)
    .map((m, n) => {
      const c = obj(m.content.campaign);
      const hours = num(c.hours);
      return {
        n,
        id: m.id,
        title: loc(m.content.title, lang),
        length: loc(c.length, lang),
        ...(hours !== null && hours > 0 ? { hours } : {}),
        text: loc(c.text, lang) || loc(m.content.summary, lang),
        project: loc(c.project, lang) || loc(m.content.deliverable, lang),
        ...(c.free === true ? { free: true } : {}),
      };
    });
}

/** The campaign fields of the built-in modules, for creating the bootcamp course. */
export function builtInModuleContents(): Obj[] {
  return en.programme.modules.map((m, i) => {
    const a = az.programme.modules[i] ?? m;
    return {
      title: { en: m.title, az: a.title },
      summary: { en: m.text, az: a.text },
      goals: { en: [], az: [] },
      deliverable: { en: m.project, az: a.project },
      campaign: {
        show: true,
        free: m.free === true,
        length: { en: m.length, az: a.length },
        hours: m.hours ?? null,
        text: { en: m.text, az: a.text },
        project: { en: m.project, az: a.project },
      },
    };
  });
}
