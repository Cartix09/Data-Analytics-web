"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { Field } from "@/components/ui/Field";
import type { Dictionary } from "@/content/i18n/en";
import type { Locale } from "@/content/types";
import type { DirectContact } from "@/lib/content";
import { FormError, FormSuccess, Honeypot } from "./FormStatus";
import { isEmail, useFormSubmit } from "./useFormSubmit";

export const COMPANY_SIZES = ["1-10", "11-50", "51-200", "201-1000", "1000+"] as const;
export const TIMELINES = ["asap", "1-3m", "3-6m", "exploring"] as const;

interface Props {
  t: Dictionary["forms"];
  common: Dictionary["common"];
  locale: Locale;
  /** Working direct channel (public email, otherwise LinkedIn). */
  contact: DirectContact;
  areas: { slug: string; title: string }[];
  initialArea?: string;
  /** Prefix for field ids, so two forms could share a page. */
  idPrefix?: string;
}

type Key = "name" | "email" | "company" | "position" | "area" | "problem";

/**
 * Project enquiry for companies. Short on purpose: four required contact
 * fields, the area of interest and the problem; size, tools and timeline are
 * optional, and there is no budget field.
 */
export function ProjectEnquiryForm({ t, common, locale, contact, areas, initialArea, idPrefix = "enq" }: Props) {
  const e = t.enquiry;
  const validArea = areas.some((a) => a.slug === initialArea) || initialArea === "unsure" ? initialArea! : "";
  const [values, setValues] = useState({
    name: "",
    email: "",
    company: "",
    position: "",
    size: "",
    area: validArea,
    tools: "",
    problem: "",
    timeline: "",
    website: "",
  });
  const [errors, setErrors] = useState<Partial<Record<Key, string>>>({});
  const { state, submit } = useFormSubmit("/api/enquiry");
  const id = (k: string) => `${idPrefix}-${k}`;
  const set = (k: keyof typeof values) => (v: string) => setValues((s) => ({ ...s, [k]: v }));
  const described = (k: Key) => (errors[k] ? `${id(k)}-error` : undefined);

  const onSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const next: typeof errors = {};
    if (values.name.trim().length < 2) next.name = t.errors.name;
    if (!isEmail(values.email)) next.email = t.errors.email;
    if (!values.company.trim()) next.company = e.errors.company;
    if (values.position.trim().length < 2) next.position = e.errors.position;
    if (!values.area) next.area = e.errors.area;
    if (values.problem.trim().length < 10) next.problem = e.errors.problem;
    setErrors(next);
    const first = Object.keys(next)[0];
    if (first) {
      document.getElementById(id(first))?.focus();
      return;
    }
    await submit({ ...values, locale, page: window.location.pathname });
  };

  if (state.status === "success") return <FormSuccess title={e.successTitle} body={e.successBody} state={state} contact={contact} t={t.direct} />;

  return (
    <form onSubmit={onSubmit} noValidate className="relative space-y-5">
      <Honeypot value={values.website} onChange={set("website")} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id={id("name")} label={e.fullName} error={errors.name}>
          <Input id={id("name")} autoComplete="name" placeholder={t.namePlaceholder} value={values.name} onChange={(x) => set("name")(x.target.value)} invalid={!!errors.name} aria-describedby={described("name")} />
        </Field>
        <Field id={id("email")} label={e.workEmail} error={errors.email}>
          <Input id={id("email")} type="email" inputMode="email" autoComplete="email" placeholder={t.emailPlaceholder} value={values.email} onChange={(x) => set("email")(x.target.value)} invalid={!!errors.email} aria-describedby={described("email")} />
        </Field>
        <Field id={id("company")} label={e.company} error={errors.company}>
          <Input id={id("company")} autoComplete="organization" placeholder={e.companyPlaceholder} value={values.company} onChange={(x) => set("company")(x.target.value)} invalid={!!errors.company} aria-describedby={described("company")} />
        </Field>
        <Field id={id("position")} label={e.position} error={errors.position}>
          <Input id={id("position")} autoComplete="organization-title" placeholder={e.positionPlaceholder} value={values.position} onChange={(x) => set("position")(x.target.value)} invalid={!!errors.position} aria-describedby={described("position")} />
        </Field>
        <Field id={id("area")} label={e.area} error={errors.area}>
          <Select id={id("area")} value={values.area} onChange={(x) => set("area")(x.target.value)} invalid={!!errors.area} aria-describedby={described("area")}>
            <option value="" disabled>
              {e.select}
            </option>
            {areas.map((a) => (
              <option key={a.slug} value={a.slug}>
                {a.title}
              </option>
            ))}
            <option value="unsure">{e.areaUnsure}</option>
          </Select>
        </Field>
        <Field id={id("size")} label={e.size} optional={common.optional}>
          <Select id={id("size")} value={values.size} onChange={(x) => set("size")(x.target.value)}>
            <option value="">{e.select}</option>
            {COMPANY_SIZES.map((s) => (
              <option key={s} value={s}>
                {e.sizes[s]}
              </option>
            ))}
          </Select>
        </Field>
        <Field id={id("tools")} label={e.tools} optional={common.optional}>
          <Input id={id("tools")} placeholder={e.toolsPlaceholder} value={values.tools} onChange={(x) => set("tools")(x.target.value)} />
        </Field>
        <Field id={id("timeline")} label={e.timeline} optional={common.optional}>
          <Select id={id("timeline")} value={values.timeline} onChange={(x) => set("timeline")(x.target.value)}>
            <option value="">{e.select}</option>
            {TIMELINES.map((s) => (
              <option key={s} value={s}>
                {e.timelines[s]}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field id={id("problem")} label={e.problem} error={errors.problem}>
        <Textarea id={id("problem")} placeholder={e.problemPlaceholder} value={values.problem} onChange={(x) => set("problem")(x.target.value)} invalid={!!errors.problem} aria-describedby={described("problem")} />
      </Field>
      <FormError state={state} errors={t.errors} contact={contact} t={t.direct} />
      <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[13px] leading-snug text-fg-muted">{e.privacy}</p>
        <Button type="submit" size="lg" arrow disabled={state.status === "sending"} className="w-full shrink-0 sm:w-auto">
          {state.status === "sending" ? t.sending : e.submit}
        </Button>
      </div>
    </form>
  );
}
