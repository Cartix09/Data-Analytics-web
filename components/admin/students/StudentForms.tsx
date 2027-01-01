"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createStudent, enrollStudent, resendInvite, saveEnrollment } from "@/app/admin/actions/students";
import { ActionButton, ActionForm, CopyButton, SubmitButton, TextInput, useFieldError } from "../client";
import { Badge, btn, FieldRow, inputCls } from "../ui";
import { cn } from "@/lib/cn";

const PAYMENT_OPTIONS = [
  { value: "not_recorded", label: "Not recorded" },
  { value: "pending", label: "Pending" },
  { value: "paid", label: "Paid" },
  { value: "complimentary", label: "Complimentary (free)" },
];

/** Shown only in local development, where email is not set up: the link to copy. */
function DevLink({ url }: { url: string }) {
  return (
    <div className="mt-4 rounded-lg border border-warning/40 bg-warning/5 p-4 text-[13.5px]">
      <p className="font-medium">Local development: email is not set up, so nothing was sent.</p>
      <p className="mt-1 break-all font-mono text-[12px] text-fg-muted">{url}</p>
      <div className="mt-2">
        <CopyButton text={url} label="Copy link" />
      </div>
    </div>
  );
}

function PaymentSelect({ defaultValue = "not_recorded", id = "payment_status" }: { defaultValue?: string; id?: string }) {
  return (
    <select id={id} name="payment_status" defaultValue={defaultValue} className={cn(inputCls, "h-10")}>
      {PAYMENT_OPTIONS.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

function CourseSelect({ courses, required }: { courses: { value: string; label: string }[]; required?: boolean }) {
  const error = useFieldError("course_id");
  return (
    <>
      <select id="course_id" name="course_id" required={required} defaultValue="" className={cn(inputCls, "h-10")} aria-invalid={!!error || undefined}>
        <option value="">{required ? "Choose a course" : "No course yet"}</option>
        {courses.map((c) => (
          <option key={c.value} value={c.value}>
            {c.label}
          </option>
        ))}
      </select>
      {error ? <p className="mt-1.5 text-[13px] text-danger">{error}</p> : null}
    </>
  );
}

export function StudentCreateForm({ courses }: { courses: { value: string; label: string }[] }) {
  const router = useRouter();
  const [dev, setDev] = useState<{ id: string; url: string } | null>(null);
  if (dev)
    return (
      <div>
        <DevLink url={dev.url} />
        <button type="button" className={cn(btn("primary"), "mt-4")} onClick={() => router.push(`/admin/students/${dev.id}`)}>
          Open the student
        </button>
      </div>
    );
  return (
    <ActionForm
      action={createStudent}
      className="space-y-5"
      onSuccess={(r) => {
        const d = (r.ok ? r.data : undefined) as { id: string; devUrl?: string } | undefined;
        if (!d) return;
        if (d.devUrl) setDev({ id: d.id, url: d.devUrl });
        else router.push(`/admin/students/${d.id}`);
      }}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <FieldRow label="Email address" htmlFor="email" required>
          <TextInput name="email" type="email" required autoComplete="off" />
        </FieldRow>
        <FieldRow label="Full name" htmlFor="name">
          <TextInput name="name" autoComplete="off" />
        </FieldRow>
        <FieldRow label="Company" htmlFor="company" help="Optional. For students sent by an employer.">
          <TextInput name="company" />
        </FieldRow>
        <FieldRow label="Phone" htmlFor="phone">
          <TextInput name="phone" type="tel" />
        </FieldRow>
        <FieldRow label="Language for emails and the portal" htmlFor="locale">
          <select id="locale" name="locale" defaultValue="en" className={cn(inputCls, "h-10")}>
            <option value="en">English</option>
            <option value="az">Azerbaijani</option>
          </select>
        </FieldRow>
      </div>
      <fieldset className="rounded-lg border border-line p-4">
        <legend className="px-1 text-[13.5px] font-medium">Enroll now (optional)</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <FieldRow label="Course" htmlFor="course_id">
            <CourseSelect courses={courses} />
          </FieldRow>
          <FieldRow label="Payment" htmlFor="payment_status" help="A label for your records. It does not change access.">
            <PaymentSelect />
          </FieldRow>
        </div>
        <label className="mt-4 flex items-start gap-2.5 text-[14px]">
          <input type="checkbox" name="full_access" className="mt-0.5 accent-[#0b6f80]" />
          <span>
            Full course access
            <span className="block text-[12.5px] text-fg-subtle">Leave off to choose individual modules on the next page.</span>
          </span>
        </label>
      </fieldset>
      <label className="flex items-start gap-2.5 text-[14px]">
        <input type="checkbox" name="invite" defaultChecked className="mt-0.5 accent-[#0b6f80]" />
        <span>
          Email an invitation now
          <span className="block text-[12.5px] text-fg-subtle">A one-time sign-in link to the learning portal, valid for 7 days. They can always request a new link at anlytics.pl/learn.</span>
        </span>
      </label>
      <SubmitButton pendingLabel="Adding...">Add student</SubmitButton>
    </ActionForm>
  );
}

export function ResendInvite({ id }: { id: string }) {
  const [url, setUrl] = useState<string | null>(null);
  return (
    <>
      <ActionButton action={() => resendInvite(id)} onDone={(r) => setUrl(((r.ok ? r.data : undefined) as { devUrl?: string } | undefined)?.devUrl ?? null)}>
        Send sign-in invitation
      </ActionButton>
      {url ? (
        <div className="basis-full">
          <DevLink url={url} />
        </div>
      ) : null}
    </>
  );
}

export function EnrollForm({ userId, courses }: { userId: string; courses: { value: string; label: string }[] }) {
  return (
    <ActionForm action={(fd) => enrollStudent(userId, fd)} className="grid gap-4 sm:grid-cols-[1fr_auto_auto_auto] sm:items-end" resetOnSuccess guard={false}>
      <FieldRow label="Course" htmlFor="course_id">
        <CourseSelect courses={courses} required />
      </FieldRow>
      <FieldRow label="Payment" htmlFor="payment_status">
        <PaymentSelect />
      </FieldRow>
      <label className="flex h-10 items-center gap-2 text-[14px]">
        <input type="checkbox" name="full_access" className="accent-[#0b6f80]" /> Full access
      </label>
      <SubmitButton pendingLabel="Enrolling...">Enroll</SubmitButton>
    </ActionForm>
  );
}

export interface EnrollmentFormProps {
  id: string;
  fullAccess: boolean;
  expiresOn: string | null;
  paymentStatus: string;
  modules: { id: string; title: string; status: string; granted: boolean }[];
  disabled?: boolean;
}

export function EnrollmentForm({ id, fullAccess, expiresOn, paymentStatus, modules, disabled }: EnrollmentFormProps) {
  const [full, setFull] = useState(fullAccess);
  const [picked, setPicked] = useState(() => new Set(modules.filter((m) => m.granted).map((m) => m.id)));
  const [until, setUntil] = useState(expiresOn ?? "");
  const untilRef = useRef<HTMLInputElement>(null);
  return (
    <ActionForm action={(fd) => saveEnrollment(id, fd)} className="space-y-4">
      <fieldset disabled={disabled} className="space-y-4">
        <label className="flex items-start gap-2.5 text-[14px]">
          <input type="checkbox" name="full_access" checked={full} onChange={(e) => setFull(e.target.checked)} className="mt-0.5 accent-[#0b6f80]" />
          <span>
            <span className="font-medium">Full course access</span>
            <span className="block text-[12.5px] text-fg-subtle">Every published module, including modules added later.</span>
          </span>
        </label>
        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <p className="text-[13.5px] font-medium">Modules they can open</p>
            {!full && modules.length ? (
              <span className="flex gap-2 text-[12.5px]">
                <button type="button" className="text-accent-ink hover:underline" onClick={() => setPicked(new Set(modules.map((m) => m.id)))}>
                  Select all
                </button>
                <button type="button" className="text-accent-ink hover:underline" onClick={() => setPicked(new Set())}>
                  Clear
                </button>
              </span>
            ) : null}
          </div>
          {modules.length ? (
            <ul className={cn("grid gap-1.5 sm:grid-cols-2", full && "opacity-50")}>
              {modules.map((m, i) => (
                <li key={m.id}>
                  <label className="flex items-start gap-2.5 rounded-md border border-line px-3 py-2 text-[13.5px] hover:border-line-strong">
                    <input
                      type="checkbox"
                      name="module"
                      value={m.id}
                      disabled={full}
                      checked={full || picked.has(m.id)}
                      onChange={(e) =>
                        setPicked((s) => {
                          const n = new Set(s);
                          if (e.target.checked) n.add(m.id);
                          else n.delete(m.id);
                          return n;
                        })
                      }
                      className="mt-0.5 accent-[#0b6f80]"
                    />
                    <span className="min-w-0">
                      <span className="tabular mr-1.5 font-mono text-[12px] text-fg-subtle">{String(i + 1).padStart(2, "0")}</span>
                      {m.title}
                      {m.status !== "published" ? (
                        <Badge tone="neutral" className="ml-2">
                          Not published
                        </Badge>
                      ) : null}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[13.5px] text-fg-muted">This course has no modules yet.</p>
          )}
          {full ? <p className="mt-2 text-[12.5px] text-fg-subtle">Individual choices are kept and apply again if you turn full access off.</p> : null}
          {full ? [...picked].map((m) => <input key={m} type="hidden" name="module" value={m} />) : null}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <FieldRow
            label="Access until"
            htmlFor={`expires-${id}`}
            help="Leave empty for no end date. Access ends after this day."
            aside={
              // Emptying a date field by hand is awkward in Safari (a half-cleared date blocks saving).
              until || expiresOn ? (
                <button
                  type="button"
                  onClick={() => {
                    // A half-typed date already reads as "", so clear the field itself too.
                    if (untilRef.current) untilRef.current.value = "";
                    setUntil("");
                  }}
                  className="-my-1 rounded py-1 text-[12.5px] font-medium text-fg-muted underline-offset-2 hover:text-fg hover:underline"
                >
                  Remove end date
                </button>
              ) : null
            }
          >
            <input ref={untilRef} id={`expires-${id}`} type="date" name="expires_on" value={until} onChange={(e) => setUntil(e.target.value)} className={cn(inputCls, "h-10")} />
          </FieldRow>
          <FieldRow label="Payment" htmlFor={`pay-${id}`} help="For your records. Does not change access.">
            <PaymentSelect defaultValue={paymentStatus} id={`pay-${id}`} />
          </FieldRow>
        </div>
        <SubmitButton size="sm">Save access</SubmitButton>
      </fieldset>
    </ActionForm>
  );
}
