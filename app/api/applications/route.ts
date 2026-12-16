import { z } from "zod";
import { handleForm } from "@/lib/forms";
import { getContent } from "@/lib/content";
import { getDict } from "@/lib/i18n";
import { first, hasDb } from "@/lib/server/db";
import { EXPERIENCE, FORMATS } from "@/lib/applications";

const Schema = z.object({
  courseSlug: z.string().trim().min(1).max(80),
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200),
  // Optional; digits with the usual separators, so a WhatsApp reply is possible.
  phone: z
    .string()
    .trim()
    .max(40)
    .refine((v) => !v || (/^\+?[\d\s().-]+$/.test(v) && v.replace(/\D/g, "").length >= 6), "phone")
    .optional(),
  experience: z.enum(EXPERIENCE),
  format: z.enum(FORMATS),
  message: z.string().trim().max(4000).optional(),
  locale: z.enum(["en", "az"]).optional(),
  page: z.string().max(200).optional(),
});

/**
 * Course applications (and waiting-list sign-ups for courses not yet open).
 * Stored in the database with the course, so they appear under Applications
 * in the admin panel; the team is emailed when email is set up.
 */
export async function POST(req: Request) {
  return handleForm(req, Schema, async (d) => {
    const lang = d.locale ?? "en";
    const [en, local] = await Promise.all([getContent("en"), getContent(lang)]);
    const enCourse = en.courses.find((c) => c.slug === d.courseSlug);
    const localCourse = local.courses.find((c) => c.slug === d.courseSlug);
    const course = enCourse?.title ?? d.courseSlug;
    const courseLocal = localCourse?.title ?? course;
    // A course that is not taking applications yet gets a waiting-list entry.
    const waitlist = enCourse ? !enCourse.available : false;
    const courseId = hasDb() ? ((await first<{ id: string }>(`SELECT id FROM courses WHERE slug = ?`, d.courseSlug))?.id ?? null) : null;

    const enApp = getDict("en").forms.application;
    const lf = getDict(lang).forms;
    const label = waitlist ? "Course waitlist" : "Course application";
    return {
      kind: waitlist ? "waitlist" : "application",
      label,
      subject: `${label}: ${course} (${d.name})`,
      headline: `${d.name} · ${course}`,
      rows: [
        ["Course", course],
        ["Name", d.name],
        ["Email", d.email],
        ["WhatsApp or phone", d.phone],
        ["Experience", enApp.experiences[d.experience]],
        ["Preferred format", enApp.formats[d.format]],
      ],
      blocks: d.message ? [{ title: "Questions or information", body: d.message }] : [],
      contact: { name: d.name, email: d.email },
      locale: d.locale,
      page: d.page,
      // The optional Google Sheet copy: the application's own answers go in its Details column.
      log: {
        service: course,
        message: d.message,
        details: [d.phone ? `WhatsApp or phone: ${d.phone}` : "", `Experience: ${enApp.experiences[d.experience]}`, `Preferred format: ${enApp.formats[d.format]}`].filter(Boolean).join("; "),
      },
      application: { courseId, courseSlug: d.courseSlug, phone: d.phone || undefined, experience: d.experience, format: d.format },
      confirm: {
        kind: waitlist ? "waitlist" : "application",
        topic: courseLocal,
        rows: [
          [lf.name, d.name],
          [lf.application.phone, d.phone],
          [lf.application.experience, lf.application.experiences[d.experience]],
          [lf.application.format, lf.application.formats[d.format]],
        ],
        blocks: d.message ? [{ title: lf.application.message, body: d.message }] : [],
      },
    };
  });
}
