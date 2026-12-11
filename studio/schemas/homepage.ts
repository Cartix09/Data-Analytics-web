import { defineField, defineType } from "sanity";

export const homepage = defineType({
  name: "homepage",
  title: "Homepage",
  type: "document",
  description: "Text on the homepage hero. Every other homepage section is assembled from Courses, Services and FAQ.",
  fields: [
    defineField({ name: "eyebrow", title: "Hero label", type: "localeString" }),
    defineField({ name: "h1", title: "Headline", type: "localeString", description: "Keep it under about 70 characters." }),
    defineField({ name: "subhead", title: "Subheadline", type: "localeText" }),
    defineField({ name: "microTrust", title: "Line under the buttons", type: "localeString" }),
  ],
  preview: { prepare: () => ({ title: "Homepage" }) },
});
