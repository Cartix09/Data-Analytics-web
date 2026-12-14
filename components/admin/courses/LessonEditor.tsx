"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, ExternalLink, FileDown, Link2, Loader2, Trash2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { lessonDef } from "@/lib/cms/course-schema";
import { validateSection } from "@/lib/cms/validate";
import { addLessonFile, addLessonLink, moveResource, removeResource, renameResource, saveLesson, setLessonVideo } from "@/app/admin/actions/courses";
import { LanguageSwitch, SchemaForm, type LanguageMode } from "../content/SectionEditor";
import { ActionButton, ActionForm, SubmitButton, UnsavedGuard, type ActionResult } from "../client";
import { Uploader } from "../Uploader";
import { useToast } from "../toast";
import { Badge, btn, Card, fmtBytes, inputBase, inputCls } from "../ui";

interface Resource {
  id: string;
  kind: "file" | "link";
  title_en: string;
  title_az: string | null;
  url: string | null;
  media_id: string | null;
  filename: string | null;
  size: number | null;
}

export function LessonEditor({
  lesson,
  initial,
  resources,
  video,
  privateVideos,
  privateFiles,
  accept,
}: {
  lesson: { id: string; slug: string; type: string; minutes: number | null; videoUrl: string | null; updatedAt: number };
  initial: Record<string, unknown>;
  resources: Resource[];
  video: { id: string; filename: string; size: number } | null;
  privateVideos: { id: string; filename: string; size: number }[];
  privateFiles: { id: string; filename: string; size: number }[];
  accept: { video: string; files: string };
}) {
  const toast = useToast();
  const router = useRouter();
  const [data, setData] = useState(initial);
  const [meta, setMeta] = useState({ slug: lesson.slug, type: lesson.type, minutes: lesson.minutes?.toString() ?? "", videoUrl: lesson.videoUrl ?? "" });
  const [dirty, setDirty] = useState(false);
  const [mode, setMode] = useState<LanguageMode>("both");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const stamp = useRef(lesson.updatedAt);
  const check = validateSection(lessonDef, data, { dashes: false });

  const call = (fn: () => Promise<ActionResult>) =>
    start(async () => {
      const r = await fn();
      if (!r.ok) toast("error", r.error);
      else {
        if (r.message) toast("success", r.message);
        router.refresh();
      }
    });

  const save = () =>
    start(async () => {
      const r = await saveLesson(lesson.id, JSON.stringify(data), meta, stamp.current);
      if (!r.ok) {
        setErrors(r.fields ?? {});
        return toast("error", r.error);
      }
      stamp.current = r.data?.savedAt ?? Date.now();
      setErrors({});
      setDirty(false);
      toast("success", r.message ?? "Saved.");
      router.refresh();
    });

  const setM = (k: keyof typeof meta, v: string) => {
    setMeta((m) => ({ ...m, [k]: v }));
    setDirty(true);
  };

  return (
    <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <div>
        <UnsavedGuard dirty={dirty} />
        <div className="sticky top-14 z-20 -mx-4 mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-line bg-paper/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:top-0 lg:-mx-10 lg:px-10 xl:mr-0">
          <div className="flex flex-wrap items-center gap-2">
            <LanguageSwitch mode={mode} onChange={setMode} />
            {check.missingAz.length ? <Badge tone="warning">{check.missingAz.length} without Azerbaijani</Badge> : null}
            {dirty ? <Badge tone="info">Unsaved changes</Badge> : null}
          </div>
          <button type="button" className={btn("primary", "sm")} disabled={pending} onClick={save}>
            {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : null}
            Save lesson
          </button>
        </div>

        <div className="space-y-6">
          <Card title="Lesson settings">
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="lesson-type" className="mb-1.5 block text-[13.5px] font-medium">
                  Type
                </label>
                <select id="lesson-type" value={meta.type} onChange={(e) => setM("type", e.target.value)} className={cn(inputCls, "h-10")}>
                  <option value="video">Video</option>
                  <option value="text">Written lesson</option>
                  <option value="download">Download</option>
                  <option value="external">External link</option>
                </select>
              </div>
              <div>
                <label htmlFor="lesson-minutes" className="mb-1.5 block text-[13.5px] font-medium">
                  Duration (minutes)
                </label>
                <input id="lesson-minutes" inputMode="numeric" value={meta.minutes} onChange={(e) => setM("minutes", e.target.value.replace(/[^\d]/g, ""))} className={inputCls} />
              </div>
              <div>
                <label htmlFor="lesson-slug" className="mb-1.5 block text-[13.5px] font-medium">
                  Web address
                </label>
                <input id="lesson-slug" value={meta.slug} onChange={(e) => setM("slug", e.target.value.toLowerCase())} className={inputCls} />
              </div>
            </div>
            {meta.type === "video" || meta.type === "external" ? (
              <div className="mt-4">
                <label htmlFor="lesson-url" className="mb-1.5 block text-[13.5px] font-medium">
                  {meta.type === "external" ? "Link to open" : "Video link (YouTube, Vimeo, Google Drive, Bunny or Mux)"}
                </label>
                <input id="lesson-url" type="url" value={meta.videoUrl} onChange={(e) => setM("videoUrl", e.target.value.trim())} placeholder="https://" className={inputCls} />
                <p className="mt-1.5 text-[12.5px] text-fg-subtle">
                  {meta.type === "external"
                    ? "Opens in a new tab. Use for tools, articles or recordings hosted elsewhere."
                    : "Optional. An uploaded video below takes priority and is only playable by students with access; a link to another service follows that service's privacy settings."}
                </p>
              </div>
            ) : null}
          </Card>

          <Card title="Text">
            <div className="space-y-5">
              <SchemaForm
                fields={lessonDef.fields}
                data={data}
                mode={mode}
                errors={errors}
                images={[]}
                onChange={(u) => {
                  setData(u);
                  setDirty(true);
                }}
              />
            </div>
          </Card>
        </div>
      </div>

      <aside className="space-y-6 xl:sticky xl:top-24 xl:self-start">
        {meta.type === "video" ? (
          <Card title="Video" description="Stored privately. Only students with access to this module can play it.">
            {video ? (
              <div className="rounded-md border border-line bg-paper/50 p-3">
                <p className="truncate text-[14px] font-medium">{video.filename}</p>
                <p className="text-[12.5px] text-fg-subtle">{fmtBytes(video.size)}</p>
                <div className="mt-3 flex gap-2">
                  <a href={`/api/admin/media/${video.id}`} target="_blank" rel="noopener noreferrer" className={btn("secondary", "sm")}>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden /> Watch
                  </a>
                  <ActionButton action={() => setLessonVideo(lesson.id, null)} variant="ghost" confirm={{ title: "Remove the video from this lesson?", body: "The file stays in the media library and can be attached again.", confirmLabel: "Remove" }}>
                    Remove
                  </ActionButton>
                </div>
              </div>
            ) : (
              <p className="mb-3 text-[13.5px] text-fg-muted">No uploaded video yet.</p>
            )}
            <div className="mt-4">
              <Uploader bucket="private" accept={accept.video} multiple={false} compact label={video ? "Replace with a new upload (MP4 recommended)" : "Upload the lesson video (MP4 recommended)"} onUploaded={(m) => call(() => setLessonVideo(lesson.id, m.id))} />
            </div>
            {privateVideos.length ? (
              <div className="mt-4">
                <label htmlFor="pick-video" className="mb-1.5 block text-[13px] font-medium">
                  Or use a video already in the library
                </label>
                <select id="pick-video" value="" onChange={(e) => e.target.value && call(() => setLessonVideo(lesson.id, e.target.value))} className={cn(inputBase, "block h-9 w-full px-3 text-[13.5px]")}>
                  <option value="">Choose a video...</option>
                  {privateVideos.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.filename} ({fmtBytes(v.size)})
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
          </Card>
        ) : null}

        <Card title="Materials" description="Files and links students can download or open from this lesson.">
          {resources.length ? (
            <ul className="mb-4 space-y-2">
              {resources.map((r, i) => (
                <ResourceRow key={r.id} r={r} first={i === 0} last={i === resources.length - 1} call={call} />
              ))}
            </ul>
          ) : (
            <p className="mb-4 text-[13.5px] text-fg-muted">No materials yet.</p>
          )}
          <Uploader bucket="private" accept={accept.files} compact label="Upload PDF, Excel, Power BI, datasets or ZIP" onUploaded={(m) => call(() => addLessonFile(lesson.id, m.id, m.filename.replace(/\.[^.]+$/, ""), ""))} />
          {privateFiles.length ? (
            <select aria-label="Attach a file already in the library" value="" onChange={(e) => e.target.value && call(() => addLessonFile(lesson.id, e.target.value, privateFiles.find((f) => f.id === e.target.value)?.filename.replace(/\.[^.]+$/, "") ?? "", ""))} className={cn(inputBase, "mt-3 block h-9 w-full px-3 text-[13.5px]")}>
              <option value="">Or attach a file from the library...</option>
              {privateFiles.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.filename} ({fmtBytes(f.size)})
                </option>
              ))}
            </select>
          ) : null}
          <details className="mt-4 rounded-md border border-line">
            <summary className="cursor-pointer px-3 py-2 text-[13.5px] font-medium">Add a link</summary>
            <ActionForm action={(fd) => addLessonLink(lesson.id, fd)} resetOnSuccess guard={false} className="space-y-2 border-t border-line p-3">
              <input name="title_en" placeholder="Title (English)" className={cn(inputBase, "block h-9 w-full px-3 text-[13.5px]")} aria-label="Title in English" required />
              <input name="title_az" placeholder="Title (Azerbaijani)" className={cn(inputBase, "block h-9 w-full px-3 text-[13.5px]")} aria-label="Title in Azerbaijani" />
              <input name="url" type="url" placeholder="https://" className={cn(inputBase, "block h-9 w-full px-3 text-[13.5px]")} aria-label="Link" required />
              <SubmitButton size="sm" pendingLabel="Adding...">
                Add link
              </SubmitButton>
            </ActionForm>
          </details>
        </Card>
      </aside>
    </div>
  );
}

function ResourceRow({ r, first, last, call }: { r: Resource; first: boolean; last: boolean; call: (fn: () => Promise<ActionResult>) => void }) {
  const [editing, setEditing] = useState(false);
  const [en, setEn] = useState(r.title_en);
  const [az, setAz] = useState(r.title_az ?? "");
  return (
    <li className="rounded-md border border-line px-3 py-2">
      <div className="flex items-center gap-2">
        {r.kind === "file" ? <FileDown className="h-4 w-4 shrink-0 text-fg-subtle" aria-hidden /> : <Link2 className="h-4 w-4 shrink-0 text-fg-subtle" aria-hidden />}
        <button type="button" onClick={() => setEditing((e) => !e)} className="min-w-0 flex-1 truncate text-left text-[13.5px] font-medium hover:underline underline-offset-4" title="Rename">
          {r.title_en}
        </button>
        <button type="button" disabled={first} onClick={() => call(() => moveResource(r.id, -1))} className="rounded p-1 text-fg-subtle hover:text-fg disabled:opacity-30" aria-label="Move up">
          <ArrowUp className="h-3.5 w-3.5" />
        </button>
        <button type="button" disabled={last} onClick={() => call(() => moveResource(r.id, 1))} className="rounded p-1 text-fg-subtle hover:text-fg disabled:opacity-30" aria-label="Move down">
          <ArrowDown className="h-3.5 w-3.5" />
        </button>
        <button type="button" onClick={() => window.confirm(`Remove "${r.title_en}" from this lesson?`) && call(() => removeResource(r.id))} className="rounded p-1 text-fg-subtle hover:text-danger" aria-label="Remove">
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
      <p className="mt-0.5 truncate pl-6 text-[12px] text-fg-subtle">{r.kind === "file" ? `${r.filename ?? ""}${r.size ? ` · ${fmtBytes(r.size)}` : ""}` : r.url}</p>
      {editing ? (
        <div className="mt-2 space-y-2 pl-6">
          <input value={en} onChange={(e) => setEn(e.target.value)} className={cn(inputBase, "block h-8 w-full px-2 text-[13px]")} aria-label="Title in English" />
          <input value={az} onChange={(e) => setAz(e.target.value)} placeholder="Azerbaijani title" className={cn(inputBase, "block h-8 w-full px-2 text-[13px]")} aria-label="Title in Azerbaijani" />
          <button type="button" className={btn("secondary", "sm")} onClick={() => (call(() => renameResource(r.id, en, az)), setEditing(false))}>
            Save title
          </button>
        </div>
      ) : null}
    </li>
  );
}
