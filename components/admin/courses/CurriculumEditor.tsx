"use client";

import Link from "@/components/ui/DynamicLink";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, FileDown, FileText, Link2, ListChecks, Loader2, Pencil, Plus, PlayCircle, PencilRuler, Trash2, Users } from "lucide-react";
import { money, priceInput } from "@/lib/learn-format";
import { cn } from "@/lib/cn";
import { isBootcampCourse, moduleDefFor } from "@/lib/cms/course-schema";
import { createLesson, deleteModule, moveLesson, moveLessonToModule, moveModule, saveModule, setModuleStatus } from "@/app/admin/actions/courses";
import { LanguageSwitch, SchemaForm, type LanguageMode } from "../content/SectionEditor";
import { useToast } from "../toast";
import { ActionButton, ActionForm, SubmitButton, type ActionResult } from "../client";
import { Badge, btn, inputBase, inputCls, statusTone } from "../ui";

export interface CurriculumModule {
  id: string;
  slug: string;
  status: string;
  title: string;
  grants: number;
  content: Record<string, unknown>;
  /** Opens on this day (YYYY-MM-DD); null: when published. */
  releaseOn: string | null;
  free: boolean;
  priceMinor: number | null;
  lessons: { id: string; slug: string; status: string; title: string; type: string; minutes: number | null; hasVideo: boolean; resources: number; preview: boolean }[];
}

const TYPE_ICON: Record<string, ReactNode> = {
  video: <PlayCircle className="h-4 w-4" aria-hidden />,
  text: <FileText className="h-4 w-4" aria-hidden />,
  download: <FileDown className="h-4 w-4" aria-hidden />,
  external: <Link2 className="h-4 w-4" aria-hidden />,
  quiz: <ListChecks className="h-4 w-4" aria-hidden />,
  exercise: <PencilRuler className="h-4 w-4" aria-hidden />,
};
const TYPE_LABEL: Record<string, string> = { video: "Video", text: "Written", download: "Download", external: "External link", quiz: "Quiz", exercise: "Exercise" };
const today = () => new Date().toISOString().slice(0, 10);
const dateLabel = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export function CurriculumEditor({ courseId, courseSlug, currency, modules }: { courseId: string; courseSlug: string; currency: string; modules: CurriculumModule[] }) {
  const toast = useToast();
  const router = useRouter();
  const [pending, start] = useTransition();
  const call = (fn: () => Promise<ActionResult>) =>
    start(async () => {
      const r = await fn();
      if (!r.ok) toast("error", r.error);
      else {
        if (r.message) toast("success", r.message);
        router.refresh();
      }
    });

  const bootcamp = isBootcampCourse(courseSlug);
  // The number each module has on /bootcamp: shown modules that are not archived, from 0.
  const pageNumber = new Map<string, number>();
  if (bootcamp)
    modules
      .filter((m) => m.status !== "archived" && (m.content.campaign as { show?: boolean } | undefined)?.show !== false)
      .forEach((m, n) => pageNumber.set(m.id, n));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-[14px] text-fg-muted">
          Students see published modules they have access to, and the published lessons inside them.{" "}
          {bootcamp
            ? "The bootcamp page (/bootcamp) lists every module marked to show there, published or not, so you can announce a module before its lessons are ready. Archive a module to remove it."
            : "The public course page lists published modules as the curriculum."}
        </p>
        <ModuleDialog courseId={courseId} courseSlug={courseSlug} currency={currency} trigger={(open) => <button type="button" className={btn("primary", "sm")} onClick={open}><Plus className="h-3.5 w-3.5" aria-hidden /> Add module</button>} />
      </div>
      {!modules.length ? (
        <div className="rounded-xl border border-dashed border-line-strong bg-white px-6 py-12 text-center">
          <p className="text-[15px] font-semibold">No modules yet.</p>
          <p className="mt-1 text-[14px] text-fg-muted">Add the first module, then add lessons to it.</p>
        </div>
      ) : null}
      {modules.map((m, i) => (
        <section key={m.id} className={cn("rounded-xl border bg-white", m.status === "archived" ? "border-dashed border-line-strong opacity-75" : "border-line")}>
          <header className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3 sm:px-5">
            <span className="tabular font-mono text-[12.5px] text-accent-ink">{String(i + 1).padStart(2, "0")}</span>
            <div className="min-w-0 flex-1">
              <h3 className="truncate text-[15px] font-semibold">{m.title}</h3>
              {bootcamp ? (
                <p className="mt-1 flex flex-wrap gap-1.5">
                  {pageNumber.has(m.id) ? <Badge tone="accent">On /bootcamp as Module {pageNumber.get(m.id)}</Badge> : <Badge>Not on /bootcamp</Badge>}
                  {(m.content.campaign as { free?: boolean } | undefined)?.free ? <Badge tone="success">Marked free on /bootcamp</Badge> : null}
                </p>
              ) : null}
              {m.free || (m.releaseOn && m.releaseOn > today()) || m.priceMinor !== null ? (
                <p className="mt-1 flex flex-wrap gap-1.5">
                  {m.free ? <Badge tone="success">Free for enrolled students</Badge> : null}
                  {m.releaseOn && m.releaseOn > today() ? <Badge tone="info">Opens {dateLabel(m.releaseOn)}</Badge> : null}
                  {m.priceMinor !== null ? <Badge>{money(m.priceMinor, currency)}</Badge> : null}
                </p>
              ) : null}
              <p className="text-[12.5px] text-fg-subtle">
                {m.lessons.length} {m.lessons.length === 1 ? "lesson" : "lessons"}
                {m.grants ? (
                  <span className="ml-2 inline-flex items-center gap-1">
                    <Users className="h-3 w-3" aria-hidden /> {m.grants} with access
                  </span>
                ) : null}
              </p>
            </div>
            <div className="flex items-center">
              <IconBtn label="Move module up" disabled={i === 0 || pending} onClick={() => call(() => moveModule(m.id, -1))}>
                <ArrowUp className="h-3.5 w-3.5" />
              </IconBtn>
              <IconBtn label="Move module down" disabled={i === modules.length - 1 || pending} onClick={() => call(() => moveModule(m.id, 1))}>
                <ArrowDown className="h-3.5 w-3.5" />
              </IconBtn>
              <ModuleDialog courseId={courseId} courseSlug={courseSlug} currency={currency} module={m} trigger={(open) => <IconBtn label="Edit module" onClick={open}><Pencil className="h-3.5 w-3.5" /></IconBtn>} />
            </div>
            <select
              aria-label={`Status of ${m.title}`}
              value={m.status}
              disabled={pending}
              onChange={(e) => call(() => setModuleStatus(m.id, e.target.value as "draft" | "published" | "archived"))}
              className={cn(inputBase, "h-8 w-auto px-2 text-[13px]")}
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </select>
          </header>
          <ol className="divide-y divide-line">
            {m.lessons.map((l, j) => (
              <li key={l.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5 sm:px-5">
                <span className="text-fg-subtle">{TYPE_ICON[l.type]}</span>
                <Link href={`/admin/courses/${courseId}/lessons/${l.id}`} prefetch={false} className="min-w-0 flex-1 truncate text-[14px] font-medium hover:underline underline-offset-4">
                  {l.title}
                </Link>
                <span className="hidden text-[12.5px] text-fg-subtle sm:inline">
                  {[TYPE_LABEL[l.type], l.minutes ? `${l.minutes} min` : "", l.resources ? `${l.resources} ${l.resources === 1 ? "file" : "files"}` : ""].filter(Boolean).join(", ")}
                </span>
                {l.preview ? <Badge tone="accent">Free preview</Badge> : null}
                <Badge tone={statusTone(l.status)}>{l.status === "published" ? "Published" : l.status === "archived" ? "Archived" : "Draft"}</Badge>
                <div className="flex items-center">
                  <IconBtn label="Move lesson up" disabled={j === 0 || pending} onClick={() => call(() => moveLesson(l.id, -1))}>
                    <ArrowUp className="h-3.5 w-3.5" />
                  </IconBtn>
                  <IconBtn label="Move lesson down" disabled={j === m.lessons.length - 1 || pending} onClick={() => call(() => moveLesson(l.id, 1))}>
                    <ArrowDown className="h-3.5 w-3.5" />
                  </IconBtn>
                  {modules.length > 1 ? <MoveToModule label={`Move ${l.title} to another module`} modules={modules} current={m.id} disabled={pending} onMove={(to) => call(() => moveLessonToModule(l.id, to))} /> : null}
                </div>
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-3 sm:px-5">
            <NewLesson moduleId={m.id} />
            <div className="flex items-center gap-2">
              <Link href={`/learn/${courseSlug}/${m.slug}`} target="_blank" className={btn("ghost", "sm")}>
                Preview in portal
              </Link>
              {!m.lessons.length && !m.grants ? (
                <ActionButton action={() => deleteModule(m.id)} variant="ghost" confirm={{ title: `Delete "${m.title}"?`, body: "The empty module is removed permanently.", confirmLabel: "Delete module", danger: true }}>
                  <Trash2 className="h-3.5 w-3.5" aria-hidden /> Delete
                </ActionButton>
              ) : null}
            </div>
          </div>
        </section>
      ))}
    </div>
  );
}

/**
 * The list of other modules is added when the select is first pressed or
 * focused, not for every lesson up front: a course with hundreds of
 * lessons would otherwise render thousands of options.
 */
function MoveToModule({ label, modules, current, disabled, onMove }: { label: string; modules: CurriculumModule[]; current: string; disabled: boolean; onMove: (moduleId: string) => void }) {
  const [armed, setArmed] = useState(false);
  const arm = () => setArmed(true);
  return (
    <select
      aria-label={label}
      value=""
      disabled={disabled}
      onFocus={arm}
      onPointerDown={arm}
      onMouseDown={arm}
      onTouchStart={arm}
      onKeyDown={arm}
      onChange={(e) => e.target.value && onMove(e.target.value)}
      className={cn(inputBase, "ml-1 h-8 w-32 px-2 text-[12.5px]")}
    >
      <option value="">Move to...</option>
      {armed
        ? modules
            .filter((x) => x.id !== current)
            .map((x) => (
              <option key={x.id} value={x.id}>
                {x.title}
              </option>
            ))
        : null}
    </select>
  );
}

function IconBtn({ label, onClick, children, disabled }: { label: string; onClick: () => void; children: ReactNode; disabled?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} title={label} aria-label={label} className="inline-flex h-8 w-8 items-center justify-center rounded-md text-fg-muted hover:bg-paper-2 hover:text-fg disabled:opacity-30">
      {children}
    </button>
  );
}

function NewLesson({ moduleId }: { moduleId: string }) {
  const [open, setOpen] = useState(false);
  if (!open)
    return (
      <button type="button" className={btn("secondary", "sm")} onClick={() => setOpen(true)}>
        <Plus className="h-3.5 w-3.5" aria-hidden /> Add lesson
      </button>
    );
  return (
    <ActionForm action={(fd) => createLesson(moduleId, fd)} className="flex flex-wrap items-center gap-2" guard={false}>
      <input name="title" required placeholder="Lesson title (English)" className={cn(inputBase, "h-8 w-56 px-3 text-[13.5px]")} autoFocus aria-label="Lesson title" />
      <select name="type" defaultValue="video" className={cn(inputBase, "h-8 w-auto px-2 text-[13px]")} aria-label="Lesson type">
        <option value="video">Video</option>
        <option value="text">Written</option>
        <option value="quiz">Quiz</option>
        <option value="exercise">Exercise</option>
        <option value="download">Download</option>
        <option value="external">External link</option>
      </select>
      <SubmitButton size="sm" pendingLabel="Adding...">
        Add and edit
      </SubmitButton>
      <button type="button" className={btn("ghost", "sm")} onClick={() => setOpen(false)}>
        Cancel
      </button>
    </ActionForm>
  );
}

const BLANK_CAMPAIGN = { show: true, free: false, length: { en: "", az: "" }, hours: null, text: { en: "", az: "" }, project: { en: "", az: "" } };

function ModuleDialog({ courseId, courseSlug, currency, module, trigger }: { courseId: string; courseSlug: string; currency: string; module?: CurriculumModule; trigger: (open: () => void) => ReactNode }) {
  const def = moduleDefFor(courseSlug);
  const ref = useRef<HTMLDialogElement>(null);
  const toast = useToast();
  const router = useRouter();
  const initialData = (): Record<string, unknown> =>
    module?.content ?? { title: { en: "", az: "" }, summary: { en: "", az: "" }, goals: { en: [], az: [] }, deliverable: { en: "", az: "" }, ...(isBootcampCourse(courseSlug) ? { campaign: BLANK_CAMPAIGN } : {}) };
  const initialAccess = () => ({ releaseOn: module?.releaseOn ?? "", free: module?.free ?? false, price: priceInput(module?.priceMinor ?? null) });
  const [data, setData] = useState<Record<string, unknown>>(initialData);
  const [slug, setSlug] = useState(module?.slug ?? "");
  const [access, setAccess] = useState(initialAccess);
  // Bumped on every open, so the form starts from the saved module (or blank) and never from the last one added.
  const [round, setRound] = useState(0);
  const fid = module?.id ?? "new";
  const [mode, setMode] = useState<LanguageMode>("both");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const open = () => {
    setData(initialData());
    setSlug(module?.slug ?? "");
    setAccess(initialAccess());
    setErrors({});
    setRound((n) => n + 1);
  };
  // Shown only once the fresh form has rendered, so nothing typed straight away is reset.
  useEffect(() => {
    if (round > 0) ref.current?.showModal();
  }, [round]);
  return (
    <>
      {trigger(open)}
      <dialog ref={ref} className="admin-dialog m-auto w-[min(48rem,calc(100vw-2rem))] rounded-xl border border-line bg-white p-0 text-fg shadow-lift" aria-label={module ? "Edit module" : "Add module"}>
        {/* The form is built when the dialog first opens, not for every module on the page. */}
        {round > 0 ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
              <h2 className="text-[15.5px] font-semibold">{module ? "Edit module" : "Add module"}</h2>
              <LanguageSwitch mode={mode} onChange={setMode} />
            </div>
            <div className="max-h-[65vh] space-y-5 overflow-y-auto p-5">
              <SchemaForm key={round} fields={def.fields} data={data} onChange={setData} mode={mode} images={[]} errors={errors} />
              <fieldset className="rounded-lg border border-line p-4">
                <legend className="px-1 text-[14px] font-semibold">Access</legend>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor={`release-${fid}`} className="mb-1.5 block text-[13.5px] font-medium">
                      Opens on (optional)
                    </label>
                    <input id={`release-${fid}`} type="date" value={access.releaseOn} onChange={(e) => setAccess((a) => ({ ...a, releaseOn: e.target.value }))} className={inputCls} />
                    <p className="mt-1 text-[12.5px] text-fg-subtle">Students see the date and the lesson titles until then. Leave empty to open when published.</p>
                  </div>
                  <div>
                    <label htmlFor={`price-${fid}`} className="mb-1.5 block text-[13.5px] font-medium">
                      Price for this module (optional)
                    </label>
                    <div className="flex items-center gap-2">
                      <input id={`price-${fid}`} inputMode="decimal" value={access.price} onChange={(e) => setAccess((a) => ({ ...a, price: e.target.value.replace(/[^\d.,]/g, "") }))} className={cn(inputBase, "block px-3 py-2 text-[14.5px] w-32")} />
                      <span className="text-[14px] text-fg-muted">{currency}</span>
                    </div>
                    <p className="mt-1 text-[12.5px] text-fg-subtle">Shown to students who do not have the module, beside Ask about access. No payment is taken on the website.</p>
                  </div>
                </div>
                <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-[13.5px]">
                  <input type="checkbox" checked={access.free} onChange={(e) => setAccess((a) => ({ ...a, free: e.target.checked }))} className="mt-0.5 h-4 w-4 accent-[#0b6f80]" />
                  <span>
                    <span className="font-medium">Free for every enrolled student</span>
                    <span className="block text-[12.5px] text-fg-subtle">Anyone enrolled in this course can open it, whatever modules they were given.</span>
                  </span>
                </label>
              </fieldset>
              {module ? (
                <div>
                  <label htmlFor={`slug-${module.id}`} className="mb-1.5 block text-[13.5px] font-medium">
                    Web address in the portal
                  </label>
                  <input id={`slug-${module.id}`} value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase())} className={inputCls} />
                </div>
              ) : null}
            </div>
            <div className="flex justify-end gap-2 border-t border-line bg-paper/60 px-5 py-3">
              <button type="button" className={btn("secondary")} onClick={() => ref.current?.close()}>
                Cancel
              </button>
              <button
                type="button"
                className={btn("primary")}
                disabled={pending}
                onClick={() =>
                  start(async () => {
                    const r = await saveModule(courseId, module?.id ?? null, JSON.stringify(data), slug, access);
                    if (!r.ok) {
                      setErrors(r.fields ?? {});
                      return toast("error", r.error);
                    }
                    setErrors({});
                    ref.current?.close();
                    toast("success", r.message ?? "Saved.");
                    router.refresh();
                  })
                }
              >
                {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
                {module ? "Save module" : "Add module"}
              </button>
            </div>
          </>
        ) : null}
      </dialog>
    </>
  );
}
