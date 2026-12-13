"use server";

import { redirect } from "next/navigation";
import { consumeLinkAndSignIn, requestSignInLink as request, signOutCurrent } from "@/lib/server/auth";
import { getLocale } from "@/lib/i18n";

export type LinkState = { status: "idle" } | { status: "sent" } | { status: "error"; error: "invalidEmail" | "rateLimited" | "notConfigured" };

/**
 * Step 1: request a sign-in link. The answer is identical whether or not
 * the email has an account, so the form cannot be used to discover students.
 */
export async function requestSignInLink(_prev: LinkState, formData: FormData): Promise<LinkState> {
  const res = await request(String(formData.get("email") ?? ""), "learn", null, await getLocale());
  if (res === "sent") return { status: "sent" };
  if (res === "invalid") return { status: "error", error: "invalidEmail" };
  if (res === "rate_limited") return { status: "error", error: "rateLimited" };
  return { status: "error", error: "notConfigured" };
}

/**
 * Step 2: the link opens /learn/verify, which shows a button. Only the POST
 * from that button consumes the token, so email security scanners that
 * pre-open links cannot use it up.
 */
export async function confirmSignIn(formData: FormData): Promise<void> {
  const res = await consumeLinkAndSignIn(String(formData.get("token") ?? ""));
  if (!res.ok) redirect(`/learn?error=${res.reason}`);
  redirect(res.next);
}

export async function signOut(): Promise<void> {
  await signOutCurrent();
  redirect("/learn");
}
