/**
 * Course application options and stages, shared by the public form, the
 * API and the admin panel.
 */
export const EXPERIENCE = ["new", "basic", "regular", "advanced"] as const;
export const FORMATS = ["live", "recorded", "mixed", "unsure"] as const;
export type Experience = (typeof EXPERIENCE)[number];
export type LearningFormat = (typeof FORMATS)[number];

/** The application pipeline, in order. */
export const STAGES = ["new", "contacted", "accepted", "awaiting_payment", "enrolled", "closed"] as const;
export type Stage = (typeof STAGES)[number];
export const STAGE_LABELS: Record<Stage, string> = {
  new: "New application",
  contacted: "Contacted",
  accepted: "Accepted",
  awaiting_payment: "Awaiting payment",
  enrolled: "Enrolled",
  closed: "Closed",
};
/** Short labels for tabs and badges. */
export const STAGE_SHORT: Record<Stage, string> = {
  new: "New",
  contacted: "Contacted",
  accepted: "Accepted",
  awaiting_payment: "Awaiting payment",
  enrolled: "Enrolled",
  closed: "Closed",
};

/**
 * The enquiry status kept in step with an application's stage, so the
 * general enquiry list and its counts stay meaningful.
 */
export const STAGE_TO_ENQUIRY_STATUS: Record<Stage, "new" | "contacted" | "accepted" | "proposal" | "closed"> = {
  new: "new",
  contacted: "contacted",
  accepted: "accepted",
  awaiting_payment: "proposal",
  enrolled: "closed",
  closed: "closed",
};

/** Badge colour per stage in the admin panel. */
export const stageTone = (s: Stage) => (s === "new" ? "info" : s === "enrolled" ? "success" : s === "closed" ? "neutral" : s === "awaiting_payment" ? "warning" : "accent") as "info" | "success" | "neutral" | "warning" | "accent";
