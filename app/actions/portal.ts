"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { consumeNonce, signToken, verifyToken } from "@/lib/auth/tokens";
import { endSession, startSession } from "@/lib/auth/session";
import { portalMode } from "@/lib/portal/config";
import { isEnrolled } from "@/lib/portal/data";
import { sendEmail } from "@/lib/email";
import { signInEmail } from "@/lib/email-templates";
import { rateLimit } from "@/lib/rate-limit";
import { site } from "@/content/site";
import { getDict, getLocale } from "@/lib/i18n";

const LINK_TTL_MS = 15 * 60 * 1000;

export type LinkState = { status: "idle" } | { status: "sent" } | { status: "error"; error: "invalidEmail" | "rateLimited" | "notConfigured" };

/**
 * Step 1: request a sign-in link. The answer is identical whether or not
 * the email is enrolled, so the form cannot be used to discover students.
 */
export async function requestSignInLink(_prev: LinkState, formData: FormData): Promise<LinkState> {
  const mode = portalMode();
  if (mode === "off") return { status: "error", error: "notConfigured" };

  const parsed = z.string().trim().toLowerCase().email().max(200).safeParse(formData.get("email"));
  if (!parsed.success) return { status: "error", error: "invalidEmail" };
  const email = parsed.data;

  const h = await headers();
  const ip = (h.get("x-forwarded-for")?.split(",")[0] || "unknown").trim();
  // Demo mode (development only) allows more attempts so end-to-end tests can rerun.
  const k = mode === "demo" ? 10 : 1;
  if (!(await rateLimit(`link-ip:${ip}`, 8 * k, 10 * 60_000)) || !(await rateLimit(`link-email:${email}`, 3 * k, 10 * 60_000))) {
    return { status: "error", error: "rateLimited" };
  }

  if (await isEnrolled(email)) {
    const { token } = signToken("magic", email, LINK_TTL_MS);
    const origin = mode === "demo" ? `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}` : site.url;
    const url = `${origin}/learn/verify?token=${encodeURIComponent(token)}`;

    if (mode === "demo") {
      console.info(`\n[learn:demo] Sign-in link for ${email}:\n${url}\n`);
      const [{ writeFile }, { tmpdir }, { join }] = await Promise.all([import("node:fs/promises"), import("node:os"), import("node:path")]);
      await writeFile(join(tmpdir(), "anlytics-dev-magic-link.json"), JSON.stringify({ email, url, at: Date.now() })).catch(() => {});
    } else {
      const locale = await getLocale();
      const t = getDict(locale).learn.email;
      const mail = signInEmail({ lang: locale, subject: t.subject, greeting: t.greeting, body: t.body, button: t.button, footer: t.footer, url });
      // The answer stays "sent" either way (it must not reveal who is enrolled); failures are logged.
      await sendEmail({ to: email, subject: t.subject, text: mail.text, html: mail.html, tag: "portal_sign_in" });
    }
  }
  return { status: "sent" };
}

/**
 * Step 2: the link opens /learn/verify, which shows a button. Only the
 * POST from that button consumes the token, so email security scanners that
 * pre-open links cannot burn it.
 */
export async function confirmSignIn(formData: FormData): Promise<void> {
  const token = String(formData.get("token") ?? "");
  const res = verifyToken("magic", token);
  if (!res.ok) redirect(`/learn?error=${res.reason}`);
  if (!(await consumeNonce(res.payload.n, res.payload.x))) redirect("/learn?error=used");
  if (!(await isEnrolled(res.payload.e))) redirect("/learn?error=invalid");
  await startSession(res.payload.e);
  redirect("/learn");
}

export async function signOut(): Promise<void> {
  await endSession();
  redirect("/learn");
}
