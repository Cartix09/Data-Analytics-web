"use client";

import { useActionState, useState } from "react";
import { Loader2, MailCheck } from "lucide-react";
import { requestAdminLink, type AdminLinkState } from "@/app/admin/actions/auth";
import { btn, inputCls } from "./ui";
import { cn } from "@/lib/cn";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<AdminLinkState, FormData>(requestAdminLink, { status: "idle" });
  const [again, setAgain] = useState(false);
  if (state.status === "sent" && !again) {
    return (
      <div role="status" className="rounded-xl border border-line bg-white p-6">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-accent-wash text-accent-ink">
          <MailCheck className="h-5 w-5" aria-hidden />
        </span>
        <p className="mt-4 text-[16.5px] font-semibold">Check your inbox.</p>
        <p className="mt-1.5 text-[14px] leading-relaxed text-fg-muted">If this address belongs to a team account, a sign-in link is on its way. It works once and expires in 15 minutes.</p>
        <button type="button" onClick={() => setAgain(true)} className="mt-4 text-[14px] font-medium text-accent-ink underline-offset-4 hover:underline">
          Use a different email
        </button>
      </div>
    );
  }
  return (
    <form action={(fd) => { setAgain(false); action(fd); }} className="space-y-4" noValidate>
      <input type="hidden" name="next" value={next ?? ""} />
      <div>
        <label htmlFor="admin-email" className="mb-1.5 block text-[13.5px] font-medium">
          Work email
        </label>
        <input id="admin-email" name="email" type="email" autoComplete="email" inputMode="email" required autoFocus className={cn(inputCls, "h-11")} aria-invalid={state.status === "error" || undefined} />
        {state.status === "error" ? (
          <p role="alert" className="mt-1.5 text-[13px] text-danger">
            {state.error}
          </p>
        ) : null}
      </div>
      <button type="submit" disabled={pending} className={cn(btn("primary"), "h-11 w-full")}>
        {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
        {pending ? "Sending link..." : "Email me a sign-in link"}
      </button>
    </form>
  );
}
