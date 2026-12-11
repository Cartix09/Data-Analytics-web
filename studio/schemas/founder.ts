import { defineArrayMember, defineField, defineType } from "sanity";

export const founder = defineType({
  name: "founder",
  title: "Founder profile",
  type: "document",
  fields: [
    defineField({ name: "name", title: "Name", type: "string", validation: (rule) => rule.required() }),
    defineField({ name: "shortRole", title: "Role line", type: "localeString" }),
    defineField({ name: "linkedin", title: "LinkedIn", type: "url" }),
    defineField({ name: "bio", title: "Biography paragraphs", type: "array", of: [defineArrayMember({ type: "localeText" })] }),
    defineField({ name: "credentials", title: "Experience list", type: "localeStringList" }),
    defineField({
      name: "beliefs",
      title: "Principles",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          fields: [
            defineField({ name: "title", title: "Title", type: "localeString" }),
            defineField({ name: "body", title: "Text", type: "localeText" }),
          ],
          preview: { select: { title: "title.en" } },
        }),
      ],
    }),
    defineField({ name: "quote", title: "Quote", type: "localeText" }),
  ],
  preview: { select: { title: "name" } },
});
