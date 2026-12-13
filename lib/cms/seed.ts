/**
 * The website's current text (content/data and content/i18n), expressed as
 * stored sections and course rows. Used once to fill a new database, so
 * editors start from what visitors already see. Pure: verifySeed() runs the
 * result through the same assembly and mapping the live site uses and lists
 * every difference.
 *
 * Not seeded on purpose: case studies, testimonials, students, enrollments
 * and payments. Those must come from Alish, approved by the client where
 * relevant.
 */
import { enContent } from "@/content/data/en";
import { azContent } from "@/content/data/az";
import { en as enDict } from "@/content/i18n/en";
import { az as azDict } from "@/content/i18n/az";
import { merge } from "@/lib/content-merge";
import type { ContentBundle } from "@/content/types";
import { assemble, type CourseContent, type CourseRecord, type Entries, type ModuleContent } from "./assemble";

const EN = enContent;
const AZ = azContent;
const loc = <T>(en: T, az: T) => ({ en, az });

function zip<T, R>(en: T[], az: T[], what: string, f: (e: T, a: T, i: number) => R): R[] {
  if (en.length !== az.length) throw new Error(`${what}: ${en.length} English items but ${az.length} Azerbaijani`);
  return en.map((e, i) => f(e, az[i], i));
}
const keyed = <T extends object>(list: T[], prefix: string) => list.map((item, i) => ({ _key: `${prefix}${i + 1}`, ...item }));
const titled = (en: { title: string; body: string }[], az: { title: string; body: string }[], what: string) =>
  keyed(zip(en, az, what, (e, a) => ({ title: loc(e.title, a.title), body: loc(e.body, a.body) })), what.slice(0, 3));
const qa = (en: { q: string; a: string }[], az: { q: string; a: string }[], what: string) =>
  keyed(zip(en, az, what, (e, a) => ({ q: loc(e.q, a.q), a: loc(e.a, a.a) })), "qa");

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "item";

export function buildEntries(): Entries {
  const h = (en: { eyebrow: string; title: string; subtitle: string }, az: typeof en) => ({
    eyebrow: loc(en.eyebrow, az.eyebrow),
    title: loc(en.title, az.title),
    subtitle: loc(en.subtitle, az.subtitle),
  });
  const eh = enDict.home.hero;
  const ah = azDict.home.hero;
  const ef = EN.founder;
  const af = AZ.founder;
  const eh2 = EN.studentHub;
  const ah2 = AZ.studentHub;

  return {
    home: { eyebrow: loc(eh.eyebrow, ah.eyebrow), h1: loc(eh.h1, ah.h1), subhead: loc(eh.subhead, ah.subhead), microTrust: loc(eh.microTrust, ah.microTrust) },
    faqHome: { items: qa(EN.faq.home, AZ.faq.home, "home faq") },
    consulting: {
      hero: h(enDict.consultingPage.hero, azDict.consultingPage.hero),
      problems: titled(EN.problems, AZ.problems, "problems"),
      engagementModels: keyed(
        zip(EN.engagementModels, AZ.engagementModels, "engagement models", (e, a) => ({
          title: loc(e.title, a.title),
          body: loc(e.body, a.body),
          ...(e.bestFor ? { bestFor: loc(e.bestFor, a.bestFor ?? "") } : {}),
        })),
        "model"
      ),
    },
    services: {
      items: keyed(
        zip(EN.services, AZ.services, "services", (e, a) => ({
          title: loc(e.title, a.title),
          slug: e.slug,
          summary: loc(e.summary, a.summary),
          icon: e.icon,
          problems: loc(e.problems, a.problems),
          outcomes: loc(e.outcomes, a.outcomes),
          deliverables: loc(e.deliverables, a.deliverables),
        })),
        "svc"
      ),
    },
    departments: {
      items: keyed(
        zip(EN.functions, AZ.functions, "departments", (e, a) => ({
          key: e.key,
          label: loc(e.label, a.label),
          question: loc(e.question, a.question),
          challenges: loc(e.challenges, a.challenges),
          solutions: loc(e.solutions, a.solutions),
          deliverables: loc(e.deliverables, a.deliverables),
          services: e.services,
        })),
        "dep"
      ),
    },
    faqConsulting: { items: qa(EN.faq.consulting, AZ.faq.consulting, "consulting faq") },
    training: {
      hero: h(enDict.trainingPage.hero, azDict.trainingPage.hero),
      benefits: titled(EN.training.benefits, AZ.training.benefits, "benefits"),
      topics: titled(EN.training.topics, AZ.training.topics, "topics"),
      formats: titled(EN.training.formats, AZ.training.formats, "formats"),
      steps: titled(EN.training.steps, AZ.training.steps, "steps"),
    },
    faqTraining: { items: qa(EN.faq.training, AZ.faq.training, "training faq") },
    founder: {
      name: ef.name,
      shortRole: loc(ef.shortRole, af.shortRole),
      linkedin: ef.linkedin,
      photo: null,
      bio: keyed(zip(ef.bioParagraphs, af.bioParagraphs, "founder bio", (e, a) => ({ text: loc(e, a) })), "bio"),
      credentials: loc(ef.credentials, af.credentials),
      qualifications: loc(ef.qualifications, af.qualifications),
      beliefs: titled(ef.beliefs, af.beliefs, "beliefs"),
      quote: loc(ef.quote, af.quote),
    },
    resources: {
      posts: keyed(
        zip(EN.resources.posts, AZ.resources.posts, "journal articles", (e, a) => ({
          title: loc(e.title, a.title),
          category: e.category,
          description: loc(e.description, a.description),
          status: e.status,
          ...(e.href ? { href: e.href } : {}),
        })),
        "post"
      ),
    },
    studentHub: {
      googleClassroomUrl: eh2.googleClassroomUrl,
      teamsSessions: keyed(zip(eh2.teamsSessions, ah2.teamsSessions, "live sessions", (e, a) => ({ day: loc(e.day, a.day), label: loc(e.label, a.label), url: e.url })), "session"),
      availabilitySlots: loc(eh2.availabilitySlots, ah2.availabilitySlots),
      materials: keyed(
        zip(eh2.materials, ah2.materials, "materials", (e, a) => ({
          title: loc(e.title, a.title),
          description: loc(e.description, a.description),
          url: e.url,
          ...(e.tag ? { tag: loc(e.tag, a.tag ?? "") } : {}),
        })),
        "material"
      ),
    },
    // Settings, case studies and testimonials start empty: the site keeps its configured defaults
    // and shows no client work until Alish adds approved entries.
  };
}

export interface SeedCourse extends CourseRecord {
  id: string;
  modules: (CourseRecord["modules"][number] & { id: string; slug: string })[];
}

export function buildCourses(): SeedCourse[] {
  return zip(EN.courses, AZ.courses, "courses", (e, a, i) => {
    if (e.slug !== a.slug) throw new Error(`courses: item ${i + 1} is ${e.slug} in English but ${a.slug} in Azerbaijani`);
    const content: CourseContent = {
      title: loc(e.title, a.title),
      eyebrow: loc(e.eyebrow, a.eyebrow),
      outcome: loc(e.outcome, a.outcome),
      durationLabel: loc(e.durationLabel, a.durationLabel),
      topics: loc(e.topics, a.topics),
      heroH1: loc(e.heroH1, a.heroH1),
      heroSubhead: loc(e.heroSubhead, a.heroSubhead),
      outcomes: loc(e.outcomes, a.outcomes),
      audienceFor: loc(e.audienceFor, a.audienceFor),
      audienceNotFor: loc(e.audienceNotFor, a.audienceNotFor),
      capstone: loc(e.capstone, a.capstone),
      cadence: loc(e.cadence, a.cadence),
      prerequisites: loc(e.prerequisites, a.prerequisites),
      tools: loc(e.tools, a.tools),
      pricingNote: loc(e.pricingNote, a.pricingNote),
      differentiators: titled(e.differentiators ?? [], a.differentiators ?? [], `${e.slug} differentiators`),
      faq: qa(e.faq ?? [], a.faq ?? [], `${e.slug} faq`),
    };
    const used = new Set<string>();
    const modules = zip(e.curriculum, a.curriculum, `${e.slug} curriculum`, (w, x, j) => {
      let slug = slugify(w.title);
      while (used.has(slug)) slug = `${slug}-${j + 1}`;
      used.add(slug);
      const mc: ModuleContent = { title: loc(w.title, x.title), goals: loc(w.goals, x.goals), deliverable: loc(w.deliverable, x.deliverable) };
      return { id: `mod_${e.slug}_${j + 1}`, slug, position: j + 1, status: "published", content: mc };
    });
    return {
      id: `crs_${e.slug}`,
      slug: e.slug,
      status: e.published ? "published" : "draft",
      position: e.order ?? (i + 1) * 10,
      level: e.level,
      format: e.format,
      audience: e.audience,
      featured: !!e.featured,
      enrolling: !!e.available,
      content,
      modules,
    };
  });
}

function diff(a: unknown, b: unknown, at: string, out: string[]) {
  if (out.length > 40 || Object.is(a, b)) return;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) out.push(`${at}: ${a.length} items, expected ${b.length}`);
    for (let i = 0; i < Math.min(a.length, b.length); i++) diff(a[i], b[i], `${at}[${i}]`, out);
    return;
  }
  if (a && b && typeof a === "object" && typeof b === "object") {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) diff((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], `${at}.${k}`, out);
    return;
  }
  out.push(`${at}: ${JSON.stringify(a)?.slice(0, 80)} but the site shows ${JSON.stringify(b)?.slice(0, 80)}`);
}

/** Every way the seeded database would render differently from the site today (empty = identical). */
export function verifySeed(entries: Entries, courses: CourseRecord[]): string[] {
  const raw = assemble(entries, courses, () => undefined);
  const problems: string[] = [];
  const normal = (b: ContentBundle): ContentBundle => ({
    ...b,
    courses: b.courses.filter((c) => c.published).map((c) => ({ ...c, featured: !!c.featured })),
  });
  for (const [locale, expected] of [["en", EN], ["az", AZ]] as ["en" | "az", ContentBundle][]) {
    const got = merge(raw, locale);
    diff({ ...got, courses: got.courses.map((c) => ({ ...c, featured: !!c.featured })) }, normal(expected), locale, problems);
  }
  return problems;
}
