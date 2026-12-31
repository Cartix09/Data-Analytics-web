"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import { useFieldError } from "../client";
import { FieldRow, inputCls } from "../ui";

const CURRENCIES = ["AZN", "USD", "EUR", "PLN", "GBP"];

/**
 * "Record the payment" inside an enrolment form: a payment received
 * outside the site (bank transfer, card terminal, cash). Off by default;
 * when on, the payment is saved with the enrolment and marks it paid.
 */
export function PaymentFields({ defaultAmount = "", defaultCurrency = "AZN", defaultOn = false }: { defaultAmount?: string; defaultCurrency?: string; defaultOn?: boolean }) {
  const [on, setOn] = useState(defaultOn);
  const today = new Date().toISOString().slice(0, 10);
  const amountError = useFieldError("amount");
  const currencyError = useFieldError("currency");
  const dateError = useFieldError("paid_on");
  return (
    <fieldset className="rounded-lg border border-line p-3.5">
      <label className="flex items-start gap-2.5 text-[14px]">
        <input type="checkbox" name="record_payment" checked={on} onChange={(e) => setOn(e.target.checked)} className="mt-0.5 accent-[#0b6f80]" />
        <span>
          Record the payment
          <span className="block text-[12.5px] text-fg-subtle">Money received outside the site. Saved under Payments and marks the enrolment paid.</span>
        </span>
      </label>
      {on ? (
        <div className="mt-3.5 grid gap-3.5 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
          <FieldRow label="Amount" htmlFor="pay-amount" required error={amountError}>
            <div className="flex gap-2">
              <input id="pay-amount" name="amount" inputMode="decimal" defaultValue={defaultAmount} placeholder="200" className={cn(inputCls, "min-w-0")} aria-invalid={!!amountError || undefined} />
              <label htmlFor="pay-currency" className="sr-only">
                Currency
              </label>
              <select id="pay-currency" name="currency" defaultValue={CURRENCIES.includes(defaultCurrency) ? defaultCurrency : "AZN"} className={cn(inputCls, "h-10 w-24")} aria-invalid={!!currencyError || undefined}>
                {CURRENCIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
          </FieldRow>
          <FieldRow label="Received on" htmlFor="pay-date" required error={dateError}>
            <input id="pay-date" name="paid_on" type="date" defaultValue={today} max={today} className={cn(inputCls, "h-10")} aria-invalid={!!dateError || undefined} />
          </FieldRow>
          <FieldRow label="How it was paid" htmlFor="pay-method" help="Optional, for example bank transfer or card.">
            <input id="pay-method" name="method" maxLength={60} className={inputCls} />
          </FieldRow>
          <FieldRow label="Reference" htmlFor="pay-ref" help="Optional: the transfer or receipt number.">
            <input id="pay-ref" name="reference" maxLength={120} className={inputCls} />
          </FieldRow>
        </div>
      ) : null}
    </fieldset>
  );
}
