import { defineField, defineType } from "sanity";

/**
 * Localized field types. Every translatable field stores both languages
 * side by side ({ en, az }) so an editor sees and edits them together.
 * English is required for publishing; a missing Azerbaijani value is a
 * warning (the site falls back to English for that field).
 */
const LANGS = [
  { id: "en", title: "English" },
  { id: "az", title: "Azərbaycanca" },
] as const;

export const localeString = defineType({
  name: "localeString",
  title: "Localized text",
  type: "object",
  options: { columns: 1 },
  fields: LANGS.map((l) =>
    defineField({
      name: l.id,
      title: l.title,
      type: "string",
      validation: (rule) =>
        l.id === "en" ? rule.required() : rule.warning().custom((v) => (v ? true : "Azerbaijani translation missing, English will be shown.")),
    })
  ),
});

export const localeText = defineType({
  name: "localeText",
  title: "Localized paragraph",
  type: "object",
  fields: LANGS.map((l) =>
    defineField({
      name: l.id,
      title: l.title,
      type: "text",
      rows: 4,
      validation: (rule) =>
        l.id === "en" ? rule.required() : rule.warning().custom((v) => (v ? true : "Azerbaijani translation missing, English will be shown.")),
    })
  ),
});

export const localeStringList = defineType({
  name: "localeStringList",
  title: "Localized list",
  type: "object",
  description: "One item per line. Keep both lists in the same order.",
  fields: LANGS.map((l) =>
    defineField({
      name: l.id,
      title: l.title,
      type: "array",
      of: [{ type: "string" }],
    })
  ),
});

export const qaItem = defineType({
  name: "qaItem",
  title: "Question and answer",
  type: "object",
  fields: [
    defineField({ name: "q", title: "Question", type: "localeString" }),
    defineField({ name: "a", title: "Answer", type: "localeText" }),
  ],
  preview: { select: { title: "q.en", subtitle: "a.en" } },
});
