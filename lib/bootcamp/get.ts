import "server-only";
import { az } from "@/content/bootcamp/az";
import { en } from "@/content/bootcamp/en";
import { BOOTCAMP_SETTINGS, BOOTCAMP_TESTIMONIALS } from "@/content/bootcamp/settings";
import type { BcLocale, BootcampCopy, BootcampSettings, BootcampTestimonial } from "@/content/bootcamp/types";
import { deliveryConfigured } from "@/lib/forms";
import { offerState, type OfferState } from "./offer";

export interface BootcampData {
  locale: BcLocale;
  settings: BootcampSettings;
  copy: BootcampCopy;
  testimonials: BootcampTestimonial[];
  offer: OfferState;
  /** A draft shown for review (banner, noindex). */
  preview: boolean;
  /** The page may be shown at all. */
  visible: boolean;
  /** The application form can deliver a submission; otherwise only WhatsApp and Instagram are offered. */
  formAvailable: boolean;
}

/** Drafts are visible in development, and in production only with BOOTCAMP_PREVIEW=1. */
export const previewAllowed = () => process.env.NODE_ENV !== "production" || process.env.BOOTCAMP_PREVIEW === "1";

export async function getBootcamp(locale: BcLocale): Promise<BootcampData> {
  const settings = BOOTCAMP_SETTINGS;
  const draft = settings.status === "draft";
  return {
    locale,
    settings,
    copy: locale === "en" ? en : az,
    testimonials: BOOTCAMP_TESTIMONIALS.filter((t) => t.locale === "all" || t.locale === locale),
    offer: offerState(settings),
    preview: draft,
    visible: !draft || previewAllowed(),
    // Development writes submissions to a local outbox, so the form works there too.
    formAvailable: deliveryConfigured() || process.env.NODE_ENV !== "production",
  };
}
