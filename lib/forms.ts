import "server-only";
import { NextResponse } from "next/server";
import type { z } from "zod";
import { emailConfigured, sendEmail } from "@/lib/email";
import { clientIp, rateLimit } from "@/lib/rate-limit";

/**
 * Shared handler for the public forms.
 *  - honeypot field "website": bots fill it, humans never see it
 *  - 5 submissions per minute per IP
 *  - email delivery via Resend; without RESEND_API_KEY production answers
 *    503 so the UI can show an honest "email us directly" message instead
 *    of pretending the message was received
 */
export async function handleForm<T extends z.ZodTypeAny>(
  req: Request,
  schema: T,
  kind: string,
  toEmail: (data: z.infer<T>) => { subject: string; text: string; replyTo?: string }
) {
  if (!rateLimit(`${kind}:${clientIp(req)}`, 5, 60_000)) {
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

  const to = process.env.CONTACT_TO_EMAIL;
  if (!emailConfigured() || !to) {
    if (process.env.NODE_ENV !== "production") {
      console.info(`[forms] ${kind} received (email delivery not configured in this environment).`);
      return NextResponse.json({ ok: true, dev: true });
    }
    return NextResponse.json({ ok: false, error: "notConfigured" }, { status: 503 });
  }

  const msg = toEmail(parsed.data);
  const result = await sendEmail({ to, subject: msg.subject, text: msg.text, replyTo: msg.replyTo });
  if (!result.ok) return NextResponse.json({ ok: false, error: "generic" }, { status: 502 });
  return NextResponse.json({ ok: true });
}

export function lines(entries: [string, string | undefined | null][]): string {
  return entries
    .filter(([, v]) => v !== undefined && v !== null && v !== "")
    .map(([k, v]) => `${k}: ${v}`)
    .join("\n");
}
