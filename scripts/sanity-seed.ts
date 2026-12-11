/**
 * Seeds the Sanity dataset with the website's current content, so editors
 * start from what visitors already see instead of empty forms.
 *
 * Safe by design:
 *   - Every document is written with createIfNotExists: an existing document
 *     (published or draft) is never changed, overwritten or deleted.
 *   - Without --write nothing is sent anywhere: the script only checks the
 *     seed locally (see "verify" below) and lists what it would create.
 *   - No case studies, testimonials or portal records are seeded: those
 *     must come from Alish, approved by the client where relevant.
 *
 * Verify: the seed is run through the site's own GROQ query (groq-js) and
 * mapping (lib/content-merge.ts) and compared with the content the site
 * shows today. A difference fails the run before anything is written.
 *
 * Usage:
 *   pnpm cms:seed                 # verify and list, writes nothing
 *   SANITY_WRITE_TOKEN=... pnpm cms:seed --write
 *       # an Editor token from sanity.io/manage > API > Tokens; pass it
 *       # only in your own shell, never commit it. Delete the token after.
 */
import { evaluate, parse } from "groq-js";
import { enContent } from "@/content/data/en";
import { azContent } from "@/content/data/az";
import { en as enDict } from "@/content/i18n/en";
import { az as azDict } from "@/content/i18n/az";
import { QUERY, merge, type RawBundle } from "@/lib/content-merge";
import type { ContentBundle } from "@/content/types";

type Doc = { _id: string; _type: string; [k: string]: unknown };

const EN = enContent;
const AZ = azContent;

/* ---------------------------------------------------------------- */
/* Building documents                                                */
/* ---------------------------------------------------------------- */

const loc = <T>(en: T, az: T) => ({ en, az });
const keyed = <T extends object>(items: T[], prefix: string, type?: string) =>
  items.map((item, i) => ({ _key: `${prefix}${i + 1}`, ...(type ? { _type: type } : {}), ...item }));
/** Pairs an English list with its Azerbaijani twin item by item. */
function zip<T, R>(en: T[], az: T[], what: string, f: (e: T, a: T, i: number) => R): R[] {
  if (en.length !== az.length) throw new Error(`${what}: ${en.length} English items but ${az.length} Azerbaijani`);
  return en.map((e, i) => f(e, az[i], i));
}
const titled = (en: { title: string; body: string }[], az: { title: string; body: string }[], what: string, type?: string) =>
  keyed(
    zip(en, az, what, (e, a) => ({ title: loc(e.title, a.title), body: loc(e.body, a.body) })),
    what.slice(0, 3),
    type
  );
const qa = (en: { q: string; a: string }[], az: { q: string; a: string }[], what: string) =>
  keyed(zip(en, az, what, (e, a) => ({ q: loc(e.q, a.q), a: loc(e.a, a.a) })), "qa", "qaItem");
const slugId = (s: string) => s.replace(/[^a-zA-Z0-9-]/g, "-");

function buildDocs(): Doc[] {
  const docs: Doc[] = [];
  const h = (en: { eyebrow: string; title: string; subtitle: string }, az: typeof en) => ({
    eyebrow: loc(en.eyebrow, az.eyebrow),
    title: loc(en.title, az.title),
    subtitle: loc(en.subtitle, az.subtitle),
  });

  const eh = enDict.home.hero;
  const ah = azDict.home.hero;
  docs.push({
    _id: "homepage",
    _type: "homepage",
    eyebrow: loc(eh.eyebrow, ah.eyebrow),
    h1: loc(eh.h1, ah.h1),
    subhead: loc(eh.subhead, ah.subhead),
    microTrust: loc(eh.microTrust, ah.microTrust),
  });

  docs.push({
    _id: "consultingPage",
    _type: "consultingPage",
    hero: h(enDict.consultingPage.hero, azDict.consultingPage.hero),
    problems: titled(EN.problems, AZ.problems, "problems", "titledText"),
    engagementModels: keyed(
      zip(EN.engagementModels, AZ.engagementModels, "engagement models", (e, a) => ({
        title: loc(e.title, a.title),
        body: loc(e.body, a.body),
        ...(e.bestFor ? { bestFor: loc(e.bestFor, a.bestFor ?? "") } : {}),
      })),
      "model"
    ),
  });

  docs.push({
    _id: "trainingPage",
    _type: "trainingPage",
    hero: h(enDict.trainingPage.hero, azDict.trainingPage.hero),
    benefits: titled(EN.training.benefits, AZ.training.benefits, "benefits", "titledText"),
    topics: titled(EN.training.topics, AZ.training.topics, "topics", "titledText"),
    formats: titled(EN.training.formats, AZ.training.formats, "formats", "titledText"),
    steps: titled(EN.training.steps, AZ.training.steps, "steps", "titledText"),
  });

  zip(EN.services, AZ.services, "services", (e, a, i) =>
    docs.push({
      _id: `service-${slugId(e.slug)}`,
      _type: "service",
      title: loc(e.title, a.title),
      slug: { _type: "slug", current: e.slug },
      summary: loc(e.summary, a.summary),
      icon: e.icon,
      problems: loc(e.problems, a.problems),
      outcomes: loc(e.outcomes, a.outcomes),
      deliverables: loc(e.deliverables, a.deliverables),
      order: (i + 1) * 10,
    })
  );

  zip(EN.functions, AZ.functions, "departments", (e, a, i) =>
    docs.push({
      _id: `department-${e.key}`,
      _type: "businessFunction",
      key: e.key,
      label: loc(e.label, a.label),
      question: loc(e.question, a.question),
      challenges: loc(e.challenges, a.challenges),
      solutions: loc(e.solutions, a.solutions),
      deliverables: loc(e.deliverables, a.deliverables),
      services: e.services.map((s, j) => ({ _key: `svc${j + 1}`, _type: "reference", _ref: `service-${slugId(s)}` })),
      order: (i + 1) * 10,
    })
  );

  zip(EN.courses, AZ.courses, "courses", (e, a, i) => {
    if (e.slug !== a.slug) throw new Error(`courses: item ${i + 1} is ${e.slug} in English but ${a.slug} in Azerbaijani`);
    docs.push({
      _id: `course-${slugId(e.slug)}`,
      _type: "course",
      title: loc(e.title, a.title),
      slug: { _type: "slug", current: e.slug },
      eyebrow: loc(e.eyebrow, a.eyebrow),
      outcome: loc(e.outcome, a.outcome),
      level: e.level,
      format: e.format,
      audience: e.audience,
      durationLabel: loc(e.durationLabel, a.durationLabel),
      topics: loc(e.topics, a.topics),
      heroH1: loc(e.heroH1, a.heroH1),
      heroSubhead: loc(e.heroSubhead, a.heroSubhead),
      outcomes: loc(e.outcomes, a.outcomes),
      audienceFor: loc(e.audienceFor, a.audienceFor),
      audienceNotFor: loc(e.audienceNotFor, a.audienceNotFor),
      curriculum: keyed(
        zip(e.curriculum, a.curriculum, `${e.slug} curriculum`, (w, x) => ({
          week: w.week,
          title: loc(w.title, x.title),
          goals: loc(w.goals, x.goals),
          deliverable: loc(w.deliverable, x.deliverable),
        })),
        "week"
      ),
      capstone: loc(e.capstone, a.capstone),
      cadence: loc(e.cadence, a.cadence),
      prerequisites: loc(e.prerequisites, a.prerequisites),
      tools: loc(e.tools, a.tools),
      pricingNote: loc(e.pricingNote, a.pricingNote),
      differentiators: titled(e.differentiators ?? [], a.differentiators ?? [], `${e.slug} differentiators`),
      faq: qa(e.faq ?? [], a.faq ?? [], `${e.slug} faq`),
      published: e.published,
      available: e.available,
      featured: e.featured,
      order: e.order ?? (i + 1) * 10,
    });
  });

  for (const slot of ["home", "consulting", "training"] as const) {
    docs.push({ _id: `faq-${slot}`, _type: "faqGroup", slot, items: qa(EN.faq[slot], AZ.faq[slot], `${slot} faq`) });
  }

  const ef = EN.founder;
  const af = AZ.founder;
  docs.push({
    _id: "founder",
    _type: "founder",
    name: ef.name,
    shortRole: loc(ef.shortRole, af.shortRole),
    linkedin: ef.linkedin,
    bio: keyed(zip(ef.bioParagraphs, af.bioParagraphs, "founder bio", (e, a) => loc(e, a)), "bio", "localeText"),
    credentials: loc(ef.credentials, af.credentials),
    qualifications: loc(ef.qualifications, af.qualifications),
    beliefs: titled(ef.beliefs, af.beliefs, "beliefs"),
    quote: loc(ef.quote, af.quote),
  });

  zip(EN.resources.posts, AZ.resources.posts, "journal articles", (e, a, i) =>
    docs.push({
      _id: `article-${i + 1}`,
      _type: "resourcePost",
      title: loc(e.title, a.title),
      category: e.category,
      description: loc(e.description, a.description),
      status: e.status,
      ...(e.href ? { href: e.href } : {}),
      order: (i + 1) * 10,
    })
  );

  const eh2 = EN.studentHub;
  const ah2 = AZ.studentHub;
  docs.push({
    _id: "studentHub",
    _type: "studentHub",
    googleClassroomUrl: eh2.googleClassroomUrl,
    teamsSessions: keyed(
      zip(eh2.teamsSessions, ah2.teamsSessions, "live sessions", (e, a) => ({ day: loc(e.day, a.day), label: loc(e.label, a.label), url: e.url })),
      "session"
    ),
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
  });

  return docs;
}

/* ---------------------------------------------------------------- */
/* Verification                                                      */
/* ---------------------------------------------------------------- */

function diff(a: unknown, b: unknown, at: string, out: string[]) {
  if (out.length > 40) return;
  if (Object.is(a, b)) return;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) out.push(`${at}: ${a.length} items, expected ${b.length}`);
    for (let i = 0; i < Math.min(a.length, b.length); i++) diff(a[i], b[i], `${at}[${i}]`, out);
    return;
  }
  if (a && b && typeof a === "object" && typeof b === "object") {
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    for (const k of keys) diff((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], `${at}.${k}`, out);
    return;
  }
  out.push(`${at}: ${JSON.stringify(a)?.slice(0, 80)} but the site shows ${JSON.stringify(b)?.slice(0, 80)}`);
}

async function verify(docs: Doc[]): Promise<string[]> {
  const raw = (await (await evaluate(parse(QUERY), { dataset: docs })).get()) as RawBundle;
  const problems: string[] = [];
  // An unset "featured" flag and false render the same.
  const normal = (b: ContentBundle): ContentBundle => ({ ...b, courses: b.courses.map((c) => ({ ...c, featured: !!c.featured })) });
  for (const [locale, expected] of [["en", EN], ["az", AZ]] as [("en" | "az"), ContentBundle][]) {
    diff(merge(raw, locale), normal(expected), locale, problems);
  }
  const heroes: [string, unknown, unknown][] = [
    ["en home hero", raw.home?.h1?.en, enDict.home.hero.h1],
    ["az home hero", raw.home?.h1?.az, azDict.home.hero.h1],
    ["en consulting header", raw.consulting?.hero?.title?.en, enDict.consultingPage.hero.title],
    ["az training header", raw.training?.hero?.subtitle?.az, azDict.trainingPage.hero.subtitle],
  ];
  for (const [what, got, want] of heroes) if (got !== want) problems.push(`${what}: ${JSON.stringify(got)} but the site shows ${JSON.stringify(want)}`);
  return problems;
}

/* ---------------------------------------------------------------- */
/* Writing                                                           */
/* ---------------------------------------------------------------- */

async function write(docs: Doc[]) {
  const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;
  const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "production";
  const token = process.env.SANITY_WRITE_TOKEN;
  if (!projectId || !token) {
    console.error("Set NEXT_PUBLIC_SANITY_PROJECT_ID and SANITY_WRITE_TOKEN (an Editor token) to write.");
    process.exit(1);
  }
  const api = `https://${projectId}.api.sanity.io/v2024-01-01/data`;
  const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };

  // Which of these already exist, published or as a draft? Those are left alone.
  const ids = docs.flatMap((d) => [d._id, `drafts.${d._id}`]);
  const existing = await fetch(`${api}/doc/${dataset}/${ids.join(",")}`, { headers }).then(async (r) => {
    if (!r.ok) throw new Error(`Sanity answered ${r.status} while checking existing documents.`);
    return new Set(((await r.json()).documents as { _id: string }[]).map((d) => d._id.replace(/^drafts\./, "")));
  });
  const fresh = docs.filter((d) => !existing.has(d._id));
  for (const d of docs) console.log(`${existing.has(d._id) ? "keep   " : "create "} ${d._id}`);
  if (!fresh.length) return console.log("\nNothing to create: every document already exists.");

  const res = await fetch(`${api}/mutate/${dataset}?returnIds=true`, {
    method: "POST",
    headers,
    body: JSON.stringify({ mutations: fresh.map((d) => ({ createIfNotExists: d })) }),
  });
  if (!res.ok) throw new Error(`Sanity answered ${res.status}: ${(await res.text()).slice(0, 300)}`);
  console.log(`\nCreated ${fresh.length} documents. Existing documents were not touched.`);
}

/* ---------------------------------------------------------------- */

const docs = buildDocs();
const problems = await verify(docs);
if (problems.length) {
  console.error(`The seed would change what the site shows:\n  ${problems.join("\n  ")}`);
  process.exit(1);
}
console.log(`Verified: ${docs.length} documents reproduce the current site exactly, in English and Azerbaijani.`);
if (process.argv.includes("--write")) await write(docs);
else console.log(`Dry run, nothing written. Documents:\n  ${docs.map((d) => d._id).join("\n  ")}\nRun with --write and SANITY_WRITE_TOKEN to create the missing ones.`);
