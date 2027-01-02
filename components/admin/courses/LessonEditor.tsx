"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, FileDown, Link2, Loader2, Lock, Trash2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { lessonDef } from "@/lib/cms/course-schema";
import { validateSection } from "@/lib/cms/validate";
import { addLessonFile, addLessonLink, moveResource, removeResource, renameResource, saveLesson } from "@/app/admin/actions/courses";
import { setLessonPreview, setResourceSolution } from "@/app/admin/actions/learning";
import type { ExerciseData, QuizData } from "@/lib/quiz";
import { CaptionsCard } from "./CaptionsCard";
import { ExerciseSolution, QuizBuilder } from "./LessonActivity";
import { LanguageSwitch, SchemaForm, type LanguageMode } from "../content/SectionEditor";
import { ActionForm, SubmitButton, UnsavedGuard, type ActionResult } from "../client";
import { Uploader } from "../Uploader";
import { VideoSource, type VideoSourceProps } from "./VideoSource";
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
  solution: number;
}

export function LessonEditor({
  lesson,
  initial,
  resources,
  videoSource,
  privateFiles,
  accept,
  activity,
  captions,
}: {
  lesson: { id: string; slug: string; type: string; minutes: number | null; videoUrl: string | null; updatedAt: number; activity: "quiz" | "exercise" | null; preview: boolean; published: boolean };
  /** The saved questions of a quiz, or the solution of an exercise. */
  activity: { quiz: QuizData | null; exercise: ExerciseData | null };
  captions: { list: { id: string; lang: "en" | "az"; filename: string; size: number }[]; files: { id: string; filename: string; size: number }[]; applies: boolean };
  initial: Record<string, unknown>;
  resources: Resource[];
  videoSource: VideoSourceProps;
  privateFiles: { id: string; filename: string; size: number }[];
  accept: { files: string };
}) {
  const toast = useToast();
  const router = useRouter();
  const [data, setData] = useState(initial);
  // Quizzes and exercises are written lessons with an activity; the editor shows them as their own types.
  const savedType = lesson.activity ?? lesson.type;
  const [meta, setMeta] = useState({ slug: lesson.slug, type: savedType, minutes: lesson.minutes?.toString() ?? "", videoUrl: lesson.videoUrl ?? "" });
  const [dirty, setDirty] = useState(false);
  const [mode, setMode] = useState<LanguageMode>("both");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  // Saved straight away: shows the new state at once, and the saved one after the refresh.
  const [preview, setPreview] = useSynced(lesson.preview);
  const stamp = useRef(lesson.updatedAt);
  // Only when the content changes, not on every other state change (the language switch, saving).
  const check = useMemo(() => validateSection(lessonDef, data, { dashes: false }), [data]);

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
    <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_22rem]">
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
                  <option value="quiz">Quiz</option>
                  <option value="exercise">Exercise</option>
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
            {meta.type === "external" ? (
              <div className="mt-4">
                <label htmlFor="lesson-url" className="mb-1.5 block text-[13.5px] font-medium">
                  Link to open
                </label>
                <input id="lesson-url" type="url" value={meta.videoUrl} onChange={(e) => setM("videoUrl", e.target.value.trim())} placeholder="https://" className={inputCls} />
                <p className="mt-1.5 text-[12.5px] text-fg-subtle">Opens in a new tab. Use for tools, articles or recordings hosted elsewhere.</p>
              </div>
            ) : meta.type === "video" ? (
              <p className="mt-4 text-[12.5px] text-fg-subtle">Choose the video in the Video panel{dirty ? " (save the lesson first if you just changed its type)" : ""}.</p>
            ) : meta.type === "quiz" || meta.type === "exercise" ? (
              <p className="mt-4 text-[12.5px] text-fg-subtle">
                {meta.type === "quiz" ? "Questions are added below. The lesson text is optional: use it for instructions." : "Write the task in the lesson text below, attach datasets in Materials and add the solution below."}
                {meta.type !== savedType ? " Save the lesson first to add them." : ""}
              </p>
            ) : null}
            <label className="mt-5 flex cursor-pointer items-start gap-2.5 border-t border-line pt-4 text-[13.5px]">
              <input
                type="checkbox"
                checked={preview}
                disabled={pending}
                onChange={(e) => {
                  const next = e.target.checked;
                  setPreview(next);
                  call(async () => {
                    const r = await setLessonPreview(lesson.id, next);
                    if (!r.ok) setPreview(!next);
                    return r;
                  });
                }}
                className="mt-0.5 h-4 w-4 accent-[#0b6f80]"
              />
              <span>
                <span className="font-medium">Free preview</span>
                <span className="block text-[12.5px] text-fg-subtle">Every enrolled student can open this lesson, also students who do not have this module. Saved straight away.</span>
              </span>
            </label>
          </Card>

          <Card title={meta.type === "exercise" ? "Task and instructions" : meta.type === "quiz" ? "Introduction (optional)" : "Text"}>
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

          {savedType === "quiz" && meta.type === "quiz" ? <QuizBuilder lessonId={lesson.id} initial={activity.quiz ?? { passPercent: 70, reveal: "always", questions: [] }} published={lesson.published} /> : null}
          {savedType === "exercise" && meta.type === "exercise" ? <ExerciseSolution lessonId={lesson.id} initial={activity.exercise ?? { solution: { en: "", az: "" } }} /> : null}
        </div>
      </div>

      <aside className="space-y-6 xl:sticky xl:top-24 xl:self-start">
        {meta.type === "video" ? <VideoSource {...videoSource} /> : null}
        {meta.type === "video" && savedType === "video" ? <CaptionsCard lessonId={lesson.id} captions={captions.list} files={captions.files} applies={captions.applies} /> : null}

        <Card title="Materials" description="Files and links students can download or open from this lesson.">
          {resources.length ? (
            <ul className="mb-4 space-y-2">
              {resources.map((r, i) => (
                <ResourceRow key={r.id} r={r} first={i === 0} last={i === resources.length - 1} call={call} exercise={savedType === "exercise"} />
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

/** Local state that follows the saved value whenever the page refreshes. */
function useSynced<T>(saved: T) {
  const [value, setValue] = useState(saved);
  useEffect(() => setValue(saved), [saved]);
  return [value, setValue] as const;
}

function ResourceRow({ r, first, last, call, exercise }: { r: Resource; first: boolean; last: boolean; call: (fn: () => Promise<ActionResult>) => void; exercise: boolean }) {
  const [editing, setEditing] = useState(false);
  const [solution, setSolution] = useSynced(!!r.solution);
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
      <p className="mt-0.5 truncate pl-6 text-[12px] text-fg-subtle">{r.kind === "file" ? `${r.filename ?? ""}${r.size ? `, ${fmtBytes(r.size)}` : ""}` : r.url}</p>
      {exercise || r.solution ? (
        <label className="mt-1.5 flex cursor-pointer items-center gap-2 pl-6 text-[12.5px]">
          <input
            type="checkbox"
            checked={solution}
            onChange={(e) => {
              const next = e.target.checked;
              setSolution(next);
              call(async () => {
                const res = await setResourceSolution(r.id, next);
                if (!res.ok) setSolution(!next);
                return res;
              });
            }}
            className="h-3.5 w-3.5 accent-[#0b6f80]"
          />
          <Lock className="h-3 w-3 text-fg-subtle" aria-hidden />
          Solution file: hidden until the student asks for the solution
        </label>
      ) : null}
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
