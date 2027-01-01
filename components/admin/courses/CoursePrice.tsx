"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { saveCoursePrice } from "@/app/admin/actions/learning";
import { CURRENCIES, priceInput } from "@/lib/learn-format";
import { cn } from "@/lib/cn";
import { useToast } from "../toast";
import { btn, Card, inputBase } from "../ui";

/** The full-course price shown to students beside modules they do not have. Information only. */
export function CoursePrice({ courseId, priceMinor, currency }: { courseId: string; priceMinor: number | null; currency: string }) {
  const toast = useToast();
  const router = useRouter();
  const [price, setPrice] = useState(priceInput(priceMinor));
  const [cur, setCur] = useState(currency || "AZN");
  const [pending, start] = useTransition();
  const dirty = price !== priceInput(priceMinor) || cur !== (currency || "AZN");
  return (
    <Card title="Price in the learning portal" description="Students who do not have every module see this price, with module prices and an Ask about access button. The website takes no payment: you enroll students after they pay.">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="course-price" className="mb-1.5 block text-[13.5px] font-medium">
            Full course
          </label>
          <input id="course-price" inputMode="decimal" value={price} placeholder="Not shown" onChange={(e) => setPrice(e.target.value.replace(/[^\d.,]/g, ""))} className={cn(inputBase, "block px-3 py-2 text-[14.5px] w-36")} />
        </div>
        <div>
          <label htmlFor="course-currency" className="mb-1.5 block text-[13.5px] font-medium">
            Currency
          </label>
          <select id="course-currency" value={cur} onChange={(e) => setCur(e.target.value)} className={cn(inputBase, "block px-3 py-2 text-[14.5px] h-10 w-28")}>
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          className={btn("primary", "sm")}
          disabled={pending || !dirty}
          onClick={() =>
            start(async () => {
              const r = await saveCoursePrice(courseId, price, cur);
              if (!r.ok) return toast("error", r.error);
              toast("success", r.message ?? "Saved.");
              router.refresh();
            })
          }
        >
          {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : null}
          Save price
        </button>
      </div>
      <p className="mt-2 text-[12.5px] text-fg-subtle">Module prices are set in each module (Modules and lessons, Edit module). Leave empty to show no price.</p>
    </Card>
  );
}
