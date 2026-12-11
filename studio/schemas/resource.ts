import { defineField, defineType } from "sanity";

export const resourcePost = defineType({
  name: "resourcePost",
  title: "Journal article",
  type: "document",
  fields: [
    defineField({ name: "title", title: "Title", type: "localeString" }),
    defineField({
      name: "category",
      title: "Topic",
      type: "string",
      options: {
        list: [
          { title: "Power BI", value: "power-bi" },
          { title: "SQL", value: "sql" },
          { title: "Python", value: "python" },
          { title: "Dashboard design", value: "design" },
          { title: "Automation", value: "automation" },
          { title: "Career", value: "career" },
        ],
      },
      validation: (rule) => rule.required(),
    }),
    defineField({ name: "description", title: "Short description", type: "localeText" }),
    defineField({
      name: "status",
      title: "Status",
      type: "string",
      options: { list: [{ title: "In progress", value: "coming-soon" }, { title: "Published", value: "published" }], layout: "radio" },
      initialValue: "coming-soon",
    }),
    defineField({ name: "href", title: "Link to the article", type: "url", hidden: ({ document }) => document?.status !== "published" }),
    defineField({ name: "order", title: "Sort order", type: "number", initialValue: 10 }),
  ],
  preview: { select: { title: "title.en", subtitle: "status" } },
});
