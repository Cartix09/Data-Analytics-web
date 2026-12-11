import { defineArrayMember, defineField, defineType } from "sanity";

export const studentHub = defineType({
  name: "studentHub",
  title: "Student hub",
  type: "document",
  description: "Links on the public Student hub page. Do not put private recordings here: use Learning portal for those.",
  fields: [
    defineField({ name: "googleClassroomUrl", title: "Google Classroom link", type: "url" }),
    defineField({
      name: "teamsSessions",
      title: "Live sessions (Microsoft Teams)",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          fields: [
            defineField({ name: "day", title: "Day and time", type: "localeString" }),
            defineField({ name: "label", title: "Label", type: "localeString" }),
            defineField({ name: "url", title: "Teams link", type: "url" }),
          ],
          preview: { select: { title: "day.en", subtitle: "label.en" } },
        }),
      ],
    }),
    defineField({ name: "availabilitySlots", title: "Availability options", type: "localeStringList" }),
    defineField({
      name: "materials",
      title: "Materials",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          fields: [
            defineField({ name: "title", title: "Title", type: "localeString" }),
            defineField({ name: "description", title: "Description", type: "localeText" }),
            defineField({ name: "url", title: "Link", type: "url" }),
            defineField({ name: "tag", title: "Tag", type: "localeString" }),
          ],
          preview: { select: { title: "title.en", subtitle: "url" } },
        }),
      ],
    }),
  ],
  preview: { prepare: () => ({ title: "Student hub" }) },
});
