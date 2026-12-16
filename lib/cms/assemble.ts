/**
 * Turns stored website sections (lib/cms/schema.ts) and course rows into the
 * RawBundle that lib/content-merge.ts maps onto the page components. Pure:
 * no server APIs, so the seed script can prove that migrated content
 * reproduces the current site exactly.
 */
import type { L, RawBundle } from "@/lib/content-merge";

type Obj = Record<string, unknown>;
export type Entries = Record<string, Obj | null | undefined>;

export interface MediaRef {
  url: string;
  width?: number | null;
  height?: number | null;
  alt_en?: string | null;
  alt_az?: string | null;
}
export type MediaLookup = (id: unknown) => MediaRef | undefined;

/** Course marketing fields, stored in courses.content. */
export interface CourseContent {
  title?: L<string>;
  eyebrow?: L<string>;
  outcome?: L<string>;
  durationLabel?: L<string>;
  topics?: L<string[]>;
  heroH1?: L<string>;
  heroSubhead?: L<string>;
  outcomes?: L<string[]>;
  audienceFor?: L<string[]>;
  audienceNotFor?: L<string[]>;
  capstone?: L<string>;
  cadence?: L<string[]>;
  prerequisites?: L<string[]>;
  tools?: L<string[]>;
  pricingNote?: L<string>;
  differentiators?: { _key?: string; title?: L<string>; body?: L<string> }[];
  faq?: { _key?: string; q?: L<string>; a?: L<string> }[];
}

/** Module fields, stored in course_modules.content. */
export interface ModuleContent {
  title?: L<string>;
  summary?: L<string>;
  goals?: L<string[]>;
  deliverable?: L<string>;
}

export interface CourseRecord {
  slug: string;
  status: string;
  position: number;
  level: string;
  format: string;
  audience: string;
  featured: boolean;
  enrolling: boolean;
  content: CourseContent;
  modules: { position: number; status: string; content: ModuleContent }[];
}

const items = (v: unknown): Obj[] => (Array.isArray(v) ? (v as Obj[]).filter((i) => i && typeof i === "object" && !i._hidden) : []);
const image = (id: unknown, media: MediaLookup) => {
  const m = media(id);
  return m ? { url: m.url, width: m.width ?? undefined, height: m.height ?? undefined, alt: { en: m.alt_en ?? "", az: m.alt_az ?? "" } } : null;
};

export function assemble(entries: Entries, courses: CourseRecord[], media: MediaLookup): RawBundle {
  const e = (key: string) => entries[key] ?? null;
  const settings = e("settings");
  const founder = e("founder");
  const hub = e("studentHub");
  const consulting = e("consulting");
  const training = e("training");

  return {
    settings: settings as RawBundle["settings"],
    home: e("home") as RawBundle["home"],
    courses: courses
      .filter((c) => c.status === "published")
      .sort((a, b) => a.position - b.position)
      .map((c) => ({
        ...c.content,
        slug: c.slug,
        level: c.level,
        format: c.format,
        audience: c.audience,
        featured: c.featured,
        available: c.enrolling,
        published: true,
        order: c.position,
        curriculum: c.modules
          .filter((m) => m.status === "published")
          .sort((a, b) => a.position - b.position)
          .map((m, i) => ({ week: i + 1, title: m.content.title, goals: m.content.goals, deliverable: m.content.deliverable })),
      })),
    services: items(e("services")?.items) as RawBundle["services"],
    functions: items(e("departments")?.items) as RawBundle["functions"],
    consulting: consulting
      ? { hero: consulting.hero as never, problems: items(consulting.problems), engagementModels: items(consulting.engagementModels) }
      : null,
    training: training
      ? {
          hero: training.hero as never,
          benefits: items(training.benefits),
          topics: items(training.topics),
          formats: items(training.formats),
          steps: items(training.steps),
        }
      : null,
    caseStudies: items(e("caseStudies")?.items)
      .filter((c) => c.approved === true)
      .map((c) => ({ ...c, images: (Array.isArray(c.images) ? c.images : []).map((id) => image(id, media)).filter(Boolean) })) as RawBundle["caseStudies"],
    testimonials: items(e("testimonials")?.items).filter((t) => t.approved === true) as RawBundle["testimonials"],
    faq: (
      [
        ["home", "faqHome"],
        ["consulting", "faqConsulting"],
        ["training", "faqTraining"],
      ] as const
    )
      .filter(([, key]) => e(key))
      .map(([slot, key]) => ({ slot, items: items(e(key)?.items) })) as RawBundle["faq"],
    founder: founder
      ? ({
          ...founder,
          bio: items(founder.bio).map((p) => p.text as L<string>),
          beliefs: items(founder.beliefs),
          experience: items(founder.experience),
          photo: image(founder.photo, media),
        } as RawBundle["founder"])
      : null,
    posts: items(e("resources")?.posts) as RawBundle["posts"],
    hub: hub ? ({ ...hub, teamsSessions: items(hub.teamsSessions), materials: items(hub.materials) } as RawBundle["hub"]) : null,
  };
}
