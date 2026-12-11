import { z } from "zod";
import { handleForm, lines } from "@/lib/forms";

const Schema = z.object({
  email: z.string().trim().email().max(200),
  source: z.string().trim().max(80).optional(),
  locale: z.enum(["en", "az"]).optional(),
});

/** Until a mailing list provider is chosen, sign-ups are emailed to the team. */
export async function POST(req: Request) {
  return handleForm(req, Schema, "newsletter", (d) => ({
    subject: "[ANLYTICS] Newsletter sign-up",
    text: lines([
      ["Email", d.email],
      ["Source", d.source],
      ["Language", d.locale],
    ]),
  }));
}
