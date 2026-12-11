import { z } from "zod";
import { handleForm } from "@/lib/forms";

const Schema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200),
  availability: z.array(z.string().trim().min(1).max(80)).min(1).max(20),
  note: z.string().trim().max(2000).optional(),
  locale: z.enum(["en", "az"]).optional(),
  page: z.string().max(200).optional(),
});

/** Enrolled students tell us which live session times suit them. */
export async function POST(req: Request) {
  return handleForm(req, Schema, (d) => ({
    kind: "availability",
    label: "Student availability",
    subject: `Student availability: ${d.name}`,
    headline: `${d.name} · ${d.availability.length} time slot${d.availability.length === 1 ? "" : "s"}`,
    rows: [
      ["Name", d.name],
      ["Email", d.email],
      ["Time slots", d.availability.join("\n")],
    ],
    blocks: d.note ? [{ title: "Note", body: d.note }] : [],
    contact: { name: d.name, email: d.email },
    locale: d.locale,
    page: d.page,
    log: { message: [d.availability.join(", "), d.note].filter(Boolean).join("\n\n") },
  }));
}
