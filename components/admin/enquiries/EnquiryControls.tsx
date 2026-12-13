"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { assignEnquiry, setEnquiryStatus } from "@/app/admin/actions/enquiries";
import { useToast } from "../toast";
import { inputCls } from "../ui";
import { cn } from "@/lib/cn";
import type { EnquiryStatus } from "@/lib/server/enquiries";

function useRun() {
  const toast = useToast();
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<{ ok: boolean; error?: string; message?: string }>) =>
    start(async () => {
      const r = await fn();
      if (!r.ok) toast("error", r.error ?? "Not saved.");
      else {
        if (r.message) toast("success", r.message);
        router.refresh();
      }
    });
  return { pending, run };
}

export function StatusSelect({ id, status, options }: { id: string; status: EnquiryStatus; options: { value: EnquiryStatus; label: string }[] }) {
  const { pending, run } = useRun();
  return (
    <label className="block">
      <span className="mb-1.5 flex items-center gap-2 text-[13.5px] font-medium">
        Status {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin text-fg-subtle" aria-hidden /> : null}
      </span>
      <select value={status} disabled={pending} onChange={(e) => run(() => setEnquiryStatus(id, e.target.value as EnquiryStatus))} className={cn(inputCls, "h-10")}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function AssignSelect({ id, assigned, options }: { id: string; assigned: string | null; options: { value: string; label: string }[] }) {
  const { pending, run } = useRun();
  return (
    <label className="block">
      <span className="mb-1.5 flex items-center gap-2 text-[13.5px] font-medium">
        Assigned to {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin text-fg-subtle" aria-hidden /> : null}
      </span>
      <select value={assigned ?? ""} disabled={pending} onChange={(e) => run(() => assignEnquiry(id, e.target.value))} className={cn(inputCls, "h-10")}>
        <option value="">Nobody</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
