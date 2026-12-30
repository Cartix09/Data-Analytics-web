import { NextResponse } from "next/server";
import { z } from "zod";
import { handleForm } from "@/lib/forms";
import { getBootcamp } from "@/lib/bootcamp/get";
import { AttributionSchema } from "@/lib/bootcamp/events";

const Schema = z
  .object({
    intent: z.enum(["join", "free", "modules"]),
    modules: z.array(z.number().int().min(1).max(6)).max(6).optional(),
    name: z.string().trim().min(2).max(120),
    email: z.string().trim().email().max(200),
    // Optional; digits with the usual separators, so a WhatsApp reply is possible.
    phone: z
      .string()
      .trim()
      .max(40)
      .refine((v) => !v || (/^\+?[\d\s().-]+$/.test(v) && v.replace(/\D/g, "").length >= 6), "phone")
      .optional(),
    note: z.string().trim().max(2000).optional(),
    locale: z.enum(["en", "az"]).optional(),
    page: z.string().max(200).optional(),
    attribution: AttributionSchema.optional(),
  })
  .refine((d) => d.intent !== "modules" || (d.modules?.length ?? 0) > 0, { message: "modules", path: ["modules"] });

const INTENT_LABEL = { join: "Join the bootcamp", free: "Free Module 0", modules: "Individual modules" } as const;

/**
 * Bootcamp campaign applications (/bootcamp). A submission is a request to
 * be contacted: it never grants access to paid content. Delivered like the
 * site's other forms (team email and/or the enquiry log).
 */
export async function POST(req: Request) {
  const { visible, offer } = await getBootcamp("az");
  if (!visible) return NextResponse.json({ ok: false, error: "notFound" }, { status: 404 });
  if (offer.phase === "closed") return NextResponse.json({ ok: false, error: "closed" }, { status: 410 });

  return handleForm(req, Schema, async (d) => {
    const { copy } = await getBootcamp(d.locale ?? "az");
    const enCopy = (await getBootcamp("en")).copy;
    const moduleNames = (d.modules ?? [])
      .slice()
      .sort((a, b) => a - b)
      .map((n) => `${n} ${enCopy.programme.modules.find((m) => m.n === n)?.title ?? ""}`.trim())
      .join(", ");
    const a = d.attribution ?? {};
    const source = [a.source, a.medium, a.campaign, a.content].filter(Boolean).join(" / ");
    const intent = INTENT_LABEL[d.intent];
    return {
      kind: "bootcamp",
      label: "Bootcamp application",
      subject: `Bootcamp, ${intent}: ${d.name}`,
      headline: `${d.name} · ${intent}`,
      rows: [
        ["Request", intent],
        ["Modules", moduleNames || undefined],
        ["Name", d.name],
        ["Email", d.email],
        ["WhatsApp or phone", d.phone],
        ["Price shown", `${offer.price} ${offer.currency}${offer.early ? " (early registration)" : ""}`],
        ["Campaign source", source || undefined],
      ],
      blocks: d.note ? [{ title: "Note", body: d.note }] : [],
      contact: { name: d.name, email: d.email },
      locale: d.locale,
      page: d.page,
      log: { service: `Data Analytics Bootcamp: ${intent}`, message: d.note },
      confirm: {
        kind: "application",
        topic: copy.meta.courseName,
        rows: [
          [copy.form.name, d.name],
          [copy.form.phone, d.phone],
        ],
        blocks: d.note ? [{ title: copy.form.note, body: d.note }] : [],
      },
    };
  });
}
