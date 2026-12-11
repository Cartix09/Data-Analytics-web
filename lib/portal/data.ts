import "server-only";
import { cache } from "react";
import { privateSanityFetch } from "@/lib/sanity/client";
import type { Locale } from "@/content/types";
import { portalMode } from "./config";
import { demoCatalog, demoEnrollments } from "./demo";
import type { Enrollment, Lesson, Module, PortalCourse, RawLesson, RawPortalCourse } from "./types";

const tr = (v: { en?: string; az?: string } | undefined, locale: Locale) => (v?.[locale] || v?.en || "").trim();

/** Always read fresh (no cache) so a revoked enrollment stops working on the next request. */
const loadEnrollments = cache(async (): Promise<Enrollment[]> => {
  const mode = portalMode();
  if (mode === "demo") return demoEnrollments;
  if (mode === "off") return [];
  const doc = await privateSanityFetch<{ students?: Enrollment[] }>(`*[_id == "portal.enrollments"][0]{ students }`);
  return doc?.students ?? [];
});

const loadCatalog = cache(async (): Promise<RawPortalCourse[]> => {
  const mode = portalMode();
  if (mode === "demo") return demoCatalog;
  if (mode === "off") return [];
  const doc = await privateSanityFetch<{ courses?: RawPortalCourse[] }>(`*[_id == "portal.catalog"][0]{ courses }`);
  return doc?.courses ?? [];
});

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Active enrollments for an email: status active and inside the access dates. */
export async function activeEnrollments(email: string): Promise<Enrollment[]> {
  const e = email.toLowerCase().trim();
  const d = today();
  return (await loadEnrollments()).filter(
    (en) =>
      en.email?.toLowerCase().trim() === e &&
      (en.status ?? "active") === "active" &&
      (!en.accessStart || en.accessStart <= d) &&
      (!en.accessEnd || en.accessEnd >= d)
  );
}

function mapLesson(l: RawLesson, locale: Locale, unlocked: boolean): Lesson {
  return {
    slug: l.slug,
    title: tr(l.title, locale),
    type: l.type ?? "video",
    description: tr(l.description, locale) || undefined,
    minutes: l.minutes,
    // Media links are only ever attached for unlocked modules.
    videoUrl: unlocked ? l.videoUrl : undefined,
    materials: unlocked ? (l.materials ?? []).filter((m) => m.url).map((m) => ({ title: tr(m.title, locale), url: m.url })) : [],
  };
}

/** The courses this student is enrolled in, with per-module access resolved on the server. */
export async function studentCourses(email: string, locale: Locale): Promise<PortalCourse[]> {
  const [enrollments, catalog] = await Promise.all([activeEnrollments(email), loadCatalog()]);
  const out: PortalCourse[] = [];
  for (const en of enrollments) {
    const c = catalog.find((x) => x.slug === en.courseSlug);
    if (!c) continue;
    const allowAll = !en.modules || en.modules.length === 0;
    const modules: Module[] = (c.modules ?? []).map((m) => {
      const unlocked = allowAll || en.modules!.includes(m.slug);
      return {
        slug: m.slug,
        title: tr(m.title, locale),
        summary: tr(m.summary, locale) || undefined,
        unlocked,
        lessons: (m.lessons ?? []).map((l) => mapLesson(l, locale, unlocked)),
      };
    });
    out.push({ slug: c.slug, title: tr(c.title, locale), summary: tr(c.summary, locale) || undefined, accessEnd: en.accessEnd, modules });
  }
  return out;
}

export async function isEnrolled(email: string): Promise<boolean> {
  return (await activeEnrollments(email)).length > 0;
}
