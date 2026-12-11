import { defineArrayMember, defineField, defineType } from "sanity";

export const faqGroup = defineType({
  name: "faqGroup",
  title: "FAQ group",
  type: "document",
  fields: [
    defineField({
      name: "slot",
      title: "Where it appears",
      type: "string",
      options: {
        list: [
          { title: "Homepage", value: "home" },
          { title: "Consulting page", value: "consulting" },
          { title: "Corporate training page", value: "training" },
        ],
        layout: "radio",
      },
      validation: (rule) => rule.required(),
    }),
    defineField({ name: "items", title: "Questions", type: "array", of: [defineArrayMember({ type: "qaItem" })] }),
  ],
  preview: {
    select: { slot: "slot", items: "items" },
    prepare: ({ slot, items }) => ({
      title: slot === "consulting" ? "Consulting FAQ" : slot === "training" ? "Corporate training FAQ" : "Homepage FAQ",
      subtitle: `${(items as unknown[] | undefined)?.length ?? 0} questions`,
    }),
  },
});
