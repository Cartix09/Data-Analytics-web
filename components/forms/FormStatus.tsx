import { CircleCheck, TriangleAlert } from "lucide-react";
import type { Dictionary } from "@/content/i18n/en";
import type { SubmitState } from "./useFormSubmit";

export function FormError({ state, errors, email }: { state: SubmitState; errors: Dictionary["forms"]["errors"]; email: string }) {
  if (state.status !== "error") return null;
  return (
    <div role="alert" className="flex items-start gap-2.5 rounded-md border border-danger/25 bg-danger/[0.06] px-3.5 py-3 text-[14px] text-[#9b2c25]">
      <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <p>
        {errors[state.error]}{" "}
        {state.error !== "rateLimited" ? (
          <a href={`mailto:${email}`} className="font-medium underline underline-offset-2">
            {email}
          </a>
        ) : null}
      </p>
    </div>
  );
}

export function FormSuccess({ title, body, email }: { title: string; body: string; email?: string }) {
  return (
    <div role="status" className="flex flex-col items-start gap-3 py-4">
      <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-accent-wash text-accent-ink">
        <CircleCheck className="h-5 w-5" aria-hidden />
      </span>
      <p className="text-title font-semibold">{title}</p>
      <p className="text-[15px] leading-relaxed text-fg-muted">
        {body}{" "}
        {email ? (
          <a href={`mailto:${email}`} className="font-medium text-accent-ink underline-offset-2 hover:underline">
            {email}
          </a>
        ) : null}
      </p>
    </div>
  );
}

/** Off-screen field that only bots fill in. */
export function Honeypot({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
      <label>
        Website
        <input tabIndex={-1} autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} name="website" />
      </label>
    </div>
  );
}
