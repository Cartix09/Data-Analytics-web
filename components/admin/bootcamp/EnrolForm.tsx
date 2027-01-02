"use client";

import { useState } from "react";
import Link from "@/components/ui/DynamicLink";
import { useRouter } from "next/navigation";
import { enrolBootcampStudent } from "@/app/admin/actions/bootcamp";
import { ActionForm, CopyButton, SubmitButton, useFieldError } from "../client";
import { FieldRow, inputCls } from "../ui";
import { PaymentFields } from "../students/PaymentFields";
import { cn } from "@/lib/cn";

const PAYMENT = [
  { value: "paid", label: "Paid" },
  { value: "pending", label: "Payment pending" },
  { value: "complimentary", label: "Free (complimentary)" },
  { value: "not_recorded", label: "Not recorded" },
];

/**
 * Enrols a paying student in the bootcamp by hand. Used after the payment
 * has arrived (bank transfer, card, cash): nothing on the website grants
 * paid access by itself.
 */
export function EnrolForm({ modules, price, canRecordPayment }: { modules: { id: string; title: string; free: boolean; published: boolean }[]; price: { amount: string; currency: string }; canRecordPayment: boolean }) {
  const router = useRouter();
  const [access, setAccess] = useState<"full" | "modules">("full");
  const [done, setDone] = useState<{ userId: string; devUrl?: string } | null>(null);
  const [key, setKey] = useState(0);

  if (done)
    return (
      <div className="space-y-3 text-[14px]" role="status">
        <p className="font-medium">Enrolled.</p>
        {done.devUrl ? (
          <div className="rounded-lg border border-warning/40 bg-warning/5 p-3 text-[13.5px]">
            <p className="font-medium">Local development: email is not set up, so nothing was sent.</p>
            <p className="mt-1 break-all font-mono text-[12px] text-fg-muted">{done.devUrl}</p>
            <div className="mt-2">
              <CopyButton text={done.devUrl} label="Copy link" />
            </div>
          </div>
        ) : null}
        <div className="flex flex-wrap gap-3">
          <Link href={`/admin/students/${done.userId}`} className="font-medium text-accent-ink underline-offset-4 hover:underline">
            Open the student
          </Link>
          <button
            type="button"
            className="font-medium text-accent-ink underline-offset-4 hover:underline"
            onClick={() => {
              setDone(null);
              setKey((k) => k + 1);
            }}
          >
            Enrol another student
          </button>
        </div>
      </div>
    );

  return (
    <ActionForm
      key={key}
      action={enrolBootcampStudent}
      className="space-y-4"
      onSuccess={(r) => {
        const d = (r.ok ? r.data : undefined) as { userId: string; devUrl?: string } | undefined;
        if (d) setDone(d);
        router.refresh();
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Text name="name" label="Full name" required autoComplete="off" />
        <Text name="email" label="Email" type="email" required help="Their sign-in address for the learning portal." autoComplete="off" />
        <Text name="phone" label="WhatsApp number" type="tel" help="Optional." autoComplete="off" />
        <FieldRow label="Language of their emails" htmlFor="enrol-locale">
          <select id="enrol-locale" name="locale" defaultValue="az" className={cn(inputCls, "h-10")}>
            <option value="az">Azerbaijani</option>
            <option value="en">English</option>
          </select>
        </FieldRow>
      </div>
      <fieldset>
        <legend className="mb-2 text-[13.5px] font-medium">Access</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {(
            [
              ["full", "The whole bootcamp", "Every module, including ones added later."],
              ["modules", "Chosen modules", "For a single-module purchase, or the free module."],
            ] as const
          ).map(([value, label, help]) => (
            <label key={value} className={cn("flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 text-[14px]", access === value ? "border-accent-ink bg-accent-wash/40" : "border-line")}>
              <input type="radio" name="access" value={value} checked={access === value} onChange={() => setAccess(value)} className="mt-0.5 accent-[#0b6f80]" />
              <span>
                {label}
                <span className="block text-[12.5px] text-fg-subtle">{help}</span>
              </span>
            </label>
          ))}
        </div>
        {access === "modules" ? <ModulePicker modules={modules} /> : null}
      </fieldset>
      {canRecordPayment ? <PaymentFields defaultAmount={price.amount} defaultCurrency={price.currency} defaultOn /> : null}
      <FieldRow label="Payment label" htmlFor="enrol-pay" help="Used only when no payment is recorded above. It never changes access.">
        <select id="enrol-pay" name="payment_status" defaultValue="paid" className={cn(inputCls, "h-10")}>
          {PAYMENT.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>
      </FieldRow>
      <label className="flex items-start gap-2.5 text-[14px]">
        <input type="checkbox" name="invite" defaultChecked className="mt-0.5 accent-[#0b6f80]" />
        <span>
          Email a sign-in invitation
          <span className="block text-[12.5px] text-fg-subtle">A one-time link to the learning portal, valid for 7 days.</span>
        </span>
      </label>
      <SubmitButton pendingLabel="Enrolling...">Enrol the student</SubmitButton>
    </ActionForm>
  );
}

function ModulePicker({ modules }: { modules: { id: string; title: string; free: boolean; published: boolean }[] }) {
  const error = useFieldError("module");
  return (
    <div className="mt-3">
      <ul className="grid gap-1.5 sm:grid-cols-2">
        {modules.map((m) => (
          <li key={m.id}>
            <label className="flex items-start gap-2.5 rounded-md border border-line px-3 py-2 text-[13.5px] hover:border-line-strong">
              <input type="checkbox" name="module" value={m.id} className="mt-0.5 accent-[#0b6f80]" />
              <span>
                {m.title}
                {m.free ? <span className="ml-1.5 text-[12px] text-success">free</span> : null}
                {!m.published ? <span className="block text-[12px] text-fg-subtle">Not published to students yet: they get it when it is.</span> : null}
              </span>
            </label>
          </li>
        ))}
      </ul>
      {error ? (
        <p className="mt-1.5 text-[13px] text-danger" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function Text({ name, label, help, required, type = "text", autoComplete }: { name: string; label: string; help?: string; required?: boolean; type?: string; autoComplete?: string }) {
  const error = useFieldError(name);
  return (
    <FieldRow label={label} htmlFor={`enrol-${name}`} help={help} error={error} required={required}>
      <input id={`enrol-${name}`} name={name} type={type} required={required} autoComplete={autoComplete} className={inputCls} aria-invalid={!!error || undefined} />
    </FieldRow>
  );
}
