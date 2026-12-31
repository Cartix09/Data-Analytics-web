import "server-only";
import { cache } from "react";
import type { BcLocale, BootcampCopy, BootcampProfile, BootcampSettings, BootcampTestimonial } from "@/content/bootcamp/types";
import { deliveryConfigured } from "@/lib/forms";
import { isPreview, loadContent } from "@/lib/cms/store";
import { first, hasDb } from "@/lib/server/db";
import { copyFrom, modulesFromCourse, profileFrom, settingsFrom, testimonialsFrom } from "./cms";
import { offerState, type OfferState } from "./offer";

export interface BootcampData {
  locale: BcLocale;
  settings: BootcampSettings;
  copy: BootcampCopy;
  testimonials: BootcampTestimonial[];
  profile: BootcampProfile;
  offer: OfferState;
  /** A draft shown for review (banner, noindex). */
  preview: boolean;
  /** The page may be shown at all. */
  visible: boolean;
  /** The application form can deliver a submission; otherwise only WhatsApp and Instagram are offered. */
  formAvailable: boolean;
  /** The course the campaign sells (admin platform), once it is set up. */
  courseId: string | null;
}

/**
 * Drafts are visible in development, in production with BOOTCAMP_PREVIEW=1,
 * and to signed-in staff who turned on preview from the admin panel.
 */
export const previewAllowed = () => process.env.NODE_ENV !== "production" || process.env.BOOTCAMP_PREVIEW === "1";

/** Real, paid, active enrolments in the whole bootcamp (not single modules): the only automatic source of a place count. */
const paidEnrolments = cache(async (courseId: string): Promise<number | null> => {
  try {
    return (await first<{ n: number }>(`SELECT COUNT(*) AS n FROM enrollments WHERE course_id = ? AND status = 'active' AND payment_status = 'paid' AND full_access = 1`, courseId))?.n ?? 0;
  } catch (e) {
    console.error("[bootcamp] Could not count enrolments; the place count is hidden.", (e as Error).message);
    return null;
  }
});

/**
 * The campaign as published in the admin panel (or as drafted, for staff
 * previewing), on top of the built-in content in content/bootcamp. Without
 * a database the built-in content is used as it is.
 */
export const getBootcamp = cache(async (locale: BcLocale): Promise<BootcampData> => {
  const loaded = await loadContent();
  const bc = loaded?.bootcamp;
  const entries = bc?.entries ?? {};
  const settings = settingsFrom(entries);
  const copy = copyFrom(entries, locale);
  const modules = bc?.course && bc.modules.length ? modulesFromCourse(bc.modules, locale) : null;
  const withModules: BootcampCopy = modules?.length ? { ...copy, programme: { ...copy.programme, modules } } : copy;

  const media = (id: string | null) => (id ? bc?.media[id] : undefined);
  const profile = profileFrom(entries);
  const portrait = media(profile.photoId);

  // Places: real paid enrolments, or the number an administrator entered.
  let counted = settings;
  if (settings.availability.source === "enrolments") {
    const n = bc?.course && hasDb() ? await paidEnrolments(bc.course.id) : null;
    counted = n === null ? { ...settings, availability: { ...settings.availability, show: false, taken: 0 } } : { ...settings, availability: { ...settings.availability, taken: n } };
  }

  const draft = settings.status === "draft";
  return {
    locale,
    settings: counted,
    copy: withModules,
    testimonials: testimonialsFrom(entries)
      .filter((t) => t.locale === "all" || t.locale === locale)
      .map((t) => {
        const img = media(t.photoId);
        return { quote: t.quote, name: t.name, role: t.role, locale: t.locale, ...(img ? { photo: { url: img.url, width: img.width ?? undefined, height: img.height ?? undefined } } : {}) };
      }),
    profile: {
      name: profile.name,
      linkedinUrl: profile.linkedinUrl,
      ...(portrait ? { photo: { url: portrait.url, width: portrait.width ?? undefined, height: portrait.height ?? undefined, alt: (locale === "az" ? portrait.alt_az : portrait.alt_en) || profile.name } } : {}),
    },
    offer: offerState(counted),
    preview: draft,
    visible: !draft || previewAllowed() || (await isPreview()),
    // Development stores submissions locally, so the form works there too.
    formAvailable: deliveryConfigured() || process.env.NODE_ENV !== "production",
    courseId: bc?.course?.id ?? null,
  };
});
