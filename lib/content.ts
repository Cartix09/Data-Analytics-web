import "server-only";
import { cache } from "react";
import { sanityFetch } from "@/lib/sanity/client";
import { enContent } from "@/content/data/en";
import { azContent } from "@/content/data/az";
import { LINKS } from "@/content/data/shared";
import { site } from "@/content/site";
import type {
  BusinessFunction,
  BusinessFunctionKey,
  CaseStudy,
  CmsImage,
  ContentBundle,
  Course,
  CourseAudience,
  CourseFormat,
  CourseLevel,
  Locale,
  QA,
  ResourcePost,
  Service,
  ServiceIcon,
  Testimonial,
} from "@/content/types";
import { getDict } from "@/lib/i18n";

/**
 * Single entry point for page content.
 *
 * One GROQ request per render (deduplicated with React `cache`) returns
 * every published editorial document. For each collection:
 *   - Sanity has documents  -> use them, field by field in the visitor's
 *     language, falling back to the English value of the same field.
 *   - Sanity has none       -> use the typed files in content/data/<locale>.ts.
 * So the site renders fully before anything is published, and an editor's
 * first published course replaces the fallback list immediately.
 */

type L<T> = { en?: T | null; az?: T | null } | null | undefined;

const tr = (v: L<string>, locale: Locale): string => (v?.[locale] || "").trim() || (v?.en || "").trim();
const trList = (v: L<string[]>, locale: Locale): string[] => {
  const own = (v?.[locale] ?? []).filter(Boolean);
  return own.length ? own : (v?.en ?? []).filter(Boolean);
};
const trQa = (items: { q?: L<string>; a?: L<string> }[] | null | undefined, locale: Locale): QA[] =>
  (items ?? []).map((it) => ({ q: tr(it.q, locale), a: tr(it.a, locale) })).filter((it) => it.q && it.a);

const LEVELS: CourseLevel[] = ["Beginner", "Intermediate", "Advanced"];
const FORMATS: CourseFormat[] = ["Cohort", "Self-paced", "Hybrid"];
const AUDIENCES: CourseAudience[] = ["B2C", "B2B", "Both"];
const ICONS: ServiceIcon[] = ["chart", "gear", "search", "team", "finance", "supply"];
const FUNCTION_KEYS: BusinessFunctionKey[] = ["executive", "finance", "sales", "supply", "operations", "bi", "training"];
type RawItem = { title?: L<string>; body?: L<string> };
const trItems = (items: RawItem[] | null | undefined, locale: Locale) =>
  (items ?? []).map((i) => ({ title: tr(i.title, locale), body: tr(i.body, locale) })).filter((i) => i.title && i.body);
type RawImage = { url?: string; alt?: L<string>; width?: number; height?: number } | null | undefined;
const mapImage = (img: RawImage, locale: Locale, fallbackAlt: string): CmsImage | undefined =>
  img?.url ? { url: img.url, alt: tr(img.alt, locale) || fallbackAlt, width: img.width, height: img.height } : undefined;
const pickEnum = <T extends string>(v: unknown, allowed: T[], fallback: T): T =>
  allowed.includes(v as T) ? (v as T) : fallback;

/* ---------------------------------------------------------------- */
/* Raw Sanity shapes                                                 */
/* ---------------------------------------------------------------- */

interface RawCourse {
  slug?: string;
  title?: L<string>;
  eyebrow?: L<string>;
  outcome?: L<string>;
  level?: string;
  format?: string;
  audience?: string;
  durationLabel?: L<string>;
  topics?: L<string[]>;
  heroH1?: L<string>;
  heroSubhead?: L<string>;
  outcomes?: L<string[]>;
  audienceFor?: L<string[]>;
  audienceNotFor?: L<string[]>;
  curriculum?: { week?: number; title?: L<string>; goals?: L<string[]>; deliverable?: L<string> }[];
  capstone?: L<string>;
  cadence?: L<string[]>;
  prerequisites?: L<string[]>;
  tools?: L<string[]>;
  pricingNote?: L<string>;
  differentiators?: { title?: L<string>; body?: L<string> }[];
  faq?: { q?: L<string>; a?: L<string> }[];
  published?: boolean;
  available?: boolean;
  featured?: boolean;
  order?: number;
}

interface RawBundle {
  settings: { email?: string; bookingUrl?: string; social?: { linkedin?: string; youtube?: string; instagram?: string } } | null;
  home: { eyebrow?: L<string>; h1?: L<string>; subhead?: L<string>; microTrust?: L<string> } | null;
  courses: RawCourse[];
  services: {
    slug?: string;
    title?: L<string>;
    summary?: L<string>;
    icon?: string;
    problems?: L<string[]>;
    outcomes?: L<string[]>;
    deliverables?: L<string[]>;
  }[];
  functions: {
    key?: string;
    label?: L<string>;
    question?: L<string>;
    challenges?: L<string[]>;
    solutions?: L<string[]>;
    deliverables?: L<string[]>;
    services?: string[];
  }[];
  consulting: { problems?: RawItem[]; engagementModels?: (RawItem & { bestFor?: L<string> })[] } | null;
  training: { benefits?: RawItem[]; topics?: RawItem[]; formats?: RawItem[]; steps?: RawItem[] } | null;
  caseStudies: {
    slug?: string;
    kind?: string;
    title?: L<string>;
    client?: string;
    sector?: L<string>;
    challenge?: L<string>;
    approach?: L<string>;
    result?: L<string>;
    images?: RawImage[];
  }[];
  testimonials: { quote?: L<string>; name?: string; role?: L<string>; company?: string }[];
  faq: { slot?: string; items?: { q?: L<string>; a?: L<string> }[] }[];
  founder: {
    name?: string;
    shortRole?: L<string>;
    linkedin?: string;
    bio?: L<string>[];
    credentials?: L<string[]>;
    qualifications?: L<string[]>;
    photo?: RawImage;
    beliefs?: { title?: L<string>; body?: L<string> }[];
    quote?: L<string>;
  } | null;
  posts: { title?: L<string>; category?: string; description?: L<string>; status?: string; href?: string }[];
  hub: {
    googleClassroomUrl?: string;
    teamsSessions?: { day?: L<string>; label?: L<string>; url?: string }[];
    availabilitySlots?: L<string[]>;
    materials?: { title?: L<string>; description?: L<string>; url?: string; tag?: L<string> }[];
  } | null;
}

const QUERY = /* groq */ `{
  "settings": *[_id == "siteSettings"][0]{ email, bookingUrl, social },
  "home": *[_id == "homepage"][0]{ eyebrow, h1, subhead, microTrust },
  "courses": *[_type == "course" && published != false && defined(slug.current)] | order(order asc){
    ..., "slug": slug.current
  },
  "services": *[_type == "service" && defined(slug.current)] | order(order asc){ ..., "slug": slug.current },
  "functions": *[_type == "businessFunction" && defined(key)] | order(order asc){ ..., "services": services[]->slug.current },
  "consulting": *[_id == "consultingPage"][0]{ problems, engagementModels },
  "training": *[_id == "trainingPage"][0]{ benefits, topics, formats, steps },
  "caseStudies": *[_type == "caseStudy" && approved == true && defined(slug.current)] | order(order asc){
    ..., "slug": slug.current,
    "images": images[]{ alt, "url": asset->url, "width": asset->metadata.dimensions.width, "height": asset->metadata.dimensions.height }
  },
  "testimonials": *[_type == "testimonial" && approved == true] | order(order asc){ quote, name, role, company },
  "faq": *[_type == "faqGroup"]{ slot, items },
  "founder": *[_id == "founder"][0]{
    ...,
    "photo": photo{ alt, "url": asset->url, "width": asset->metadata.dimensions.width, "height": asset->metadata.dimensions.height }
  },
  "posts": *[_type == "resourcePost"] | order(order asc),
  "hub": *[_id == "studentHub"][0]
}`;

const fetchRaw = cache(async (): Promise<RawBundle | null> => sanityFetch<RawBundle>(QUERY, {}, ["content"]));

/* ---------------------------------------------------------------- */
/* Mappers                                                           */
/* ---------------------------------------------------------------- */

function mapCourse(c: RawCourse, locale: Locale): Course {
  return {
    slug: c.slug ?? "",
    title: tr(c.title, locale),
    eyebrow: tr(c.eyebrow, locale),
    outcome: tr(c.outcome, locale),
    level: pickEnum(c.level, LEVELS, "Beginner"),
    format: pickEnum(c.format, FORMATS, "Cohort"),
    audience: pickEnum(c.audience, AUDIENCES, "Both"),
    durationLabel: tr(c.durationLabel, locale),
    topics: trList(c.topics, locale),
    heroH1: tr(c.heroH1, locale) || tr(c.title, locale),
    heroSubhead: tr(c.heroSubhead, locale) || tr(c.outcome, locale),
    outcomes: trList(c.outcomes, locale),
    audienceFor: trList(c.audienceFor, locale),
    audienceNotFor: trList(c.audienceNotFor, locale),
    curriculum: (c.curriculum ?? []).map((w, i) => ({
      week: w.week ?? i + 1,
      title: tr(w.title, locale),
      goals: trList(w.goals, locale),
      deliverable: tr(w.deliverable, locale),
    })),
    capstone: tr(c.capstone, locale),
    cadence: trList(c.cadence, locale),
    prerequisites: trList(c.prerequisites, locale),
    tools: trList(c.tools, locale),
    pricingNote: tr(c.pricingNote, locale),
    differentiators: (c.differentiators ?? [])
      .map((d) => ({ title: tr(d.title, locale), body: tr(d.body, locale) }))
      .filter((d) => d.title),
    faq: trQa(c.faq, locale),
    published: c.published !== false,
    available: !!c.available,
    featured: !!c.featured,
    order: c.order ?? 99,
  };
}

function merge(raw: RawBundle | null, locale: Locale): ContentBundle {
  const fb = locale === "az" ? azContent : enContent;
  if (!raw) return fb;

  const courses = raw.courses?.length ? raw.courses.map((c) => mapCourse(c, locale)).filter((c) => c.slug && c.title) : [];
  const services: Service[] = (raw.services ?? [])
    .map((s) => ({
      slug: s.slug ?? "",
      title: tr(s.title, locale),
      summary: tr(s.summary, locale),
      icon: pickEnum(s.icon, ICONS, "chart"),
      problems: trList(s.problems, locale),
      outcomes: trList(s.outcomes, locale),
      deliverables: trList(s.deliverables, locale),
    }))
    .filter((s) => s.slug && s.title);

  const functions: BusinessFunction[] = (raw.functions ?? [])
    .filter((f) => FUNCTION_KEYS.includes(f.key as BusinessFunctionKey))
    .map((f) => ({
      key: f.key as BusinessFunctionKey,
      label: tr(f.label, locale),
      question: tr(f.question, locale),
      challenges: trList(f.challenges, locale),
      solutions: trList(f.solutions, locale),
      deliverables: trList(f.deliverables, locale),
      services: (f.services ?? []).filter(Boolean),
    }))
    .filter((f) => f.label);

  const problems = trItems(raw.consulting?.problems, locale);
  const engagementModels = (raw.consulting?.engagementModels ?? [])
    .map((m) => ({ title: tr(m.title, locale), body: tr(m.body, locale), bestFor: tr(m.bestFor, locale) || undefined }))
    .filter((m) => m.title && m.body);

  const t = raw.training;
  const steps = trItems(t?.steps, locale).map((s, i) => ({ number: String(i + 1).padStart(2, "0"), ...s }));
  const training = {
    benefits: trItems(t?.benefits, locale).length ? trItems(t?.benefits, locale) : fb.training.benefits,
    topics: trItems(t?.topics, locale).length ? trItems(t?.topics, locale) : fb.training.topics,
    formats: trItems(t?.formats, locale).length ? trItems(t?.formats, locale) : fb.training.formats,
    steps: steps.length ? steps : fb.training.steps,
  };

  /* Case studies and testimonials have no fallback: only client-approved
     documents from the CMS are ever shown, and the sections hide when empty. */
  const caseStudies: CaseStudy[] = (raw.caseStudies ?? [])
    .map((c) => ({
      slug: c.slug ?? "",
      kind: c.kind === "training" ? ("training" as const) : ("consulting" as const),
      title: tr(c.title, locale),
      client: c.client ?? "",
      sector: tr(c.sector, locale),
      challenge: tr(c.challenge, locale),
      approach: tr(c.approach, locale),
      result: tr(c.result, locale),
      images: (c.images ?? []).map((img) => mapImage(img, locale, tr(c.title, locale))).filter((img): img is CmsImage => !!img),
    }))
    .filter((c) => c.slug && c.title && c.challenge);
  const testimonials: Testimonial[] = (raw.testimonials ?? [])
    .map((q) => ({ quote: tr(q.quote, locale), name: q.name ?? "", role: tr(q.role, locale), company: q.company ?? "" }))
    .filter((q) => q.quote && q.name);

  const faqFor = (slot: "home" | "consulting" | "training") => trQa(raw.faq?.find((g) => g.slot === slot)?.items, locale);
  const homeFaq = faqFor("home");
  const consultingFaq = faqFor("consulting");
  const trainingFaq = faqFor("training");

  const f = raw.founder;
  const founder =
    f?.name && f.bio?.length
      ? {
          name: f.name,
          shortRole: tr(f.shortRole, locale) || fb.founder.shortRole,
          linkedin: f.linkedin || LINKS.founderLinkedin,
          bioParagraphs: f.bio.map((p) => tr(p, locale)).filter(Boolean),
          credentials: trList(f.credentials, locale),
          qualifications: trList(f.qualifications, locale),
          photo: mapImage(f.photo, locale, f.name),
          beliefs: (f.beliefs ?? []).map((b) => ({ title: tr(b.title, locale), body: tr(b.body, locale) })).filter((b) => b.title),
          quote: tr(f.quote, locale),
        }
      : {
          ...fb.founder,
          qualifications: trList(f?.qualifications, locale),
          photo: mapImage(f?.photo, locale, fb.founder.name),
        };

  const posts: ResourcePost[] = (raw.posts ?? [])
    .map((p) => ({
      title: tr(p.title, locale),
      category: p.category ?? "power-bi",
      description: tr(p.description, locale),
      status: p.status === "published" ? ("published" as const) : ("coming-soon" as const),
      href: p.href || undefined,
    }))
    .filter((p) => p.title);

  const h = raw.hub;
  const studentHub = h
    ? {
        googleClassroomUrl: h.googleClassroomUrl || "#",
        teamsSessions: (h.teamsSessions ?? []).map((s) => ({ day: tr(s.day, locale), label: tr(s.label, locale), url: s.url || "#" })),
        availabilitySlots: trList(h.availabilitySlots, locale),
        materials: (h.materials ?? []).map((m) => ({
          title: tr(m.title, locale),
          description: tr(m.description, locale),
          url: m.url || "#",
          tag: tr(m.tag, locale) || undefined,
        })),
      }
    : fb.studentHub;

  return {
    ...fb,
    courses: courses.length ? courses : fb.courses,
    services: services.length ? services : fb.services,
    functions: functions.length ? functions : fb.functions,
    problems: problems.length ? problems : fb.problems,
    engagementModels: engagementModels.length ? engagementModels : fb.engagementModels,
    training,
    caseStudies,
    testimonials,
    faq: {
      home: homeFaq.length ? homeFaq : fb.faq.home,
      consulting: consultingFaq.length ? consultingFaq : fb.faq.consulting,
      training: trainingFaq.length ? trainingFaq : fb.faq.training,
    },
    founder,
    resources: { categories: fb.resources.categories, posts: posts.length ? posts : fb.resources.posts },
    studentHub: {
      ...studentHub,
      availabilitySlots: studentHub.availabilitySlots.length ? studentHub.availabilitySlots : fb.studentHub.availabilitySlots,
    },
  };
}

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
  email: string;
  bookingUrl: string;
  social: { linkedin: string; youtube: string; instagram: string };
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
  return {
    name: site.name,
    url: site.url,
    email: s?.email || site.email,
    bookingUrl: (await usableBookingUrl(s?.bookingUrl || site.bookingUrl)) ?? "",
    social: {
      linkedin: s?.social?.linkedin || LINKS.linkedin,
      youtube: s?.social?.youtube || LINKS.youtube,
      instagram: s?.social?.instagram || LINKS.instagram,
    },
  };
});

/** Dictionary for a locale, with the editable homepage hero applied. */
export const getPageDict = cache(async (locale: Locale) => {
  const dict = getDict(locale);
  const home = (await fetchRaw())?.home;
  if (!home) return dict;
  const hero = dict.home.hero;
  return {
    ...dict,
    home: {
      ...dict.home,
      hero: {
        ...hero,
        eyebrow: tr(home.eyebrow, locale) || hero.eyebrow,
        h1: tr(home.h1, locale) || hero.h1,
        subhead: tr(home.subhead, locale) || hero.subhead,
        microTrust: tr(home.microTrust, locale) || hero.microTrust,
      },
    },
  };
});
