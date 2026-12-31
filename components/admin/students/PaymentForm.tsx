"use client";

import { useState } from "react";
import { recordPayment } from "@/app/admin/actions/students";
import { ActionForm, SubmitButton, TextInput } from "../client";
import { btn, FieldRow, inputBase, inputCls } from "../ui";
import { cn } from "@/lib/cn";

export const CURRENCIES = ["PLN", "EUR", "USD", "AZN", "GBP"];

/** Records a manual payment. With userId it belongs to that student; otherwise to any payer (for example a company). */
export function PaymentForm({ userId, courses }: { userId?: string; courses: { value: string; label: string }[] }) {
  const [open, setOpen] = useState(false);
  if (!open)
    return (
      <button type="button" className={btn("secondary", "sm")} onClick={() => setOpen(true)}>
        Record a payment
      </button>
    );
  return (
    <ActionForm action={recordPayment} onSuccess={() => setOpen(false)} className="space-y-4 rounded-lg border border-line bg-paper/40 p-4">
      {userId ? <input type="hidden" name="user_id" value={userId} /> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        {!userId ? (
          <FieldRow label="Paid by" htmlFor="payer_label" required help="A person or a company.">
            <TextInput name="payer_label" required />
          </FieldRow>
        ) : null}
        <FieldRow label="Amount" htmlFor="amount" required>
          <div className="flex gap-2">
            <TextInput name="amount" inputMode="decimal" placeholder="1200.00" required className="flex-1" />
            <select name="currency" defaultValue="PLN" aria-label="Currency" className={cn(inputBase, "block h-10 w-24 px-3 text-[14.5px]")}>
              {CURRENCIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
        </FieldRow>
        <FieldRow label="Date paid" htmlFor="paid_on" required>
          <TextInput name="paid_on" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} />
        </FieldRow>
        <FieldRow label="Course" htmlFor="course_id">
          <select id="course_id" name="course_id" defaultValue={courses.length === 1 ? courses[0].value : ""} className={cn(inputCls, "h-10")}>
            <option value="">Not linked to a course</option>
            {courses.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </FieldRow>
        <FieldRow label="Method" htmlFor="method">
          <select id="method" name="method" defaultValue="Bank transfer" className={cn(inputCls, "h-10")}>
            {["Bank transfer", "Card", "Cash", "Invoice", "Other"].map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </FieldRow>
        <FieldRow label="Reference" htmlFor="reference" help="Invoice or transfer reference.">
          <TextInput name="reference" />
        </FieldRow>
        <FieldRow label="Status" htmlFor="status">
          <select id="status" name="status" defaultValue="received" className={cn(inputCls, "h-10")}>
            <option value="received">Received</option>
            <option value="pending">Pending</option>
          </select>
        </FieldRow>
      </div>
      <FieldRow label="Notes" htmlFor="notes">
        <textarea id="notes" name="notes" rows={2} className={inputCls} maxLength={1000} />
      </FieldRow>
      {userId ? (
        <label className="flex items-start gap-2.5 text-[13.5px]">
          <input type="checkbox" name="mark_paid" defaultChecked className="mt-0.5 accent-[#0b6f80]" />
          <span>Also mark their enrollment in this course as Paid (a label only: access stays as set).</span>
        </label>
      ) : null}
      <div className="flex gap-2">
        <SubmitButton size="sm" pendingLabel="Recording...">
          Record payment
        </SubmitButton>
        <button type="button" className={btn("ghost", "sm")} onClick={() => setOpen(false)}>
          Cancel
        </button>
      </div>
    </ActionForm>
  );
}
