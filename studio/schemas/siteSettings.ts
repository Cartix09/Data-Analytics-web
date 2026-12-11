import { defineField, defineType } from "sanity";

export const siteSettings = defineType({
  name: "siteSettings",
  title: "Site settings",
  type: "document",
  fields: [
    defineField({
      name: "email",
      title: "Public contact email",
      type: "string",
      description: "Shown on the contact page, footer and error messages.",
      validation: (rule) => rule.email(),
    }),
    defineField({
      name: "bookingUrl",
      title: "Booking link",
      type: "url",
      description: "Cal.com or Calendly event link used by every 'Book a consultation' button. Leave empty to send visitors to the contact form.",
    }),
    defineField({
      name: "social",
      title: "Social links",
      type: "object",
      fields: [
        { name: "linkedin", title: "LinkedIn", type: "url" },
        { name: "youtube", title: "YouTube", type: "url" },
        { name: "instagram", title: "Instagram", type: "url" },
      ],
    }),
  ],
  preview: { prepare: () => ({ title: "Site settings" }) },
});
