import { defineArrayMember, defineField, defineType } from "sanity";

export const course = defineType({
  name: "course",
  title: "Course",
  type: "document",
  groups: [
    { name: "card", title: "Card and listing", default: true },
    { name: "page", title: "Course page" },
    { name: "curriculum", title: "Curriculum" },
    { name: "faq", title: "FAQ" },
  ],
  fields: [
    defineField({ name: "title", title: "Course title", type: "localeString", group: "card" }),
    defineField({
      name: "slug",
      title: "URL slug",
      type: "slug",
      group: "card",
      description: "The course page address: /courses/<slug>. Changing it breaks existing links.",
      options: { source: "title.en", maxLength: 80 },
      validation: (rule) => rule.required(),
    }),
    defineField({ name: "eyebrow", title: "Small label above the title", type: "localeString", group: "card" }),
    defineField({ name: "outcome", title: "One-line promise", type: "localeText", group: "card" }),
    defineField({
      name: "level",
      title: "Level",
      type: "string",
      group: "card",
      options: { list: ["Beginner", "Intermediate", "Advanced"], layout: "radio", direction: "horizontal" },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "format",
      title: "Format",
      type: "string",
      group: "card",
      options: { list: ["Cohort", "Self-paced", "Hybrid"], layout: "radio", direction: "horizontal" },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "audience",
      title: "Audience",
      type: "string",
      group: "card",
      options: {
        list: [
          { title: "Professionals", value: "B2C" },
          { title: "Teams", value: "B2B" },
          { title: "Both", value: "Both" },
        ],
        layout: "radio",
        direction: "horizontal",
      },
      initialValue: "Both",
    }),
    defineField({ name: "durationLabel", title: "Duration", type: "localeString", group: "card", description: "For example: 8 weeks" }),
    defineField({ name: "topics", title: "Topic tags", type: "localeStringList", group: "card" }),
    defineField({ name: "available", title: "Taking applications", type: "boolean", group: "card", initialValue: false, description: "Off shows a waitlist form instead of an application form." }),
    defineField({ name: "featured", title: "Show on homepage", type: "boolean", group: "card", initialValue: false }),
    defineField({ name: "published", title: "Visible on the site", type: "boolean", group: "card", initialValue: true }),
    defineField({ name: "order", title: "Sort order", type: "number", group: "card", initialValue: 10 }),

    defineField({ name: "heroH1", title: "Page headline", type: "localeString", group: "page" }),
    defineField({ name: "heroSubhead", title: "Page introduction", type: "localeText", group: "page" }),
    defineField({ name: "outcomes", title: "What you will be able to do", type: "localeStringList", group: "page" }),
    defineField({ name: "audienceFor", title: "A good fit if", type: "localeStringList", group: "page" }),
    defineField({ name: "audienceNotFor", title: "Probably not a fit if", type: "localeStringList", group: "page" }),
    defineField({ name: "capstone", title: "Capstone project", type: "localeText", group: "page" }),
    defineField({ name: "cadence", title: "How the program runs", type: "localeStringList", group: "page" }),
    defineField({ name: "prerequisites", title: "Prerequisites", type: "localeStringList", group: "page" }),
    defineField({ name: "tools", title: "Tools", type: "localeStringList", group: "page" }),
    defineField({ name: "pricingNote", title: "Pricing note", type: "localeString", group: "page" }),
    defineField({
      name: "differentiators",
      title: "What makes it different",
      type: "array",
      group: "page",
      of: [
        defineArrayMember({
          type: "object",
          fields: [
            defineField({ name: "title", title: "Title", type: "localeString" }),
            defineField({ name: "body", title: "Text", type: "localeText" }),
          ],
          preview: { select: { title: "title.en", subtitle: "body.en" } },
        }),
      ],
    }),
    defineField({
      name: "curriculum",
      title: "Curriculum, week by week",
      type: "array",
      group: "curriculum",
      of: [
        defineArrayMember({
          type: "object",
          name: "week",
          fields: [
            defineField({ name: "week", title: "Week number", type: "number" }),
            defineField({ name: "title", title: "Title", type: "localeString" }),
            defineField({ name: "goals", title: "Learning goals", type: "localeStringList" }),
            defineField({ name: "deliverable", title: "Deliverable", type: "localeString" }),
          ],
          preview: {
            select: { week: "week", title: "title.en" },
            prepare: ({ week, title }) => ({ title: `Week ${week ?? "?"}: ${title ?? ""}` }),
          },
        }),
      ],
    }),
    defineField({ name: "faq", title: "Course FAQ", type: "array", group: "faq", of: [defineArrayMember({ type: "qaItem" })] }),
  ],
  orderings: [{ title: "Sort order", name: "order", by: [{ field: "order", direction: "asc" }] }],
  preview: {
    select: { title: "title.en", level: "level", format: "format", available: "available" },
    prepare: ({ title, level, format, available }) => ({
      title,
      subtitle: [level, format, available ? "Open" : "Waitlist"].filter(Boolean).join(" · "),
    }),
  },
});
