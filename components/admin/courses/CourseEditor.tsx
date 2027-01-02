"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import type { SectionDef } from "@/lib/cms/schema";
import { validateSection } from "@/lib/cms/validate";
import { saveCourse } from "@/app/admin/actions/courses";
import { LanguageSwitch, SchemaForm, type LanguageMode, type PickerImage } from "../content/SectionEditor";
import { UnsavedGuard } from "../client";
import { useToast } from "../toast";
import { Badge, btn } from "../ui";

export function CourseEditor({ courseId, def, initial, since, images: initialImages }: { courseId: string; def: SectionDef; initial: Record<string, unknown>; since: number; images: PickerImage[] }) {
  const toast = useToast();
  const router = useRouter();
  const [data, setData] = useState(initial);
  const [dirty, setDirty] = useState(false);
  const [mode, setMode] = useState<LanguageMode>("both");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [images, setImages] = useState(initialImages);
  const [pending, start] = useTransition();
  const stamp = useRef(since);
  const check = useMemo(() => validateSection(def, data), [def, data]);

  const save = () =>
    start(async () => {
      const res = await saveCourse(courseId, JSON.stringify(data), stamp.current);
      if (!res.ok) {
        setErrors(res.fields ?? {});
        return toast("error", res.error);
      }
      stamp.current = res.data?.savedAt ?? Date.now();
      setErrors({});
      setDirty(false);
      toast("success", res.message ?? "Saved.");
      router.refresh();
    });

  return (
    <div>
      <UnsavedGuard dirty={dirty} />
      <div className="sticky top-14 z-20 -mx-4 mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-line bg-paper/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:top-0 lg:-mx-10 lg:px-10">
        <div className="flex flex-wrap items-center gap-2">
          <LanguageSwitch mode={mode} onChange={setMode} />
          {check.missingAz.length ? <Badge tone="warning">{check.missingAz.length} without Azerbaijani</Badge> : <Badge tone="success">Fully translated</Badge>}
          {dirty ? <Badge tone="info">Unsaved changes</Badge> : null}
        </div>
        <button type="button" className={btn("primary", "sm")} disabled={pending} onClick={save}>
          {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : null}
          Save course
        </button>
      </div>
      {Object.keys(errors).length ? (
        <div role="alert" className="mb-6 rounded-lg border border-danger/30 bg-danger/5 p-4 text-[14px]">
          <p className="font-medium text-danger">Fix these first:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-fg-muted">
            {Object.entries(errors).slice(0, 10).map(([k, v]) => (
              <li key={k}>
                <span className="text-fg">{check.errors.find((e) => e.path === k)?.label ?? k}:</span> {v}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <div className="space-y-6">
        <SchemaForm
          fields={def.fields}
          data={data}
          mode={mode}
          errors={errors}
          images={images}
          onImageAdded={(img) => setImages((l) => [img, ...l])}
          onChange={(update) => {
            setData(update);
            setDirty(true);
          }}
        />
      </div>
    </div>
  );
}
