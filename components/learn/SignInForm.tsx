"use client";

import { useActionState, useState } from "react";
import { MailCheck } from "lucide-react";
import { requestSignInLink, type LinkState } from "@/app/actions/portal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Field } from "@/components/ui/Field";
import type { Dictionary } from "@/content/i18n/en";

export function SignInForm({ t, errors }: { t: Dictionary["learn"]["signIn"]; errors: Dictionary["learn"]["errors"] }) {
  const [state, action, pending] = useActionState<LinkState, FormData>(requestSignInLink, { status: "idle" });
  const [again, setAgain] = useState(0);

  if (state.status === "sent" && again === 0) {
    return (
      <div role="status" className="flex flex-col items-start gap-3">
        <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-accent-wash text-accent-ink">
          <MailCheck className="h-5 w-5" aria-hidden />
        </span>
        <p className="text-title-lg">{t.sentTitle}</p>
        <p className="text-[15.5px] leading-relaxed text-fg-muted">{t.sentBody}</p>
        <button type="button" onClick={() => setAgain((n) => n + 1)} className="mt-2 text-[14.5px] font-medium text-accent-ink underline-offset-4 hover:underline">
          {t.tryAgain}
        </button>
      </div>
    );
  }

  const error = state.status === "error" && state.error !== "notConfigured" ? errors[state.error] : null;
  return (
    <form action={(fd) => { setAgain(0); action(fd); }} className="space-y-5" noValidate>
      <Field id="learn-email" label={t.emailLabel} error={error ?? undefined}>
        <Input id="learn-email" name="email" type="email" inputMode="email" autoComplete="email" required placeholder="you@company.com" invalid={!!error} aria-describedby={error ? "learn-email-error" : undefined} />
      </Field>
      <Button type="submit" size="lg" className="w-full" disabled={pending} arrow>
        {pending ? t.sending : t.submit}
      </Button>
    </form>
  );
}
