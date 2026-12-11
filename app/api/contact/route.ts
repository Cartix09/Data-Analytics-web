import { z } from "zod";
import { handleForm } from "@/lib/forms";
import { getDict } from "@/lib/i18n";

const Schema = z.object({
  intent: z.enum(["course", "consulting", "corporate", "other"]),
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200),
  company: z.string().trim().max(160).optional(),
  message: z.string().trim().min(10).max(5000),
  locale: z.enum(["en", "az"]).optional(),
  page: z.string().max(200).optional(),
});

/** General questions (courses and anything that is not a project enquiry). */
export async function POST(req: Request) {
  return handleForm(req, Schema, (d) => {
    const f = getDict("en").forms;
    const lf = getDict(d.locale ?? "en").forms;
    const type = f.intents[d.intent];
    return {
      kind: `contact_${d.intent}`,
      label: `New message: ${type}`,
      subject: `New message (${type}) from ${d.name}${d.company ? `, ${d.company}` : ""}`,
      headline: `${d.name}${d.company ? ` · ${d.company}` : ""}`,
      rows: [
        ["Type", type],
        ["Name", d.name],
        ["Email", d.email],
        ["Company", d.company],
      ],
      blocks: [{ title: "Message", body: d.message }],
      contact: { name: d.name, email: d.email },
      locale: d.locale,
      page: d.page,
      log: { company: d.company, service: type, message: d.message },
      confirm: {
        kind: "contact",
        topic: lf.intents[d.intent],
        rows: [
          [lf.whatAbout, lf.intents[d.intent]],
          [lf.name, d.name],
          [lf.company, d.company],
        ],
        blocks: [{ title: lf.message, body: d.message }],
      },
    };
  });
}
