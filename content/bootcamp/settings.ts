import type { BootcampSettings, BootcampTestimonial } from "./types";

/**
 * The bootcamp offer, as proposed in Alish's draft page. Every value here
 * needs Alish's confirmation before the campaign goes live: prices, the
 * early registration rule, the bonus, the dates and any place count.
 *
 * To launch: set status to "live" (and the dates, if the offer has them).
 * While status is "draft", production answers 404 for /bootcamp.
 */
export const BOOTCAMP_SETTINGS: BootcampSettings = {
  status: "draft",
  startsOn: undefined,
  endsOn: undefined,
  currency: "AZN",
  regularPrice: 300,
  early: { enabled: true, price: 200, endsOn: undefined, seats: 20 },
  bonusEnabled: true,
  // Hidden until someone counts real, paid early registrations by hand.
  availability: { show: false, taken: 0 },
  contacts: {
    whatsappDigits: "48502909557",
    instagramDm: "https://ig.me/m/alishniftaliyev",
    instagramProfile: "https://www.instagram.com/alishniftaliyev/",
    instagramHandle: "@alishniftaliyev",
  },
  tagMessagesWithSource: false,
  courseSlug: "data-analytics-bootcamp",
};

/**
 * Real testimonials only, each with the person's written permission to
 * publish it. The section stays hidden while this list is empty.
 */
export const BOOTCAMP_TESTIMONIALS: BootcampTestimonial[] = [];
