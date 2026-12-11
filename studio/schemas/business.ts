import { defineArrayMember, defineField, defineType } from "sanity";

/**
 * B2B content: department solutions, consulting and training page content,
 * case studies and testimonials. Case studies and testimonials appear on the
 * site only when "approved" is ticked, so drafts and unconfirmed material
 * never reach a visitor.
 */

const textItems = (name: string, title: string, description?: string) =>
  defineField({ name, title, description, type: "array", of: [defineArrayMember({ type: "titledText" })] });

export const titledText = defineType({
  name: "titledText",
  title: "Title and text",
  type: "object",
  fields: [
    defineField({ name: "title", title: "Title", type: "localeString" }),
    defineField({ name: "body", title: "Text", type: "localeText" }),
  ],
  preview: { select: { title: "title.en", subtitle: "body.en" } },
});

export const businessFunction = defineType({
  name: "businessFunction",
  title: "Solution by department",
  type: "document",
  fields: [
    defineField({
      name: "key",
      title: "Department",
      description: "Selects the illustrative dashboard shown with this department.",
      type: "string",
      options: {
        list: [
          { title: "Executive management", value: "executive" },
          { title: "Finance", value: "finance" },
          { title: "Sales and commercial", value: "sales" },
          { title: "Supply chain", value: "supply" },
          { title: "Operations", value: "operations" },
          { title: "Business intelligence", value: "bi" },
          { title: "Corporate training", value: "training" },
        ],
      },
      validation: (rule) => rule.required(),
    }),
    defineField({ name: "label", title: "Tab label", type: "localeString" }),
    defineField({ name: "question", title: "The question this team asks", type: "localeString" }),
    defineField({ name: "challenges", title: "Typical challenges", type: "localeStringList" }),
    defineField({ name: "solutions", title: "What we deliver", type: "localeStringList" }),
    defineField({ name: "deliverables", title: "Example deliverables", type: "localeStringList" }),
    defineField({
      name: "services",
      title: "Related services",
      type: "array",
      of: [defineArrayMember({ type: "reference", to: [{ type: "service" }] })],
    }),
    defineField({ name: "order", title: "Sort order", type: "number", initialValue: 10 }),
  ],
  orderings: [{ title: "Sort order", name: "order", by: [{ field: "order", direction: "asc" }] }],
  preview: { select: { title: "label.en", subtitle: "question.en" } },
});

export const consultingPage = defineType({
  name: "consultingPage",
  title: "Consulting page",
  type: "document",
  fields: [
    defineField({
      name: "hero",
      title: "Page header",
      description: "The first thing visitors read. Leave a language empty to keep the current text.",
      type: "object",
      fields: [
        defineField({ name: "eyebrow", title: "Small label above the headline", type: "localeString" }),
        defineField({ name: "title", title: "Headline", type: "localeString" }),
        defineField({ name: "subtitle", title: "Introduction", type: "localeText" }),
      ],
    }),
    textItems("problems", "Problems we solve", "Shown on the homepage and the consulting page."),
    defineField({
      name: "engagementModels",
      title: "Engagement models",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          fields: [
            defineField({ name: "title", title: "Title", type: "localeString" }),
            defineField({ name: "body", title: "Text", type: "localeText" }),
            defineField({ name: "bestFor", title: "Best for", type: "localeString" }),
          ],
          preview: { select: { title: "title.en", subtitle: "bestFor.en" } },
        }),
      ],
    }),
  ],
  preview: { prepare: () => ({ title: "Consulting page" }) },
});

export const trainingPage = defineType({
  name: "trainingPage",
  title: "Corporate training page",
  type: "document",
  fields: [
    defineField({
      name: "hero",
      title: "Page header",
      description: "The first thing visitors read. Leave a language empty to keep the current text.",
      type: "object",
      fields: [
        defineField({ name: "eyebrow", title: "Small label above the headline", type: "localeString" }),
        defineField({ name: "title", title: "Headline", type: "localeString" }),
        defineField({ name: "subtitle", title: "Introduction", type: "localeText" }),
      ],
    }),
    textItems("benefits", "Why companies train"),
    textItems("topics", "What teams learn"),
    textItems("formats", "Formats"),
    textItems("steps", "How it works", "Shown in order and numbered automatically."),
  ],
  preview: { prepare: () => ({ title: "Corporate training page" }) },
});

const approved = defineField({
  name: "approved",
  title: "Approved for publication",
  description: "Tick only when the client has confirmed in writing that this may be published. Unticked items never appear on the site.",
  type: "boolean",
  initialValue: false,
});

export const caseStudy = defineType({
  name: "caseStudy",
  title: "Case study",
  type: "document",
  fields: [
    defineField({ name: "title", title: "Title", type: "localeString" }),
    defineField({ name: "slug", title: "Slug", type: "slug", options: { source: "title.en" }, validation: (rule) => rule.required() }),
    defineField({
      name: "kind",
      title: "Type",
      type: "string",
      options: {
        list: [
          { title: "Consulting project", value: "consulting" },
          { title: "Training program", value: "training" },
        ],
        layout: "radio",
      },
      initialValue: "consulting",
    }),
    defineField({
      name: "disclosure",
      title: "How the client is named",
      type: "string",
      options: {
        list: [
          { title: "Named (the client approved their name)", value: "named" },
          { title: "Anonymised (described by industry only)", value: "anonymised" },
        ],
        layout: "radio",
      },
      initialValue: "anonymised",
    }),
    defineField({
      name: "client",
      title: "Client name",
      description: "Exactly as the client approved it.",
      type: "string",
      hidden: ({ document }) => document?.disclosure !== "named",
    }),
    defineField({ name: "sector", title: "Industry", description: "For example: FMCG distribution, retail bank, logistics.", type: "localeString" }),
    defineField({ name: "challenge", title: "Business problem", type: "localeText" }),
    defineField({ name: "before", title: "Reporting before the project", description: "How reporting worked before: tools, effort, delays.", type: "localeText" }),
    defineField({ name: "approach", title: "Implemented solution", type: "localeText" }),
    defineField({ name: "technologies", title: "Technologies used", type: "array", of: [defineArrayMember({ type: "string" })], options: { layout: "tags" } }),
    defineField({ name: "deliverables", title: "Deliverables", type: "localeStringList" }),
    defineField({
      name: "result",
      title: "Verified business outcomes",
      description: "Only outcomes the client has confirmed. Leave empty if there are none yet.",
      type: "localeText",
    }),
    defineField({
      name: "resultConfirmed",
      title: "The client confirmed these outcomes",
      description: "Outcomes are shown only when this is ticked.",
      type: "boolean",
      initialValue: false,
    }),
    defineField({
      name: "images",
      title: "Screenshots",
      description: "Real, approved screenshots with confidential data removed.",
      type: "array",
      of: [
        defineArrayMember({
          type: "image",
          options: { hotspot: true },
          fields: [defineField({ name: "alt", title: "Description for screen readers", type: "localeString" })],
        }),
      ],
    }),
    approved,
    defineField({ name: "order", title: "Sort order", type: "number", initialValue: 10 }),
  ],
  orderings: [{ title: "Sort order", name: "order", by: [{ field: "order", direction: "asc" }] }],
  preview: {
    select: { title: "title.en", client: "client", disclosure: "disclosure", sector: "sector.en", approved: "approved", media: "images.0" },
    prepare: ({ title, client, disclosure, sector, approved: ok, media }) => ({
      title,
      subtitle: `${disclosure === "named" && client ? client : sector || "Anonymised"} · ${ok ? "On the website" : "Not approved, hidden"}`,
      media,
    }),
  },
});

export const testimonial = defineType({
  name: "testimonial",
  title: "Testimonial",
  type: "document",
  fields: [
    defineField({ name: "quote", title: "Quote", description: "Word for word, as the client approved it.", type: "localeText" }),
    defineField({ name: "name", title: "Name", type: "string", validation: (rule) => rule.required() }),
    defineField({ name: "role", title: "Role", type: "localeString" }),
    defineField({ name: "company", title: "Company", type: "string" }),
    approved,
    defineField({ name: "order", title: "Sort order", type: "number", initialValue: 10 }),
  ],
  orderings: [{ title: "Sort order", name: "order", by: [{ field: "order", direction: "asc" }] }],
  preview: {
    select: { name: "name", company: "company", approved: "approved" },
    prepare: ({ name, company, approved: ok }) => ({ title: name, subtitle: `${company ?? ""} · ${ok ? "Approved" : "Not approved"}` }),
  },
});
