import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthFrame } from "@/components/admin/AuthFrame";
import { inspectToken } from "@/lib/server/auth";
import { confirmAdminSignIn } from "@/app/admin/actions/auth";
import { btn } from "@/components/admin/ui";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Confirm sign-in" };
export const dynamic = "force-dynamic";

/** Opening the link only shows this button; the POST consumes the link, so email scanners cannot use it up. */
export default async function AdminVerify({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const res = await inspectToken(token);
  if (res.state !== "valid") redirect(`/admin/login?error=${res.state}`);
  return (
    <AuthFrame title="Confirm sign-in" intro="For your security, confirm the sign-in from this device.">
      <form action={confirmAdminSignIn} className="rounded-xl border border-line bg-white p-6">
        <input type="hidden" name="token" value={token} />
        <p className="text-[13.5px] text-fg-muted">Signing in as</p>
        <p className="mt-0.5 break-all text-[16px] font-medium">{res.email}</p>
        <button type="submit" className={cn(btn("primary"), "mt-6 h-11 w-full")}>
          Continue to the admin panel
        </button>
      </form>
    </AuthFrame>
  );
}
