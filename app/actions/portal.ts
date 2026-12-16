"use server";

import { redirect } from "next/navigation";
import { consumeLinkAndSignIn, currentUser, requestSignInLink as request, signOutCurrent } from "@/lib/server/auth";
import { run } from "@/lib/server/db";
import { audit } from "@/lib/server/audit";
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

export type GoogleAccountState = { status: "idle" | "saved" | "cleared" } | { status: "error"; error: "invalidEmail" | "signedOut" };

/**
 * A student proposes the Google account their course videos should be
 * shared with. Staff confirm it in the admin panel before anything is
 * shared: a student can never redirect access to paid videos by themselves.
 */
export async function requestGoogleAccount(_prev: GoogleAccountState, formData: FormData): Promise<GoogleAccountState> {
  const user = await currentUser();
  if (!user || user.role !== "student") return { status: "error", error: "signedOut" };
  const email = String(formData.get("google_email") ?? "").trim().toLowerCase();
  if (!email) {
    await run(`UPDATE users SET google_email_requested = NULL, updated_at = ? WHERE id = ?`, Date.now(), user.id);
    return { status: "cleared" };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 200) return { status: "error", error: "invalidEmail" };
  await run(`UPDATE users SET google_email_requested = ?, updated_at = ? WHERE id = ?`, email, Date.now(), user.id);
  await audit(user, { action: "student.google_email_requested", entityType: "student", entityId: user.id, summary: `Asked for course videos to be shared with ${email}` });
  return { status: "saved" };
}
