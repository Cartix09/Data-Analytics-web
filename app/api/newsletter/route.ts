import { z } from "zod";
import { handleForm } from "@/lib/forms";

const Schema = z.object({
  email: z.string().trim().email().max(200),
  source: z.string().trim().max(80).optional(),
  locale: z.enum(["en", "az"]).optional(),
  page: z.string().max(200).optional(),
});

/**
 * Until a mailing list provider is chosen, sign-ups are sent to the team
 * (and the enquiry log), so nobody is added to a list without a record.
 */
export async function POST(req: Request) {
  return handleForm(req, Schema, (d) => ({
    kind: "newsletter",
    label: "Newsletter sign-up",
    subject: `Newsletter sign-up: ${d.email}`,
    headline: d.email,
    rows: [
      ["Email", d.email],
      ["Signed up on", d.source],
    ],
    contact: { email: d.email },
    locale: d.locale,
    page: d.page,
    log: { service: "Newsletter" },
  }));
}
