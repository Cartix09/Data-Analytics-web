import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { batch, first, hasDb, placeholders, stmt } from "@/lib/server/db";
import type { RawBundle } from "@/lib/content-merge";
import { assemble, type CourseRecord, type Entries, type MediaRef } from "./assemble";
import { bootcampMediaIds, type BootcampEntries, type CourseModuleRow } from "@/lib/bootcamp/cms";
import { BOOTCAMP_SETTINGS } from "@/content/bootcamp/settings";
import { PREVIEW_COOKIE } from "@/lib/cookie-names";

/**
 * Published website content from D1.
 *
 * Every request reads one small row (app_meta.content_version); the full
 * content is reloaded only when that number changes, which every publish
 * does. So a publish is visible on the next page view, on every Worker
 * instance, with no deploy and no stale cache.
 *
 * When the database cannot be read the site falls back to the built-in text
 * (content/data) rather than failing, and the error is logged and reported
 * in the admin panel (System status). It is never silently swallowed.
 */

export { PREVIEW_COOKIE };

type Loaded = { version: string; raw: RawBundle; ui: UiOverrides; bootcamp: BootcampLoaded };

/** The bootcamp campaign's stored sections, their photos and the course its modules come from. */
export interface BootcampLoaded {
  entries: BootcampEntries;
  media: Record<string, MediaRef>;
  course: { id: string; slug: string; status: string } | null;
  modules: CourseModuleRow[];
}
export type UiOverrides = { en?: Record<string, string>; az?: Record<string, string> };

let isolateCache: Loaded | null = null;
let lastError: { at: number; message: string } | null = null;
export const contentHealth = () => ({ lastError });

const parse = (s: string | null | undefined) => {
  if (!s) return null;
  try {
    return JSON.parse(s) as Record<string, unknown>;
  } catch {
    return null;
  }
};

function mediaIds(entries: Entries): string[] {
  const ids = new Set<string>();
  const founder = entries.founder;
  if (typeof founder?.photo === "string") ids.add(founder.photo);
  const cs = entries.caseStudies?.items;
  if (Array.isArray(cs)) for (const c of cs) if (Array.isArray(c?.images)) for (const id of c.images) if (typeof id === "string") ids.add(id);
  for (const id of bootcampMediaIds(entries)) ids.add(id);
  return [...ids];
}

export const publicMediaUrl = (storageKey: string) => `/media/${storageKey.split("/").map(encodeURIComponent).join("/")}`;

async function load(mode: "published" | "draft", version: string): Promise<Loaded> {
  const statuses = mode === "published" ? ["published"] : ["published", "draft"];
  const st = placeholders(statuses.length);
  // One round trip for the content, the listed courses with their modules, and the bootcamp
  // course. Modules are joined to their course rather than listed by id: D1 allows 100 bound
  // parameters, and a catalogue can have more courses than that.
  const [entryRes, courseRes, moduleRes, bcCourseRes, bcModuleRes] = await batch([
    stmt(mode === "published" ? `SELECT key, published AS data FROM content_entries` : `SELECT key, COALESCE(draft, published) AS data FROM content_entries`),
    // Unlisted courses (listed = 0) have no public page or card; students still open them in the portal.
    stmt(`SELECT id, slug, status, position, level, format, audience, featured, enrolling, content FROM courses WHERE status IN (${st}) AND listed = 1 ORDER BY position`, ...statuses),
    stmt(
      `SELECT m.course_id, m.position, m.status, m.content FROM course_modules m JOIN courses c ON c.id = m.course_id
        WHERE c.status IN (${st}) AND c.listed = 1 AND m.status IN (${st})`,
      ...statuses,
      ...statuses
    ),
    // The bootcamp campaign: its sections, photos and the modules of its course (any status but archived).
    stmt(`SELECT id, slug, status FROM courses WHERE slug = ? AND status <> 'archived'`, BOOTCAMP_SETTINGS.courseSlug),
    stmt(
      `SELECT m.id, m.position, m.status, m.content FROM course_modules m JOIN courses c ON c.id = m.course_id WHERE c.slug = ? AND c.status <> 'archived' AND m.status <> 'archived' ORDER BY m.position`,
      BOOTCAMP_SETTINGS.courseSlug
    ),
  ]);
  const rows = (entryRes?.results ?? []) as { key: string; data: string | null }[];
  const courseRows = (courseRes?.results ?? []) as { id: string; slug: string; status: string; position: number; level: string; format: string; audience: string; featured: number; enrolling: number; content: string }[];
  const moduleRows = (moduleRes?.results ?? []) as { course_id: string; position: number; status: string; content: string }[];
  const entries: Entries = {};
  for (const r of rows) entries[r.key] = parse(r.data);

  const modulesBy = new Map<string, typeof moduleRows>();
  for (const m of moduleRows) modulesBy.set(m.course_id, [...(modulesBy.get(m.course_id) ?? []), m]);
  const courses: CourseRecord[] = courseRows.map((c) => ({
    slug: c.slug,
    // A draft course shows in preview as if it were published.
    status: "published",
    position: c.position,
    level: c.level,
    format: c.format,
    audience: c.audience,
    featured: !!c.featured,
    enrolling: !!c.enrolling,
    content: parse(c.content) ?? {},
    modules: (modulesBy.get(c.id) ?? []).map((m) => ({ position: m.position, status: "published", content: parse(m.content) ?? {} })),
  }));

  const ids = mediaIds(entries);
  const media = new Map<string, MediaRef>();
  if (ids.length) {
    const chunks: string[][] = [];
    for (let i = 0; i < ids.length; i += 90) chunks.push(ids.slice(i, i + 90));
    const found = (
      await batch(chunks.map((ch) => stmt(`SELECT id, storage_key, width, height, alt_en, alt_az FROM media WHERE bucket = 'public' AND status = 'ready' AND id IN (${placeholders(ch.length)})`, ...ch)))
    ).flatMap((r) => (r.results ?? []) as { id: string; storage_key: string; width: number | null; height: number | null; alt_en: string | null; alt_az: string | null }[]);
    for (const m of found) media.set(m.id, { url: publicMediaUrl(m.storage_key), width: m.width, height: m.height, alt_en: m.alt_en, alt_az: m.alt_az });
  }

  const bootcampEntries: BootcampEntries = Object.fromEntries(Object.entries(entries).filter(([k]) => k.startsWith("bootcamp")));
  const bcCourse = ((bcCourseRes?.results ?? [])[0] as { id: string; slug: string; status: string } | undefined) ?? null;
  const bcModules = bcCourse
    ? ((bcModuleRes?.results ?? []) as { id: string; position: number; status: string; content: string }[]).map((m) => ({
        id: m.id,
        position: m.position,
        status: m.status,
        content: parse(m.content) ?? {},
      }))
    : [];
  const bcMedia = Object.fromEntries(bootcampMediaIds(bootcampEntries).flatMap((id) => (media.has(id) ? [[id, media.get(id)!]] : [])));

  return {
    version,
    raw: assemble(entries, courses, (id) => (typeof id === "string" ? media.get(id) : undefined)),
    ui: (entries.ui as UiOverrides) ?? {},
    bootcamp: { entries: bootcampEntries, media: bcMedia, course: bcCourse, modules: bcModules },
  };
}

/** Staff preview of unpublished changes; checked against the session, never trusted from the cookie alone. */
async function previewing(): Promise<boolean> {
  const store = await cookies();
  if (store.get(PREVIEW_COOKIE)?.value !== "1") return false;
  const { currentUser } = await import("@/lib/server/auth");
  const { isStaff } = await import("@/lib/auth/roles");
  const user = await currentUser();
  return !!user && isStaff(user.role);
}

export const isPreview = cache(previewing);

/** The stored content for this request, or null to use the built-in content. */
export const loadContent = cache(async (): Promise<Loaded | null> => {
  if (!hasDb()) return null;
  try {
    const versionRow = await first<{ value: string }>(`SELECT value FROM app_meta WHERE key = 'content_version'`);
    const version = versionRow?.value ?? "0";
    if (await isPreview()) return await load("draft", `draft-${version}`);
    if (isolateCache?.version === version) return isolateCache;
    isolateCache = await load("published", version);
    lastError = null;
    return isolateCache;
  } catch (e) {
    lastError = { at: Date.now(), message: (e as Error).message };
    console.error("[cms] Could not read website content from D1; showing built-in content.", (e as Error).message);
    return isolateCache ?? null;
  }
});
