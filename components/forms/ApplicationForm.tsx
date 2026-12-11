"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Field } from "@/components/ui/Field";
import type { Dictionary } from "@/content/i18n/en";
import type { Locale } from "@/content/types";
import type { DirectContact } from "@/lib/content";
import { FormError, FormSuccess, Honeypot } from "./FormStatus";
import { isEmail, useFormSubmit } from "./useFormSubmit";

interface Props {
  t: Dictionary["forms"];
  common: Dictionary["common"];
  locale: Locale;
  /** Working direct channel (public email, otherwise LinkedIn). */
  contact: DirectContact;
  courseSlug: string;
  mode: "apply" | "waitlist";
}

type Key = "name" | "email" | "role" | "company" | "whyNow" | "timeZone" | "referral";

export function ApplicationForm({ t, common, locale, contact, courseSlug, mode }: Props) {
  const [v, setV] = useState<Record<Key | "website", string>>({ name: "", email: "", role: "", company: "", whyNow: "", timeZone: "", referral: "", website: "" });
  const [errors, setErrors] = useState<Partial<Record<Key, string>>>({});
  const { state, submit } = useFormSubmit("/api/applications");
  const set = (k: Key | "website") => (e: { target: { value: string } }) => setV((s) => ({ ...s, [k]: e.target.value }));
  const apply = mode === "apply";

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (v.name.trim().length < 2) next.name = t.errors.name;
    if (!isEmail(v.email)) next.email = t.errors.email;
    if (apply && v.role.trim().length < 2) next.role = t.errors.role;
    if (apply && v.whyNow.trim().length < 10) next.whyNow = t.errors.whyNow;
    setErrors(next);
    if (Object.keys(next).length) {
      document.getElementById(`app-${Object.keys(next)[0]}`)?.focus();
      return;
    }
    await submit({ ...v, courseSlug, mode, locale });
  };

  if (state.status === "success") {
    return apply ? (
      <FormSuccess title={t.success.applicationTitle} body={t.success.applicationBody} state={state} t={t.direct} />
    ) : (
      <FormSuccess title={t.success.waitlistTitle} body={t.success.waitlistBody} state={state} t={t.direct} />
    );
  }

  const field = (k: Key, label: string, props: React.ComponentProps<typeof Input> = {}, optional = false) => (
    <Field id={`app-${k}`} label={label} error={errors[k]} optional={optional ? common.optional : undefined}>
      <Input id={`app-${k}`} value={v[k]} onChange={set(k)} invalid={!!errors[k]} aria-describedby={errors[k] ? `app-${k}-error` : undefined} {...props} />
    </Field>
  );

  return (
    <form onSubmit={onSubmit} noValidate className="relative space-y-5">
      <Honeypot value={v.website} onChange={(val) => setV((s) => ({ ...s, website: val }))} />
      <div className="grid gap-5 sm:grid-cols-2">
        {field("name", t.name, { autoComplete: "name", placeholder: t.namePlaceholder })}
        {field("email", t.email, { type: "email", inputMode: "email", autoComplete: "email", placeholder: t.emailPlaceholder })}
      </div>
      {apply ? (
        <>
          <div className="grid gap-5 sm:grid-cols-2">
            {field("role", t.role, { autoComplete: "organization-title", placeholder: t.rolePlaceholder })}
            {field("company", t.company, { autoComplete: "organization", placeholder: t.companyPlaceholder }, true)}
          </div>
          <Field id="app-whyNow" label={t.whyNow} error={errors.whyNow}>
            <Textarea id="app-whyNow" value={v.whyNow} onChange={set("whyNow")} placeholder={t.whyNowPlaceholder} invalid={!!errors.whyNow} aria-describedby={errors.whyNow ? "app-whyNow-error" : undefined} />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            {field("timeZone", t.timeZone, { placeholder: t.timeZonePlaceholder }, true)}
            {field("referral", t.referral, { placeholder: t.referralPlaceholder }, true)}
          </div>
        </>
      ) : null}
      <FormError state={state} errors={t.errors} contact={contact} t={t.direct} />
      <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[13px] text-fg-muted">{t.sla}</p>
        <Button type="submit" size="lg" arrow disabled={state.status === "sending"} className="w-full sm:w-auto">
          {state.status === "sending" ? t.sending : apply ? t.submitApplication : t.submitWaitlist}
        </Button>
      </div>
    </form>
  );
}
