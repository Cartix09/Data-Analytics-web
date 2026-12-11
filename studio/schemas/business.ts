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
    defineField({ name: "client", title: "Client name", description: "Exactly as the client approved it, or leave empty to keep the client anonymous.", type: "string" }),
    defineField({ name: "sector", title: "Sector", type: "localeString" }),
    defineField({ name: "challenge", title: "Challenge", type: "localeText" }),
    defineField({ name: "approach", title: "Approach", type: "localeText" }),
    defineField({ name: "result", title: "Result", description: "Only results the client has confirmed.", type: "localeText" }),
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
    select: { title: "title.en", client: "client", approved: "approved" },
    prepare: ({ title, client, approved: ok }) => ({ title, subtitle: `${client || "Anonymous"} · ${ok ? "Approved" : "Not approved"}` }),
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
