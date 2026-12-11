"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Field } from "@/components/ui/Field";
import { RadioChipGroup } from "@/components/ui/RadioChipGroup";
import type { Dictionary } from "@/content/i18n/en";
import type { Locale } from "@/content/types";
import type { DirectContact } from "@/lib/content";
import { FormError, FormSuccess, Honeypot } from "./FormStatus";
import { isEmail, useFormSubmit } from "./useFormSubmit";

type Intent = "consulting" | "corporate" | "course" | "other";

interface Props {
  t: Dictionary["forms"];
  common: Dictionary["common"];
  locale: Locale;
  /** Working direct channel (public email, otherwise LinkedIn). */
  contact: DirectContact;
  initialIntent?: string;
}

export function ContactForm({ t, common, locale, contact, initialIntent }: Props) {
  const start: Intent = (["consulting", "corporate", "course", "other"] as const).includes(initialIntent as Intent)
    ? (initialIntent as Intent)
    : "consulting";
  const [intent, setIntent] = useState<Intent>(start);
  const [values, setValues] = useState({ name: "", email: "", company: "", message: "", website: "" });
  const [errors, setErrors] = useState<Partial<Record<"name" | "email" | "message", string>>>({});
  const { state, submit } = useFormSubmit("/api/contact");

  const set = (k: keyof typeof values) => (v: string) => setValues((s) => ({ ...s, [k]: v }));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (values.name.trim().length < 2) next.name = t.errors.name;
    if (!isEmail(values.email)) next.email = t.errors.email;
    if (values.message.trim().length < 10) next.message = t.errors.message;
    setErrors(next);
    if (Object.keys(next).length) {
      document.getElementById(`contact-${Object.keys(next)[0]}`)?.focus();
      return;
    }
    await submit({ ...values, intent, locale });
  };

  if (state.status === "success") return <FormSuccess title={t.success.contactTitle} body={t.success.contactBody} state={state} contact={contact} t={t.direct} />;

  return (
    <form onSubmit={onSubmit} noValidate className="relative space-y-6">
      <Honeypot value={values.website} onChange={set("website")} />
      <div>
        <p className="mb-2.5 text-[13.5px] font-medium">{t.whatAbout}</p>
        <RadioChipGroup
          label={t.whatAbout}
          value={intent}
          onChange={(v) => setIntent(v as Intent)}
          options={(["consulting", "corporate", "course", "other"] as const).map((v) => ({ value: v, label: t.intents[v] }))}
        />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="contact-name" label={t.name} error={errors.name}>
          <Input id="contact-name" autoComplete="name" placeholder={t.namePlaceholder} value={values.name} onChange={(e) => set("name")(e.target.value)} invalid={!!errors.name} aria-describedby={errors.name ? "contact-name-error" : undefined} />
        </Field>
        <Field id="contact-email" label={t.email} error={errors.email}>
          <Input id="contact-email" type="email" inputMode="email" autoComplete="email" placeholder={t.emailPlaceholder} value={values.email} onChange={(e) => set("email")(e.target.value)} invalid={!!errors.email} aria-describedby={errors.email ? "contact-email-error" : undefined} />
        </Field>
      </div>
      <Field id="contact-company" label={t.company} optional={common.optional}>
        <Input id="contact-company" autoComplete="organization" placeholder={t.companyPlaceholder} value={values.company} onChange={(e) => set("company")(e.target.value)} />
      </Field>
      <Field id="contact-message" label={t.message} error={errors.message}>
        <Textarea id="contact-message" placeholder={t.messagePlaceholders[intent]} value={values.message} onChange={(e) => set("message")(e.target.value)} invalid={!!errors.message} aria-describedby={errors.message ? "contact-message-error" : undefined} />
      </Field>
      <FormError state={state} errors={t.errors} contact={contact} t={t.direct} />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[13px] text-fg-muted">{t.sla}</p>
        <Button type="submit" size="lg" arrow disabled={state.status === "sending"} className="w-full sm:w-auto">
          {state.status === "sending" ? t.sending : t.send}
        </Button>
      </div>
    </form>
  );
}
