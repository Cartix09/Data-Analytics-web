import { z } from "zod";
import { handleForm, lines } from "@/lib/forms";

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
}).refine((d) => d.mode === "waitlist" || ((d.role?.length ?? 0) >= 2 && (d.whyNow?.length ?? 0) >= 10), {
  message: "Role and motivation are required for applications.",
});

export async function POST(req: Request) {
  return handleForm(req, Schema, "application", (d) => ({
    subject: `[ANLYTICS] ${d.mode === "waitlist" ? "Waitlist" : "Application"}: ${d.courseSlug} (${d.name})`,
    replyTo: d.email,
    text: lines([
      ["Course", d.courseSlug],
      ["Type", d.mode],
      ["Name", d.name],
      ["Email", d.email],
      ["Role", d.role],
      ["Company", d.company],
      ["Time zone", d.timeZone],
      ["Heard about us", d.referral],
      ["Language", d.locale],
    ]) + (d.whyNow ? `\n\nWhy now:\n${d.whyNow}` : ""),
  }));
}
