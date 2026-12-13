"use server";

import { redirect } from "next/navigation";
import { consumeLinkAndSignIn, requestSignInLink, signOutCurrent } from "@/lib/server/auth";

export type AdminLinkState = { status: "idle" } | { status: "sent" } | { status: "error"; error: string };

export async function requestAdminLink(_prev: AdminLinkState, fd: FormData): Promise<AdminLinkState> {
  const res = await requestSignInLink(String(fd.get("email") ?? ""), "admin", String(fd.get("next") ?? "") || null, "en");
  if (res === "sent") return { status: "sent" };
  if (res === "invalid") return { status: "error", error: "Enter a valid email address." };
  if (res === "rate_limited") return { status: "error", error: "Too many attempts. Wait a few minutes and try again." };
  return { status: "error", error: "Sign-in is not available yet: email delivery or the database is not configured." };
}

export async function confirmAdminSignIn(fd: FormData): Promise<void> {
  const res = await consumeLinkAndSignIn(String(fd.get("token") ?? ""));
  if (!res.ok) redirect(`/admin/login?error=${res.reason}`);
  redirect(res.next);
}

export async function adminSignOut(): Promise<void> {
  await signOutCurrent();
  redirect("/admin/login?signed_out=1");
}
