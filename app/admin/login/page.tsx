import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthFrame } from "@/components/admin/AuthFrame";
import { LoginForm } from "@/components/admin/LoginForm";
import { authConfigured, currentUser, signInAvailable } from "@/lib/server/auth";
import { isStaff } from "@/lib/auth/roles";

export const metadata: Metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  expired: "That sign-in link has expired. Request a new one.",
  used: "That sign-in link has already been used. Request a new one.",
  invalid: "That sign-in link is not valid. Request a new one.",
  suspended: "This account is suspended. Ask an owner to restore it.",
  forbidden: "This account does not have access to the admin panel.",
};

export default async function AdminLogin({ searchParams }: { searchParams: Promise<{ error?: string; next?: string; signed_out?: string }> }) {
  const { error, next, signed_out } = await searchParams;
  const user = await currentUser();
  if (user && isStaff(user.role) && !error) redirect("/admin");
  const available = signInAvailable();
  return (
    <AuthFrame
      title="Sign in to ANLYTICS admin"
      intro={available ? "Enter your work email. We send a one-time sign-in link: there is no password to remember or leak." : undefined}
    >
      {signed_out ? <p role="status" className="mb-5 rounded-md border border-line bg-white px-3.5 py-3 text-[14px] text-fg-muted">You are signed out.</p> : null}
      {error && ERRORS[error] ? (
        <p role="alert" className="mb-5 rounded-md border border-warning/30 bg-warning/10 px-3.5 py-3 text-[14px] text-[#7a5410]">
          {ERRORS[error]}
        </p>
      ) : null}
      {available ? (
        <>
          <LoginForm next={next} />
          {/* Only when no email service is set up: the link is then printed instead of sent. */ process.env.NODE_ENV === "development" && !authConfigured() ? <p className="mt-5 rounded-md bg-paper-2 px-3.5 py-3 text-[13px] text-fg-muted">Development: the link is printed in the server console instead of being emailed.</p> : null}
        </>
      ) : (
        <div className="rounded-xl border border-line bg-white p-6 text-[14px] leading-relaxed text-fg-muted">
          <p className="text-[15.5px] font-semibold text-fg">Sign-in is not switched on yet.</p>
          <p className="mt-2">
            The admin panel needs its database, a verified sending domain for sign-in emails and a sign-in secret. Until all three are configured, sign-in stays off on purpose. The setup steps are in <span className="font-mono text-[13px]">docs/CLOUDFLARE.md</span>.
          </p>
        </div>
      )}
    </AuthFrame>
  );
}
