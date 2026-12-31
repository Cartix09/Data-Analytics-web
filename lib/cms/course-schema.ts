/**
 * Editable fields of courses, modules and lessons, in the same field
 * language as website sections (lib/cms/schema.ts), so the same editor,
 * validation and translation checks apply.
 *
 * Course payload: { slug, level, format, audience, category, featured,
 * enrolling, instructorId, imageId, content: { ...localized marketing text } }
 */
import type { Field, SectionDef } from "./schema";
import { bootcampModuleFields } from "./bootcamp-schema";
import { BOOTCAMP_SETTINGS } from "@/content/bootcamp/settings";

const t = (name: string, label: string, extra: Partial<Extract<Field, { kind: "text" }>> = {}): Field => ({ kind: "text", name, label, ...extra });
const list = (name: string, label: string, help?: string): Field => ({ kind: "list", name, label, help });

export function courseDef(instructors: { value: string; label: string }[]): SectionDef {
  return {
    key: "course",
    title: "Course",
    group: "Pages",
    description: "",
    path: "/courses",
    fields: [
      {
        kind: "group",
        name: "content",
        label: "Course page",
        fields: [
          t("title", "Course title", { required: true, max: 120 }),
          t("eyebrow", "Small label above the title", { max: 80 }),
          t("outcome", "Short description (course cards)", { multiline: true, required: true, max: 300 }),
          t("heroH1", "Headline on the course page", { max: 160, help: "Leave empty to use the course title." }),
          t("heroSubhead", "Introduction on the course page", { multiline: true, max: 500 }),
          t("durationLabel", "Duration", { max: 60, help: "For example: 8 weeks, 2 sessions a week." }),
          t("pricingNote", "Displayed price or pricing note", { multiline: true, max: 300, help: "Shown on the course page. It does not affect anyone's access." }),
          list("topics", "Topics (course cards)"),
          list("outcomes", "Learning objectives"),
          list("prerequisites", "Prerequisites"),
          list("audienceFor", "Who it is for"),
          list("audienceNotFor", "Who it is not for"),
          list("tools", "Tools used"),
          list("cadence", "Schedule and format details"),
          t("capstone", "Final project", { multiline: true, max: 800 }),
          {
            kind: "items",
            name: "differentiators",
            label: "What makes it different",
            itemLabel: "Point",
            titleField: "title",
            fields: [t("title", "Title", { required: true, max: 100 }), t("body", "Text", { multiline: true, required: true, max: 500 })],
          },
          {
            kind: "items",
            name: "faq",
            label: "Course FAQ",
            itemLabel: "Question",
            titleField: "q",
            fields: [t("q", "Question", { required: true, max: 200 }), t("a", "Answer", { multiline: true, required: true, max: 1200 })],
          },
        ],
      },
      {
        kind: "group",
        name: "settings",
        label: "Settings",
        fields: [
          t("slug", "Web address", { localized: false, required: true, max: 60, help: "Lowercase letters, numbers and hyphens: anlytics.pl/courses/<web-address>. Changing it breaks old links." }),
          {
            kind: "select",
            name: "level",
            label: "Difficulty",
            options: ["Beginner", "Intermediate", "Advanced"].map((v) => ({ value: v, label: v })),
            required: true,
          },
          {
            kind: "select",
            name: "format",
            label: "Format",
            options: [
              { value: "Cohort", label: "Cohort (live group)" },
              { value: "Self-paced", label: "Self-paced" },
              { value: "Hybrid", label: "Hybrid" },
            ],
            required: true,
          },
          {
            kind: "select",
            name: "audience",
            label: "Audience",
            options: [
              { value: "B2C", label: "Individuals" },
              { value: "B2B", label: "Companies" },
              { value: "Both", label: "Individuals and companies" },
            ],
            required: true,
          },
          t("category", "Category", { localized: false, max: 60, help: "For example: Power BI, SQL, Excel." }),
          { kind: "select", name: "instructorId", label: "Instructor", options: instructors, help: "Instructors can edit only the courses assigned to them." },
          { kind: "toggle", name: "enrolling", label: "Taking applications", help: "Off: the course page offers the waitlist instead." },
          { kind: "toggle", name: "featured", label: "Featured", help: "Highlighted on the courses page." },
          {
            kind: "toggle",
            name: "listed",
            label: "Show on the courses page",
            help: "Off: no public course page and no card on /courses, for a course sold elsewhere (such as the bootcamp on /bootcamp). Enrolled students still open it in the learning portal.",
          },
          { kind: "image", name: "imageId", label: "Course image", help: "Shown on the course card in the learning portal." },
        ],
      },
    ],
  };
}

export const moduleDef: SectionDef = {
  key: "module",
  title: "Module",
  group: "Pages",
  description: "",
  path: "/courses",
  fields: [
    t("title", "Module title", { required: true, max: 120 }),
    t("summary", "Summary", { multiline: true, max: 400, help: "Shown to students in the portal." }),
    list("goals", "Goals", "Shown in the public curriculum. One per line."),
    t("deliverable", "Deliverable", { max: 200, help: "What students produce in this module (public curriculum)." }),
  ],
};

/** The bootcamp course's modules also carry how they appear on /bootcamp, in both languages. */
export const isBootcampCourse = (slug: string) => slug === BOOTCAMP_SETTINGS.courseSlug;
export const moduleDefFor = (courseSlug: string): SectionDef =>
  isBootcampCourse(courseSlug) ? { ...moduleDef, fields: [...moduleDef.fields, bootcampModuleFields], bilingual: true } : moduleDef;

export const lessonDef: SectionDef = {
  key: "lesson",
  title: "Lesson",
  group: "Pages",
  description: "",
  path: "/learn",
  fields: [
    t("title", "Lesson title", { required: true, max: 140 }),
    t("summary", "Short description", { multiline: true, max: 500, help: "Shown under the video. For external lessons, explains what the link opens." }),
    t("body", "Written lesson", {
      multiline: true,
      max: 30_000,
      help: "Formatting: ## Heading, ### Subheading, - bullet, 1. numbered, **bold**, *italic*, `code`, [link text](https://...), and ``` for code blocks.",
    }),
  ],
};

export const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
