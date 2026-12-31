import { NextResponse } from "next/server";
import { z } from "zod";
import { handleForm } from "@/lib/forms";
import { getBootcamp } from "@/lib/bootcamp/get";
import { AttributionSchema } from "@/lib/bootcamp/events";
import { BOOTCAMP_SETTINGS } from "@/content/bootcamp/settings";

const Schema = z
  .object({
    intent: z.enum(["join", "free", "modules"]),
    modules: z.array(z.number().int().min(0).max(60)).max(60).optional(),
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

const INTENT_LABEL = { join: "Join the bootcamp", free: "Free module", modules: "Individual modules" } as const;

/**
 * Bootcamp campaign applications (/bootcamp). A submission is a request to
 * be contacted: it never grants access to paid content. It is stored as a
 * course application for the bootcamp course (Bootcamp, Applications in the
 * admin panel), never among the B2B enquiries, with what was asked for and
 * the campaign source; the team is emailed when email is set up.
 */
export async function POST(req: Request) {
  const { visible, offer } = await getBootcamp("az");
  if (!visible) return NextResponse.json({ ok: false, error: "notFound" }, { status: 404 });
  if (offer.phase === "closed") return NextResponse.json({ ok: false, error: "closed" }, { status: 410 });

  return handleForm(req, Schema, async (d) => {
    const lang = d.locale ?? "az";
    const [{ copy, courseId, settings }, { copy: enCopy }] = await Promise.all([getBootcamp(lang), getBootcamp("en")]);
    // Only modules the page offers, and never a free one as a paid choice.
    const offered = new Map(enCopy.programme.modules.filter((m) => !m.free).map((m) => [m.n, m]));
    const picked = d.intent === "modules" ? [...new Set(d.modules ?? [])].sort((a, b) => a - b).filter((n) => offered.has(n)) : [];
    const free = enCopy.programme.modules.find((m) => m.free);
    const modules = (d.intent === "free" && free ? [free] : picked.map((n) => offered.get(n)!)).map((m) => ({ ...(m.id ? { id: m.id } : {}), n: m.n, title: m.title }));
    const moduleNames = modules.map((m) => `${m.n} ${m.title}`.trim()).join(", ");
    const a = d.attribution ?? {};
    const source = [a.source, a.medium, a.campaign, a.content].filter(Boolean).join(" / ");
    const intent = INTENT_LABEL[d.intent];
    const price = `${offer.price} ${offer.currency}${offer.early ? " (early registration)" : ""}`;
    return {
      kind: "application",
      label: "Bootcamp application",
      subject: `Bootcamp, ${intent}: ${d.name}`,
      headline: `${d.name} · ${intent}`,
      rows: [
        ["Request", intent],
        ["Modules", moduleNames || undefined],
        ["Name", d.name],
        ["Email", d.email],
        ["WhatsApp or phone", d.phone],
        ["Price shown", price],
        ["Campaign source", source || undefined],
      ],
      blocks: d.note ? [{ title: "Note", body: d.note }] : [],
      contact: { name: d.name, email: d.email },
      locale: d.locale,
      page: d.page,
      log: { service: `${enCopy.meta.courseName}: ${intent}`, message: d.note },
      application: {
        courseId,
        courseSlug: settings.courseSlug || BOOTCAMP_SETTINGS.courseSlug,
        phone: d.phone || undefined,
        campaign: {
          campaign: "bootcamp",
          intent: d.intent,
          modules,
          price,
          ...(source ? { source: { source: a.source, medium: a.medium, campaign: a.campaign, content: a.content } } : {}),
        },
      },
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
