import { z } from "zod";
import { handleForm, lines } from "@/lib/forms";

const Schema = z.object({
  intent: z.enum(["course", "consulting", "corporate", "other"]),
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200),
  company: z.string().trim().max(160).optional(),
  message: z.string().trim().min(10).max(5000),
  locale: z.enum(["en", "az"]).optional(),
});

export async function POST(req: Request) {
  return handleForm(req, Schema, "contact", (d) => ({
    subject: `[ANLYTICS] ${d.intent} enquiry from ${d.name}`,
    replyTo: d.email,
    text: lines([
      ["Type", d.intent],
      ["Name", d.name],
      ["Email", d.email],
      ["Company", d.company],
      ["Language", d.locale],
    ]) + `\n\n${d.message}`,
  }));
}
