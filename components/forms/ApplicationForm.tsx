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
import { EXPERIENCE, FORMATS } from "@/lib/applications";
import { FormError, FormSuccess, Honeypot } from "./FormStatus";
import { isEmail, useFormSubmit } from "./useFormSubmit";

export interface ApplyCourse {
  slug: string;
  title: string;
  /** Taking applications; otherwise the form joins the waiting list. */
  available: boolean;
}

interface Props {
  t: Dictionary["forms"];
  common: Dictionary["common"];
  locale: Locale;
  /** Working direct channel (public email, otherwise LinkedIn). */
  contact: DirectContact;
  courses: ApplyCourse[];
  /** Preselected when the form sits on a course page. */
  initialCourse?: string;
  idPrefix?: string;
}

type Key = "name" | "email" | "phone" | "course" | "experience" | "format" | "message";

const isPhone = (v: string) => !v.trim() || (/^\+?[\d\s().-]+$/.test(v.trim()) && v.replace(/\D/g, "").length >= 6);

/**
 * Course application. Submitted to /api/applications, stored in the
 * database and listed under Applications in the admin panel. Success is
 * shown only once the server has stored it.
 */
export function ApplicationForm({ t, common, locale, contact, courses, initialCourse, idPrefix = "app" }: Props) {
  const a = t.application;
  const preset = courses.some((c) => c.slug === initialCourse) ? initialCourse! : courses.length === 1 ? courses[0].slug : "";
  const [v, setV] = useState<Record<Key | "website", string>>({ name: "", email: "", phone: "", course: preset, experience: "", format: "", message: "", website: "" });
  const [errors, setErrors] = useState<Partial<Record<Key, string>>>({});
  const { state, submit } = useFormSubmit("/api/applications");
  const set = (k: Key | "website") => (e: { target: { value: string } }) => setV((s) => ({ ...s, [k]: e.target.value }));
  const selected = courses.find((c) => c.slug === v.course);
  const waitlist = !!selected && !selected.available;
  const id = (k: Key) => `${idPrefix}-${k}`;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (v.name.trim().length < 2) next.name = t.errors.name;
    if (!isEmail(v.email)) next.email = t.errors.email;
    if (!isPhone(v.phone)) next.phone = a.errors.phone;
    if (!v.course) next.course = a.errors.course;
    if (!v.experience) next.experience = a.errors.experience;
    if (!v.format) next.format = a.errors.format;
    setErrors(next);
    const firstError = (["name", "email", "phone", "course", "experience", "format"] as Key[]).find((k) => next[k]);
    if (firstError) {
      document.getElementById(id(firstError))?.focus();
      return;
    }
    await submit({ courseSlug: v.course, name: v.name, email: v.email, phone: v.phone, experience: v.experience, format: v.format, message: v.message, website: v.website, locale });
  };

  if (state.status === "success") {
    return waitlist ? (
      <FormSuccess title={t.success.waitlistTitle} body={t.success.waitlistBody} state={state} t={t.direct} />
    ) : (
      <FormSuccess title={t.success.applicationTitle} body={t.success.applicationBody} state={state} t={t.direct} />
    );
  }

  const describedBy = (k: Key, extra?: string) => [errors[k] ? `${id(k)}-error` : "", extra ?? ""].filter(Boolean).join(" ") || undefined;

  return (
    <form onSubmit={onSubmit} noValidate className="relative space-y-5" aria-label={waitlist ? t.submitWaitlist : t.submitApplication}>
      <Honeypot value={v.website} onChange={(val) => setV((s) => ({ ...s, website: val }))} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id={id("name")} label={t.name} error={errors.name}>
          <Input id={id("name")} value={v.name} onChange={set("name")} autoComplete="name" placeholder={t.namePlaceholder} invalid={!!errors.name} aria-describedby={describedBy("name")} />
        </Field>
        <Field id={id("email")} label={t.email} error={errors.email}>
          <Input id={id("email")} type="email" inputMode="email" autoComplete="email" value={v.email} onChange={set("email")} placeholder={t.emailPlaceholder} invalid={!!errors.email} aria-describedby={describedBy("email")} />
        </Field>
      </div>
      <Field id={id("phone")} label={a.phone} error={errors.phone} optional={common.optional}>
        <Input id={id("phone")} type="tel" inputMode="tel" autoComplete="tel" value={v.phone} onChange={set("phone")} placeholder={a.phonePlaceholder} invalid={!!errors.phone} aria-describedby={describedBy("phone", `${id("phone")}-help`)} />
        <p id={`${id("phone")}-help`} className="mt-1.5 text-[12.5px] text-fg-subtle">
          {a.phoneHelp}
        </p>
      </Field>
      <Field id={id("course")} label={a.course} error={errors.course}>
        <Select id={id("course")} value={v.course} onChange={set("course")} invalid={!!errors.course} aria-describedby={describedBy("course")}>
          <option value="" disabled>
            {a.coursePlaceholder}
          </option>
          {courses.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.title}
            </option>
          ))}
        </Select>
      </Field>
      {waitlist ? (
        <p className="rounded-md border border-line bg-paper px-4 py-3 text-[13.5px] text-fg-muted" role="status">
          {a.waitlistNote}
        </p>
      ) : null}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id={id("experience")} label={a.experience} error={errors.experience}>
          <Select id={id("experience")} value={v.experience} onChange={set("experience")} invalid={!!errors.experience} aria-describedby={describedBy("experience")}>
            <option value="" disabled>
              {t.enquiry.select}
            </option>
            {EXPERIENCE.map((k) => (
              <option key={k} value={k}>
                {a.experiences[k]}
              </option>
            ))}
          </Select>
        </Field>
        <Field id={id("format")} label={a.format} error={errors.format}>
          <Select id={id("format")} value={v.format} onChange={set("format")} invalid={!!errors.format} aria-describedby={describedBy("format")}>
            <option value="" disabled>
              {t.enquiry.select}
            </option>
            {FORMATS.map((k) => (
              <option key={k} value={k}>
                {a.formats[k]}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field id={id("message")} label={a.message} optional={common.optional}>
        <Textarea id={id("message")} value={v.message} onChange={set("message")} placeholder={a.messagePlaceholder} />
      </Field>
      <FormError state={state} errors={t.errors} contact={contact} t={t.direct} />
      <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[13px] text-fg-muted">{a.privacy}</p>
        <Button type="submit" size="lg" arrow disabled={state.status === "sending"} className="w-full sm:w-auto">
          {state.status === "sending" ? t.sending : waitlist ? t.submitWaitlist : t.submitApplication}
        </Button>
      </div>
    </form>
  );
}
