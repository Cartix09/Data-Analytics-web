import { z } from "zod";
import { handleForm, lines } from "@/lib/forms";

const Schema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200),
  availability: z.array(z.string().trim().min(1).max(80)).min(1).max(20),
  note: z.string().trim().max(2000).optional(),
  locale: z.enum(["en", "az"]).optional(),
});

export async function POST(req: Request) {
  return handleForm(req, Schema, "availability", (d) => ({
    subject: `[ANLYTICS] Availability from ${d.name}`,
    replyTo: d.email,
    text: lines([
      ["Name", d.name],
      ["Email", d.email],
      ["Slots", d.availability.join(", ")],
      ["Language", d.locale],
    ]) + (d.note ? `\n\nNote:\n${d.note}` : ""),
  }));
}
