"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Field } from "@/components/ui/Field";
import type { Dictionary } from "@/content/i18n/en";
import type { Locale } from "@/content/types";
import type { DirectContact } from "@/lib/content";
import { cn } from "@/lib/cn";
import { FormError, FormSuccess, Honeypot } from "./FormStatus";
import { isEmail, useFormSubmit } from "./useFormSubmit";

interface Props {
  t: Dictionary["forms"];
  hub: Dictionary["studentHub"]["availability"];
  locale: Locale;
  /** Working direct channel (public email, otherwise LinkedIn). */
  contact: DirectContact;
  slots: string[];
}

export function AvailabilityForm({ t, hub, locale, contact, slots }: Props) {
  const [v, setV] = useState({ name: "", email: "", note: "", website: "" });
  const [picked, setPicked] = useState<string[]>([]);
  const [errors, setErrors] = useState<Partial<Record<"name" | "email" | "slots", string>>>({});
  const { state, submit } = useFormSubmit("/api/availability");

  const toggle = (s: string) => setPicked((p) => (p.includes(s) ? p.filter((x) => x !== s) : [...p, s]));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (v.name.trim().length < 2) next.name = t.errors.name;
    if (!isEmail(v.email)) next.email = t.errors.email;
    if (!picked.length) next.slots = t.errors.slots;
    setErrors(next);
    if (Object.keys(next).length) return;
    await submit({ ...v, availability: picked, locale });
  };

  if (state.status === "success") return <FormSuccess title={t.success.availabilityTitle} body={t.success.availabilityBody} state={state} t={t.direct} />;

  return (
    <form onSubmit={onSubmit} noValidate className="relative space-y-6">
      <Honeypot value={v.website} onChange={(val) => setV((s) => ({ ...s, website: val }))} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="av-name" label={t.name} error={errors.name}>
          <Input id="av-name" autoComplete="name" value={v.name} onChange={(e) => setV((s) => ({ ...s, name: e.target.value }))} invalid={!!errors.name} />
        </Field>
        <Field id="av-email" label={t.email} error={errors.email}>
          <Input id="av-email" type="email" inputMode="email" autoComplete="email" value={v.email} onChange={(e) => setV((s) => ({ ...s, email: e.target.value }))} invalid={!!errors.email} />
        </Field>
      </div>
      <fieldset>
        <legend className="mb-2.5 text-[13.5px] font-medium">{hub.slotsLabel}</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {slots.map((s) => {
            const on = picked.includes(s);
            return (
              <label
                key={s}
                className={cn(
                  "press flex min-h-11 cursor-pointer items-center gap-3 rounded-md border px-3.5 text-[14.5px] transition-colors",
                  on ? "border-ink bg-ink text-fg-inverse" : "border-line-strong bg-white hover:border-fg/40"
                )}
              >
                <input type="checkbox" className="sr-only" checked={on} onChange={() => toggle(s)} />
                <span className={cn("inline-flex h-4 w-4 items-center justify-center rounded-[4px] border", on ? "border-accent bg-accent text-ink" : "border-line-strong")}>
                  {on ? <Check className="h-3 w-3" strokeWidth={3} aria-hidden /> : null}
                </span>
                {s}
              </label>
            );
          })}
        </div>
        {errors.slots ? (
          <p role="alert" className="mt-2 text-[13px] text-danger">
            {errors.slots}
          </p>
        ) : null}
      </fieldset>
      <Field id="av-note" label={hub.note}>
        <Textarea id="av-note" className="min-h-[96px]" placeholder={hub.notePlaceholder} value={v.note} onChange={(e) => setV((s) => ({ ...s, note: e.target.value }))} />
      </Field>
      <FormError state={state} errors={t.errors} contact={contact} t={t.direct} />
      <Button type="submit" size="lg" arrow disabled={state.status === "sending"} className="w-full sm:w-auto">
        {state.status === "sending" ? t.sending : hub.send}
      </Button>
    </form>
  );
}
