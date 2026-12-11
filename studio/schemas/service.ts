import { defineField, defineType } from "sanity";

export const service = defineType({
  name: "service",
  title: "Consulting service",
  type: "document",
  fields: [
    defineField({ name: "title", title: "Service name", type: "localeString" }),
    defineField({ name: "slug", title: "Slug", type: "slug", options: { source: "title.en" }, validation: (rule) => rule.required() }),
    defineField({ name: "summary", title: "Summary", type: "localeText" }),
    defineField({
      name: "icon",
      title: "Icon",
      type: "string",
      options: {
        list: [
          { title: "Chart", value: "chart" },
          { title: "Gear", value: "gear" },
          { title: "Magnifier", value: "search" },
          { title: "People", value: "team" },
          { title: "Finance", value: "finance" },
          { title: "Supply chain", value: "supply" },
        ],
        layout: "radio",
        direction: "horizontal",
      },
      initialValue: "chart",
    }),
    defineField({ name: "problems", title: "Typical situations (in the client's words)", type: "localeStringList" }),
    defineField({ name: "outcomes", title: "Business value", type: "localeStringList" }),
    defineField({ name: "deliverables", title: "Deliverables", type: "localeStringList" }),
    defineField({ name: "order", title: "Sort order", type: "number", initialValue: 10 }),
  ],
  orderings: [{ title: "Sort order", name: "order", by: [{ field: "order", direction: "asc" }] }],
  preview: { select: { title: "title.en", subtitle: "summary.en" } },
});
