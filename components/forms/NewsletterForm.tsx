"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { Dictionary } from "@/content/i18n/en";
import type { Locale } from "@/content/types";
import type { DirectContact } from "@/lib/content";
import { FormError, Honeypot } from "./FormStatus";
import { isEmail, useFormSubmit } from "./useFormSubmit";

interface Props {
  t: Dictionary["newsletter"];
  forms: Dictionary["forms"];
  locale: Locale;
  /** Working direct channel (public email, otherwise LinkedIn). */
  contact: DirectContact;
  source: string;
}

export function NewsletterForm({ t, forms, locale, contact, source }: Props) {
  const [value, setValue] = useState("");
  const [hp, setHp] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { state, submit } = useFormSubmit("/api/newsletter");

  if (state.status === "success") {
    return (
      <p role="status" className="inline-flex items-center gap-2 text-[15px] font-medium text-fg">
        <Check className="h-4 w-4 text-accent-ink" aria-hidden /> {forms.success.newsletter}
      </p>
    );
  }

  return (
    <form
      noValidate
      className="relative"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!isEmail(value)) return setError(forms.errors.email);
        setError(null);
        await submit({ email: value, source, locale, website: hp });
      }}
    >
      <Honeypot value={hp} onChange={setHp} />
      <div className="flex flex-col gap-2.5 sm:flex-row">
        <label htmlFor={`nl-${source}`} className="sr-only">
          {t.emailLabel}
        </label>
        <Input
          id={`nl-${source}`}
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder={forms.emailPlaceholder}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          invalid={!!error}
          aria-describedby={error ? `nl-${source}-error` : undefined}
          className="sm:max-w-sm"
        />
        <Button type="submit" size="lg" disabled={state.status === "sending"}>
          {state.status === "sending" ? forms.sending : t.subscribe}
        </Button>
      </div>
      {error ? (
        <p id={`nl-${source}-error`} role="alert" className="mt-2 text-[13px] text-danger">
          {error}
        </p>
      ) : null}
      <div className="mt-3">
        <FormError state={state} errors={forms.errors} contact={contact} t={forms.direct} />
      </div>
      <p className="mt-3 text-[13px] text-fg-muted">{t.privacy}</p>
    </form>
  );
}
