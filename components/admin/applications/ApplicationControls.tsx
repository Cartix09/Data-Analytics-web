"use client";

import { useState, useTransition } from "react";
import Link from "@/components/ui/DynamicLink";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { convertApplication, setApplicationStage } from "@/app/admin/actions/applications";
import { STAGES, STAGE_LABELS, type Stage } from "@/lib/applications";
import { ActionForm, CopyButton, SubmitButton, useFieldError } from "../client";
import { useToast } from "../toast";
import { Badge, FieldRow, inputCls } from "../ui";
import { PaymentFields } from "../students/PaymentFields";
import { cn } from "@/lib/cn";

export function StageSelect({ id, stage, enrolled }: { id: string; stage: Stage; enrolled: boolean }) {
  const toast = useToast();
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <label className="block">
      <span className="mb-1.5 flex items-center gap-2 text-[13.5px] font-medium">
        Stage {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin text-fg-subtle" aria-hidden /> : null}
      </span>
      <select
        value={stage}
        disabled={pending}
        onChange={(e) =>
          start(async () => {
            const r = await setApplicationStage(id, e.target.value as Stage);
            if (!r.ok) toast("error", r.error);
            else {
              if (r.message) toast("success", r.message);
              router.refresh();
            }
          })
        }
        className={cn(inputCls, "h-10")}
      >
        {STAGES.map((s) => (
          <option key={s} value={s} disabled={s === "enrolled" && !enrolled}>
            {STAGE_LABELS[s]}
            {s === "enrolled" && !enrolled ? " (use Convert to student)" : ""}
          </option>
        ))}
      </select>
    </label>
  );
}

const PAYMENT_OPTIONS = [
  { value: "not_recorded", label: "Not recorded" },
  { value: "pending", label: "Pending" },
  { value: "paid", label: "Paid" },
  { value: "complimentary", label: "Complimentary (free)" },
];

export interface ConvertProps {
  id: string;
  courseId: string | null;
  courses: { id: string; title: string; status: string }[];
  modules: { id: string; title: string; status: string }[];
  existingStudent: { id: string; name: string } | null;
  existingEnrollment: { status: string; fullAccess: boolean } | null;
  blocked: string | null;
  /** What the applicant asked for (bootcamp campaign): access and payment label to start from. */
  preselect?: { full: boolean; moduleIds: string[]; paymentStatus?: string };
  /** The payment part: shown to those who may record payments, prefilled with the price the page showed. */
  payment?: { amount: string; currency: string } | null;
}

/**
 * Creates (or reuses) the student account and enrollment. Modules are
 * listed for the application's course; for another course, access is
 * chosen afterwards on the student's page.
 */
export function ConvertForm({ id, courseId, courses, modules, existingStudent, existingEnrollment, blocked, preselect, payment }: ConvertProps) {
  const router = useRouter();
  const [course, setCourse] = useState(courseId ?? "");
  const [full, setFull] = useState(preselect?.full ?? false);
  const [done, setDone] = useState<{ userId: string; devUrl?: string } | null>(null);
  const sameCourse = course === courseId;

  if (blocked) return <p className="text-[13.5px] text-fg-muted">{blocked}</p>;
  if (done)
    return (
      <div className="space-y-3 text-[13.5px]">
        {done.devUrl ? (
          <div className="rounded-lg border border-warning/40 bg-warning/5 p-3">
            <p className="font-medium">Local development: email is not set up, so nothing was sent.</p>
            <p className="mt-1 break-all font-mono text-[12px] text-fg-muted">{done.devUrl}</p>
            <div className="mt-2">
              <CopyButton text={done.devUrl} label="Copy link" />
            </div>
          </div>
        ) : null}
        <Link href={`/admin/students/${done.userId}`} className="font-medium text-accent-ink underline-offset-4 hover:underline">
          Open the student
        </Link>
      </div>
    );

  return (
    <ActionForm
      action={(fd) => convertApplication(id, fd)}
      className="space-y-4"
      onSuccess={(r) => {
        const d = (r.ok ? r.data : undefined) as { userId: string; devUrl?: string } | undefined;
        if (d) setDone(d);
        router.refresh();
      }}
    >
      {existingStudent ? (
        <p className="rounded-md border border-accent/30 bg-accent-wash px-3 py-2.5 text-[13px] text-accent-ink">
          A student account with this email already exists ({existingStudent.name || "no name"}). It will be reused, not duplicated.
          {existingEnrollment && sameCourse ? ` They are already enrolled in this course (${existingEnrollment.status}); the access below is added to it.` : ""}
        </p>
      ) : null}
      <CourseField value={course} onChange={setCourse} courses={courses} />
      <label className="flex items-start gap-2.5 text-[14px]">
        <input type="checkbox" name="full_access" checked={full || !!(existingEnrollment?.fullAccess && sameCourse)} disabled={!!(existingEnrollment?.fullAccess && sameCourse)} onChange={(e) => setFull(e.target.checked)} className="mt-0.5 accent-[#0b6f80]" />
        <span>
          Full course access
          <span className="block text-[12.5px] text-fg-subtle">Every published module, including modules added later.</span>
        </span>
      </label>
      {sameCourse && !full && modules.length ? (
        <fieldset>
          <legend className="mb-2 text-[13.5px] font-medium">Or choose modules</legend>
          <ul className="space-y-1.5">
            {modules.map((m, i) => (
              <li key={m.id}>
                <label className="flex items-start gap-2.5 rounded-md border border-line px-3 py-2 text-[13.5px] hover:border-line-strong">
                  <input type="checkbox" name="module" value={m.id} defaultChecked={preselect?.moduleIds.includes(m.id)} className="mt-0.5 accent-[#0b6f80]" />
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
        </fieldset>
      ) : !full && course ? (
        <p className="text-[12.5px] text-fg-subtle">You can choose individual modules on the student&apos;s page afterwards.</p>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
        <FieldRow label="Payment" htmlFor="convert-payment" help="A label for your records. It does not change access.">
          <select id="convert-payment" name="payment_status" defaultValue={preselect?.paymentStatus ?? "not_recorded"} className={cn(inputCls, "h-10")}>
            {PAYMENT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </FieldRow>
        <FieldRow label="Access until" htmlFor="convert-expires" help="Optional. Leave empty for no end date.">
          <input id="convert-expires" name="expires_on" type="date" className={cn(inputCls, "h-10")} />
        </FieldRow>
      </div>
      {payment && sameCourse ? <PaymentFields defaultAmount={payment.amount} defaultCurrency={payment.currency} /> : null}
      <label className="flex items-start gap-2.5 text-[14px]">
        <input type="checkbox" name="invite" defaultChecked={!existingStudent} className="mt-0.5 accent-[#0b6f80]" />
        <span>
          Email a sign-in invitation
          <span className="block text-[12.5px] text-fg-subtle">A one-time link to the learning portal, valid for 7 days.</span>
        </span>
      </label>
      <SubmitButton pendingLabel="Converting...">{existingStudent ? "Enroll the existing student" : "Create student and enroll"}</SubmitButton>
    </ActionForm>
  );
}

/** Inside the form, so it can show the server's field error. */
function CourseField({ value, onChange, courses }: { value: string; onChange: (v: string) => void; courses: ConvertProps["courses"] }) {
  const error = useFieldError("course_id");
  return (
    <FieldRow label="Course" htmlFor="convert-course" required>
      <select id="convert-course" name="course_id" value={value} onChange={(e) => onChange(e.target.value)} className={cn(inputCls, "h-10")} aria-invalid={!!error || undefined}>
        <option value="">Choose a course</option>
        {courses.map((c) => (
          <option key={c.id} value={c.id}>
            {c.title}
            {c.status !== "published" ? " (not published)" : ""}
          </option>
        ))}
      </select>
      {error ? <p className="mt-1.5 text-[13px] text-danger">{error}</p> : null}
    </FieldRow>
  );
}
