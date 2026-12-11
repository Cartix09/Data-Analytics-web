import "server-only";
import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import type { z } from "zod";
import { inboxConfigured, sendEmail, senderVerified } from "@/lib/email";
import { confirmationEmail, internalEmail, type Block, type Row } from "@/lib/email-templates";
import { logEnquiry, webhookConfigured } from "@/lib/enquiry-log";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { getDict } from "@/lib/i18n";
import { site } from "@/content/site";

/** Kinds that get a confirmation email (only with a verified sending domain). */
export type ConfirmKind = "enquiry" | "training" | "contact" | "application" | "waitlist";

/** What a form submission means, described once and delivered to every channel. */
export interface Submission {
  /** Machine name: email tag and the "Type" column of the enquiry log. */
  kind: string;
  /** Human label, e.g. "New project enquiry". */
  label: string;
  /** Subject line after the [ANLYTICS] prefix, e.g. "New project enquiry: Acme (Reporting Automation)". */
  subject: string;
  headline: string;
  /** Summary table for the team (English). */
  rows: Row[];
  blocks?: Block[];
  /** The person who wrote in: reply-to address and confirmation recipient. */
  contact?: { name?: string; email: string };
  locale?: "en" | "az";
  page?: string;
  /** Columns for the enquiry log. */
  log?: { company?: string; position?: string; service?: string; size?: string; timeline?: string; tools?: string; message?: string };
  /** Confirmation in the visitor's language: summary rows and blocks in that language. */
  confirm?: { kind: ConfirmKind; topic: string; rows: Row[]; blocks?: Block[] };
}

/** At least one channel can actually deliver a submission. */
export function deliveryConfigured(): boolean {
  return inboxConfigured() || webhookConfigured();
}

/** Short, readable reference, e.g. ANL-261211-7KQ2. */
export function makeRef(d = new Date()): string {
  const ymd = d.toISOString().slice(2, 10).replace(/-/g, "");
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const tail = Array.from(randomBytes(4), (b) => alphabet[b % alphabet.length]).join("");
  return `ANL-${ymd}-${tail}`;
}

/**
 * Shared handler for the public forms:
 *  - 5 submissions per minute per IP (global with the shared store)
 *  - honeypot field "website": bots fill it, humans never see it
 *  - zod validation; the response lists invalid fields
 *  - delivery to the team inbox (Resend) and/or the enquiry log (webhook);
 *    success only when at least one of them confirmed it
 *  - an optional confirmation to the sender, never affecting the result
 *
 * With no channel configured, production answers 503 "notConfigured" (and
 * the pages show direct contact options instead of the form). Development
 * writes the rendered email to a local outbox folder instead of sending.
 */
export async function handleForm<T extends z.ZodTypeAny>(req: Request, schema: T, describe: (data: z.infer<T>) => Submission | Promise<Submission>) {
  const kindKey = new URL(req.url).pathname.split("/").filter(Boolean).pop() ?? "form";
  if (!(await rateLimit(`${kindKey}:${clientIp(req)}`, 5, 60_000))) {
    return NextResponse.json({ ok: false, error: "rateLimited" }, { status: 429 });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid" }, { status: 400 });
  }
  if (body && typeof body === "object" && "website" in body && (body as { website?: unknown }).website) {
    return NextResponse.json({ ok: true });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "invalid", issues: parsed.error.flatten().fieldErrors }, { status: 400 });
  }

  const s = await describe(parsed.data);
  const ref = makeRef();
  const receivedAt = new Date();
  const internal = internalEmail({
    label: s.label,
    headline: s.headline,
    rows: s.rows,
    blocks: s.blocks ?? [],
    ref,
    receivedAt,
    replyTo: s.contact,
    replySubject: `Re: ${s.subject}`,
    meta: [
      ["Language", s.locale === "az" ? "Azerbaijani" : s.locale === "en" ? "English" : undefined],
      ["Sent from", s.page],
    ],
  });
  const subject = `[ANLYTICS] ${s.subject} · ${ref}`;

  if (!deliveryConfigured()) {
    if (process.env.NODE_ENV !== "production") {
      await writeDevOutbox(ref, subject, internal.html);
      return NextResponse.json({ ok: true, ref, dev: true });
    }
    return NextResponse.json({ ok: false, error: "notConfigured" }, { status: 503 });
  }

  const to = process.env.CONTACT_TO_EMAIL?.trim();
  const [mailed, logged] = await Promise.all([
    inboxConfigured() && to
      ? sendEmail({ to, subject, text: internal.text, html: internal.html, replyTo: s.contact?.email, idempotencyKey: `${ref}:team`, tag: s.kind }).then((r) => r.ok)
      : Promise.resolve(false),
    logEnquiry({
      ref,
      kind: s.kind,
      label: s.label,
      receivedAt: receivedAt.toISOString(),
      status: "New",
      name: s.contact?.name,
      email: s.contact?.email,
      ...s.log,
      details: s.rows
        .filter(([, v]) => v)
        .map(([k, v]) => `${k}: ${v}`)
        .join("\n"),
      locale: s.locale,
      page: s.page,
    }),
  ]);
  if (!mailed && !logged) return NextResponse.json({ ok: false, error: "generic" }, { status: 502 });

  if (s.confirm && s.contact?.email && senderVerified()) {
    await sendConfirmation(s, ref).catch(() => {});
  }
  return NextResponse.json({ ok: true, ref });
}

async function sendConfirmation(s: Submission, ref: string) {
  const lang = s.locale === "az" ? "az" : "en";
  const t = getDict(lang).emails;
  const c = s.confirm!;
  const fill = (x: string) => x.replace("{name}", s.contact?.name?.split(" ")[0] || "").replace("{topic}", c.topic);
  const mail = confirmationEmail({
    lang,
    greeting: fill(s.contact?.name ? t.greeting : t.greetingNoName),
    intro: fill(t.intro[c.kind]),
    next: t.next[c.kind],
    refLabel: t.refLabel,
    ref,
    summaryTitle: t.summaryTitle,
    rows: c.rows,
    blocks: c.blocks ?? [],
    footer: t.footer,
    siteUrl: site.url,
  });
  await sendEmail({
    to: s.contact!.email,
    subject: `${t.subject[c.kind]} · ${ref}`,
    text: mail.text,
    html: mail.html,
    replyTo: process.env.CONTACT_TO_EMAIL?.trim(),
    idempotencyKey: `${ref}:confirm`,
    tag: `${s.kind}_confirmation`,
  });
}

/** Development only: keep the rendered message so it can be opened in a browser. */
async function writeDevOutbox(ref: string, subject: string, html: string) {
  try {
    const [{ mkdir, writeFile }, { tmpdir }, { join }] = await Promise.all([import("node:fs/promises"), import("node:os"), import("node:path")]);
    const dir = join(tmpdir(), "anlytics-outbox");
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, `${ref}.html`), html);
    console.info(`[forms] Email delivery is not configured here. "${subject}" was saved to ${join(dir, `${ref}.html`)}`);
  } catch {
    console.info(`[forms] Email delivery is not configured here; "${subject}" was not sent.`);
  }
}
