import { z } from "zod";

/**
 * Campaign events: anonymous counts of what visitors do on /bootcamp.
 * No cookies, no personal data, no IP address or device details are kept;
 * only the event, an optional detail (a button's place, an intent or a
 * score) and the campaign source from the UTM parameters.
 */
export const BOOTCAMP_EVENTS = [
  "view",
  "quiz_complete",
  "cta_click",
  "whatsapp_click",
  "instagram_click",
  "free_request",
  "form_open",
  "application_submit",
] as const;

export type BootcampEvent = (typeof BOOTCAMP_EVENTS)[number];

const short = z
  .string()
  .trim()
  .max(80)
  .regex(/^[\w .:/@+-]*$/u)
  .optional();

export const EventSchema = z.object({
  e: z.enum(BOOTCAMP_EVENTS),
  d: short,
  l: z.enum(["az", "en"]).optional(),
  s: short,
  m: short,
  c: short,
  x: short,
});

export type EventPayload = z.infer<typeof EventSchema>;

/** UTM values as the visitor arrived with them. */
export interface Attribution {
  source?: string;
  medium?: string;
  campaign?: string;
  content?: string;
  term?: string;
}

export const AttributionSchema = z
  .object({ source: short, medium: short, campaign: short, content: short, term: short })
  .partial();
