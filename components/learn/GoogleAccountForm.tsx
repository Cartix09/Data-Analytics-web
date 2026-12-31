"use client";

import { useActionState } from "react";
import { requestGoogleAccount, type GoogleAccountState } from "@/app/actions/portal";
import { fmt } from "@/lib/locale";

interface T {
  accountTitle: string;
  accountBody: string;
  accountLabel: string;
  accountSave: string;
  accountSaved: string;
  accountCleared: string;
  accountInvalid: string;
  accountRequested: string;
}

/** The student proposes another Google account for their Drive videos; staff confirm it. */
export function GoogleAccountForm({ t, current, requested }: { t: T; current: string; requested: string | null }) {
  const [state, action, pending] = useActionState<GoogleAccountState, FormData>(requestGoogleAccount, { status: "idle" });
  return (
    <form action={action} className="space-y-2.5">
      <p className="text-[13.5px] font-semibold">{t.accountTitle}</p>
      <p className="text-[13px] leading-relaxed text-fg-muted">{fmt(t.accountBody, { email: current })}</p>
      {requested && state.status === "idle" ? <p className="text-[13px] text-accent-ink">{fmt(t.accountRequested, { email: requested })}</p> : null}
      <label htmlFor="google-account" className="sr-only">
        {t.accountLabel}
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id="google-account"
          name="google_email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder={t.accountLabel}
          defaultValue={requested ?? ""}
          className="h-10 min-w-0 flex-1 rounded-md border border-line-strong bg-white px-3 text-[14px] focus:border-accent-ink focus:outline-none focus:ring-2 focus:ring-accent/25"
          aria-invalid={state.status === "error" || undefined}
          aria-describedby="google-account-status"
        />
        <button type="submit" disabled={pending} className="h-10 shrink-0 rounded-md border border-line-strong px-4 text-[13.5px] font-medium hover:bg-paper disabled:opacity-50">
          {t.accountSave}
        </button>
      </div>
      <p id="google-account-status" role="status" className={state.status === "error" ? "text-[13px] text-danger" : "text-[13px] text-success"}>
        {state.status === "saved" ? t.accountSaved : state.status === "cleared" ? t.accountCleared : state.status === "error" ? t.accountInvalid : ""}
      </p>
    </form>
  );
}
