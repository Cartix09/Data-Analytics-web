import { defineArrayMember, defineField, defineType } from "sanity";

/**
 * PRIVATE learning-portal documents.
 *
 * These two types are only ever stored under fixed document ids that
 * contain a dot (`portal.catalog`, `portal.enrollments`). Sanity treats any
 * id with a dot as a private path: it is never returned to unauthenticated
 * API requests, even though the dataset itself is public. The website reads
 * them on the server with SANITY_API_READ_TOKEN. They are hidden from the
 * "create new document" menu (see sanity.config.ts) so an editor cannot
 * accidentally create a public copy with a random id.
 */

const lessonTypes = [
  { title: "Video", value: "video" },
  { title: "Reading", value: "reading" },
  { title: "Worksheet", value: "worksheet" },
  { title: "Quiz", value: "quiz" },
  { title: "Project", value: "project" },
];

const slugRule = (rule: { required: () => { regex: (re: RegExp, opts: { name: string }) => unknown } }) =>
  rule.required().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, { name: "lowercase-with-dashes" });

export const portalCatalog = defineType({
  name: "portalCatalog",
  title: "Learning portal: course content",
  type: "document",
  fields: [
    defineField({
      name: "courses",
      title: "Courses",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "portalCourse",
          fields: [
            defineField({ name: "slug", title: "Course id", type: "string", description: "Lowercase with dashes, e.g. power-bi-pl-300. Used in enrollments.", validation: slugRule as never }),
            defineField({ name: "title", title: "Title", type: "localeString" }),
            defineField({ name: "summary", title: "Summary", type: "localeText" }),
            defineField({
              name: "modules",
              title: "Modules",
              type: "array",
              of: [
                defineArrayMember({
                  type: "object",
                  name: "portalModule",
                  fields: [
                    defineField({ name: "slug", title: "Module id", type: "string", description: "e.g. week-1-foundations. Enrollments list these ids.", validation: slugRule as never }),
                    defineField({ name: "title", title: "Title", type: "localeString" }),
                    defineField({ name: "summary", title: "Summary", type: "localeText" }),
                    defineField({
                      name: "lessons",
                      title: "Lessons",
                      type: "array",
                      of: [
                        defineArrayMember({
                          type: "object",
                          name: "portalLesson",
                          fields: [
                            defineField({ name: "slug", title: "Lesson id", type: "string", validation: slugRule as never }),
                            defineField({ name: "title", title: "Title", type: "localeString" }),
                            defineField({ name: "type", title: "Type", type: "string", options: { list: lessonTypes }, initialValue: "video" }),
                            defineField({
                              name: "videoUrl",
                              title: "Video link",
                              type: "url",
                              description:
                                "Vimeo (private, domain-restricted), Bunny Stream, Mux, unlisted YouTube or a Google Drive preview link. Only enrolled students' pages ever contain it.",
                            }),
                            defineField({ name: "description", title: "Description", type: "localeText" }),
                            defineField({ name: "minutes", title: "Estimated minutes", type: "number" }),
                            defineField({
                              name: "materials",
                              title: "Materials",
                              type: "array",
                              of: [
                                defineArrayMember({
                                  type: "object",
                                  fields: [
                                    defineField({ name: "title", title: "Title", type: "localeString" }),
                                    defineField({ name: "url", title: "Link", type: "url" }),
                                  ],
                                  preview: { select: { title: "title.en", subtitle: "url" } },
                                }),
                              ],
                            }),
                          ],
                          preview: { select: { title: "title.en", subtitle: "type" } },
                        }),
                      ],
                    }),
                  ],
                  preview: { select: { title: "title.en", subtitle: "slug" } },
                }),
              ],
            }),
          ],
          preview: { select: { title: "title.en", subtitle: "slug" } },
        }),
      ],
    }),
  ],
  preview: { prepare: () => ({ title: "Learning portal: course content" }) },
});

export const portalEnrollments = defineType({
  name: "portalEnrollments",
  title: "Learning portal: enrollments",
  type: "document",
  fields: [
    defineField({
      name: "students",
      title: "Enrolled students",
      description:
        "Add a student after their payment is confirmed. Setting the status to Revoked, or removing the row, ends access on their next page load.",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "enrollment",
          fields: [
            defineField({ name: "email", title: "Email", type: "string", validation: (rule) => rule.required().email() }),
            defineField({ name: "name", title: "Name", type: "string" }),
            defineField({ name: "courseSlug", title: "Course id", type: "string", description: "Must match a course id in Learning portal: course content.", validation: (rule) => rule.required() }),
            defineField({
              name: "modules",
              title: "Unlocked module ids",
              type: "array",
              of: [{ type: "string" }],
              description: "Leave empty to unlock every module of the course.",
            }),
            defineField({
              name: "status",
              title: "Status",
              type: "string",
              options: { list: [{ title: "Active", value: "active" }, { title: "Paused", value: "paused" }, { title: "Revoked", value: "revoked" }], layout: "radio", direction: "horizontal" },
              initialValue: "active",
            }),
            defineField({ name: "accessStart", title: "Access starts", type: "date" }),
            defineField({ name: "accessEnd", title: "Access ends", type: "date" }),
            defineField({ name: "notes", title: "Internal notes", type: "text", rows: 2 }),
          ],
          preview: {
            select: { title: "email", course: "courseSlug", status: "status" },
            prepare: ({ title, course, status }) => ({ title, subtitle: `${course ?? ""} · ${status ?? "active"}` }),
          },
        }),
      ],
    }),
  ],
  preview: { prepare: () => ({ title: "Learning portal: enrollments" }) },
});
