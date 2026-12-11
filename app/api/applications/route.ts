import { z } from "zod";
import { handleForm } from "@/lib/forms";
import { getContent } from "@/lib/content";
import { getDict } from "@/lib/i18n";

const Schema = z.object({
  courseSlug: z.string().trim().min(1).max(80),
  mode: z.enum(["apply", "waitlist"]).default("apply"),
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200),
  role: z.string().trim().max(160).optional(),
  company: z.string().trim().max(160).optional(),
  whyNow: z.string().trim().max(4000).optional(),
  timeZone: z.string().trim().max(80).optional(),
  referral: z.string().trim().max(160).optional(),
  locale: z.enum(["en", "az"]).optional(),
  page: z.string().max(200).optional(),
}).refine((d) => d.mode === "waitlist" || ((d.role?.length ?? 0) >= 2 && (d.whyNow?.length ?? 0) >= 10), {
  message: "Role and motivation are required for applications.",
});

/** Course applications and waiting lists (individual learners). */
export async function POST(req: Request) {
  return handleForm(req, Schema, async (d) => {
    const lang = d.locale ?? "en";
    const [en, local] = await Promise.all([getContent("en"), getContent(lang)]);
    const course = en.courses.find((c) => c.slug === d.courseSlug)?.title ?? d.courseSlug;
    const localCourse = local.courses.find((c) => c.slug === d.courseSlug)?.title ?? course;
    const lf = getDict(lang).forms;
    const waitlist = d.mode === "waitlist";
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
        ["Role", d.role],
        ["Company", d.company],
        ["Time zone", d.timeZone],
        ["Heard about us", d.referral],
      ],
      blocks: d.whyNow ? [{ title: "Why now", body: d.whyNow }] : [],
      contact: { name: d.name, email: d.email },
      locale: d.locale,
      page: d.page,
      log: { company: d.company, position: d.role, service: course, message: d.whyNow },
      confirm: {
        kind: waitlist ? "waitlist" : "application",
        topic: localCourse,
        rows: [
          [lf.name, d.name],
          [lf.role, d.role],
          [lf.company, d.company],
          [lf.timeZone, d.timeZone],
        ],
        blocks: d.whyNow ? [{ title: lf.whyNow, body: d.whyNow }] : [],
      },
    };
  });
}
