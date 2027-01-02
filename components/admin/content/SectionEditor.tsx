"use client";

import { useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, ChevronDown, Copy, Eye, EyeOff, ImagePlus, Loader2, Plus, Trash2, X } from "lucide-react";
import { cn } from "@/lib/cn";
import type { Field, SectionDef } from "@/lib/cms/schema";
import { validateSection } from "@/lib/cms/validate";
import { discardDraft, publishSection, saveDraft } from "@/app/admin/actions/content";
import { useToast } from "../toast";
import { UnsavedGuard } from "../client";
import { Uploader, type UploadedMedia } from "../Uploader";
import { Badge, btn, inputCls } from "../ui";

type Obj = Record<string, unknown>;
type Lang = "en" | "az";
type Mode = Lang | "both";
export interface PickerImage {
  id: string;
  url: string;
  filename: string;
  alt: string;
}

const isObj = (v: unknown): v is Obj => !!v && typeof v === "object" && !Array.isArray(v);
const keyOf = () => Math.random().toString(36).slice(2, 10);

function setIn(root: Obj, path: (string | number)[], value: unknown): Obj {
  if (!path.length) return value as Obj;
  const [head, ...rest] = path;
  const base: Obj | unknown[] = Array.isArray(root) ? [...root] : { ...(root ?? {}) };
  const child = (base as Record<string | number, unknown>)[head];
  (base as Record<string | number, unknown>)[head] = rest.length ? setIn((child ?? (typeof rest[0] === "number" ? [] : {})) as Obj, rest, value) : value;
  return base as Obj;
}

/** Empty value for a new item, so every field starts present and typed. */
function blank(fields: Field[]): Obj {
  const o: Obj = { _key: keyOf() };
  for (const f of fields) {
    if (f.kind === "text") o[f.name] = f.localized === false ? "" : { en: "", az: "" };
    else if (f.kind === "list") o[f.name] = { en: [], az: [] };
    else if (f.kind === "tags" || f.kind === "multiselect" || f.kind === "images" || f.kind === "items") o[f.name] = [];
    else if (f.kind === "toggle") o[f.name] = false;
    else if (f.kind === "phone") o[f.name] = "";
    else if (f.kind === "number") o[f.name] = null;
    else if (f.kind === "group") o[f.name] = blank(f.fields);
    else if (f.kind === "select" && f.initial !== undefined) o[f.name] = f.numeric ? Number(f.initial) : f.initial;
    else o[f.name] = "";
  }
  return o;
}

interface Ctx {
  mode: Mode;
  images: PickerImage[];
  serviceOptions: { value: string; label: string }[];
  errors: Record<string, string>;
  set: (path: (string | number)[], value: unknown) => void;
  addImage: (img: PickerImage) => void;
}

export { setIn };

export function SectionEditor({
  def,
  initial,
  since,
  source,
  hasPublished,
  images: initialImages,
  serviceOptions,
  canPublish,
}: {
  def: SectionDef;
  initial: Obj;
  since: number | null;
  source: "draft" | "published" | "built-in";
  hasPublished: boolean;
  images: PickerImage[];
  serviceOptions: { value: string; label: string }[];
  canPublish: boolean;
}) {
  const toast = useToast();
  const router = useRouter();
  const [data, setData] = useState<Obj>(initial);
  const [dirty, setDirty] = useState(false);
  const [mode, setMode] = useState<Mode>("both");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [images, setImages] = useState(initialImages);
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<"save" | "publish" | "discard" | "preview" | null>(null);
  const stamp = useRef<number | null>(since);

  const check = useMemo(() => validateSection(def, data), [def, data]);
  const ctx: Ctx = {
    mode,
    images,
    serviceOptions,
    errors,
    set: (path, value) => {
      setData((d) => setIn(d, path, value));
      setDirty(true);
    },
    addImage: (img) => setImages((l) => [img, ...l]),
  };

  const run = (kind: "save" | "publish" | "discard" | "preview") =>
    start(async () => {
      setBusy(kind);
      try {
        if (kind === "discard") {
          const res = await discardDraft(def.key);
          if (!res.ok) return toast("error", res.error);
          toast("success", res.message ?? "Discarded.");
          setDirty(false);
          window.location.reload();
          return;
        }
        const json = JSON.stringify(data);
        const res = kind === "publish" ? await publishSection(def.key, json, stamp.current) : await saveDraft(def.key, json, stamp.current);
        if (!res.ok) {
          setErrors(res.fields ?? {});
          toast("error", res.error);
          return;
        }
        stamp.current = res.data?.savedAt ?? Date.now();
        setErrors({});
        setDirty(false);
        if (kind === "preview") {
          window.open(`/admin/preview?path=${encodeURIComponent(def.path.split("#")[0])}`, "_blank", "noopener");
        } else toast("success", res.message ?? "Saved.");
        router.refresh();
      } finally {
        setBusy(null);
      }
    });

  return (
    <div>
      <UnsavedGuard dirty={dirty} />
      <div className="sticky top-14 z-20 -mx-4 mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-line bg-paper/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:top-0 lg:-mx-10 lg:px-10">
        <div className="flex flex-wrap items-center gap-2">
          <LanguageSwitch mode={mode} onChange={setMode} />
          {check.missingAz.length ? <Badge tone="warning">{check.missingAz.length} without Azerbaijani</Badge> : <Badge tone="success">Fully translated</Badge>}
          {dirty ? <Badge tone="info">Unsaved changes</Badge> : source === "draft" ? <Badge tone="warning">Draft not published</Badge> : source === "built-in" ? <Badge>Built-in text</Badge> : <Badge tone="success">Live</Badge>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {source === "draft" && hasPublished ? (
            <button type="button" className={btn("ghost", "sm")} disabled={pending} onClick={() => window.confirm("Discard all unpublished changes to this section?") && run("discard")}>
              Discard changes
            </button>
          ) : null}
          <button type="button" className={btn("secondary", "sm")} disabled={pending} onClick={() => run("preview")}>
            {busy === "preview" ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <Eye className="h-3.5 w-3.5" aria-hidden />}
            Preview
          </button>
          <button type="button" className={btn("secondary", "sm")} disabled={pending} onClick={() => run("save")}>
            {busy === "save" ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : null}
            Save draft
          </button>
          {canPublish ? (
            <button type="button" className={btn("primary", "sm")} disabled={pending} onClick={() => run("publish")}>
              {busy === "publish" ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : null}
              Publish
            </button>
          ) : null}
        </div>
      </div>

      {Object.keys(errors).length ? (
        <div role="alert" className="mb-6 rounded-lg border border-danger/30 bg-danger/5 p-4 text-[14px]">
          <p className="font-medium text-danger">Fix these before publishing:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-fg-muted">
            {check.errors.slice(0, 12).map((e) => (
              <li key={e.path}>
                <span className="text-fg">{e.label}:</span> {e.message}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="space-y-6">
        <Fields fields={def.fields} value={data} path={[]} ctx={ctx} />
      </div>
    </div>
  );
}

/** The field editor on its own, for editors with their own toolbar (courses, modules, lessons). */
export function SchemaForm({
  fields,
  data,
  onChange,
  mode,
  images,
  onImageAdded,
  errors,
  serviceOptions = [],
}: {
  fields: Field[];
  data: Obj;
  onChange: (update: (d: Obj) => Obj) => void;
  mode: Mode;
  images: PickerImage[];
  onImageAdded?: (img: PickerImage) => void;
  errors?: Record<string, string>;
  serviceOptions?: { value: string; label: string }[];
}) {
  const ctx: Ctx = {
    mode,
    images,
    serviceOptions,
    errors: errors ?? {},
    set: (path, value) => onChange((d) => setIn(d, path, value)),
    addImage: (img) => onImageAdded?.(img),
  };
  return <Fields fields={fields} value={data} path={[]} ctx={ctx} />;
}

export function LanguageSwitch({ mode, onChange }: { mode: Mode; onChange: (m: Mode) => void }) {
  return (
    <div role="tablist" aria-label="Language" className="inline-flex rounded-md border border-line-strong bg-white p-0.5">
      {(["en", "az", "both"] as Mode[]).map((m) => (
        <button
          key={m}
          role="tab"
          type="button"
          aria-selected={mode === m}
          onClick={() => onChange(m)}
          className={cn("h-8 rounded px-3 text-[13px] font-medium transition-colors", mode === m ? "bg-ink text-fg-inverse" : "text-fg-muted hover:text-fg")}
        >
          {m === "en" ? "English" : m === "az" ? "Azerbaijani" : "Side by side"}
        </button>
      ))}
    </div>
  );
}

export type { Mode as LanguageMode };

function Fields({ fields, value, path, ctx }: { fields: Field[]; value: Obj; path: (string | number)[]; ctx: Ctx }) {
  return (
    <>
      {fields.map((f) => (
        <FieldView key={f.name} field={f} value={value?.[f.name]} path={[...path, f.name]} ctx={ctx} />
      ))}
    </>
  );
}

function Label({ field, htmlFor, extra }: { field: Field; htmlFor?: string; extra?: ReactNode }) {
  return (
    <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-2">
      <label htmlFor={htmlFor} className="text-[13.5px] font-medium">
        {field.label}
        {"required" in field && field.required ? <span className="ml-0.5 text-danger" aria-hidden>*</span> : null}
      </label>
      {extra}
    </div>
  );
}

const Help = ({ text }: { text?: string }) => (text ? <p className="mt-1.5 text-[12.5px] leading-relaxed text-fg-subtle">{text}</p> : null);
const Err = ({ msg }: { msg?: string }) => (msg ? <p className="mt-1 text-[12.5px] text-danger">{msg}</p> : null);

function LangCols({ mode, render }: { mode: Mode; render: (lang: Lang) => ReactNode }) {
  if (mode !== "both") return <>{render(mode)}</>;
  return <div className="grid gap-3 md:grid-cols-2">{(["en", "az"] as Lang[]).map((l) => <div key={l}>{render(l)}</div>)}</div>;
}

const langTag = (l: Lang, empty: boolean) => (
  <span className={cn("mb-1 inline-flex items-center gap-1 text-[11.5px] font-semibold uppercase tracking-[0.08em]", empty && l === "az" ? "text-[#7a5410]" : "text-fg-subtle")}>
    {l === "en" ? "English" : "Azerbaijani"}
    {empty && l === "az" ? " · missing" : ""}
  </span>
);

function FieldView({ field: f, value, path, ctx }: { field: Field; value: unknown; path: (string | number)[]; ctx: Ctx }) {
  const id = path.join("-");
  const p = path.join(".");
  switch (f.kind) {
    case "text": {
      const Tag = f.multiline ? "textarea" : "input";
      if (f.localized === false) {
        const s = typeof value === "string" ? value : "";
        return (
          <div>
            <Label field={f} htmlFor={id} extra={f.max ? <Counter n={s.length} max={f.max} /> : null} />
            <Tag id={id} value={s} onChange={(e: { target: { value: string } }) => ctx.set(path, e.target.value)} className={cn(inputCls, f.multiline && "min-h-[6rem]")} aria-invalid={!!ctx.errors[p] || undefined} />
            <Err msg={ctx.errors[p]} />
            <Help text={f.help} />
          </div>
        );
      }
      const v = isObj(value) ? value : {};
      return (
        <div>
          <Label field={f} htmlFor={`${id}-${ctx.mode === "az" ? "az" : "en"}`} />
          <LangCols
            mode={ctx.mode}
            render={(lang) => {
              const s = typeof v[lang] === "string" ? (v[lang] as string) : "";
              const en = typeof v.en === "string" ? (v.en as string) : "";
              return (
                <div>
                  <div className="flex items-baseline justify-between">
                    {langTag(lang, !s.trim() && !!en.trim())}
                    {f.max ? <Counter n={s.length} max={f.max} /> : null}
                  </div>
                  <Tag
                    id={`${id}-${lang}`}
                    lang={lang}
                    aria-label={`${f.label} (${lang === "en" ? "English" : "Azerbaijani"})`}
                    value={s}
                    placeholder={lang === "az" && en ? en : undefined}
                    onChange={(e: { target: { value: string } }) => ctx.set([...path, lang], e.target.value)}
                    className={cn(inputCls, f.multiline && "min-h-[6.5rem]")}
                    aria-invalid={!!ctx.errors[`${p}.${lang}`] || undefined}
                  />
                  <Err msg={ctx.errors[`${p}.${lang}`]} />
                </div>
              );
            }}
          />
          <Help text={f.help} />
        </div>
      );
    }
    case "list": {
      const v = isObj(value) ? value : {};
      return (
        <div>
          <Label field={f} />
          <LangCols
            mode={ctx.mode}
            render={(lang) => {
              const list = Array.isArray(v[lang]) ? (v[lang] as string[]) : [];
              const enList = Array.isArray(v.en) ? (v.en as string[]) : [];
              return (
                <div>
                  {langTag(lang, !list.length && !!enList.length)}
                  <textarea
                    lang={lang}
                    value={list.join("\n")}
                    onChange={(e) => ctx.set([...path, lang], e.target.value.split("\n"))}
                    onBlur={(e) => ctx.set([...path, lang], e.target.value.split("\n").map((x) => x.trim()).filter(Boolean))}
                    rows={Math.min(10, Math.max(3, list.length + 1))}
                    className={inputCls}
                  />
                </div>
              );
            }}
          />
          <Err msg={ctx.errors[p]} />
          <Help text={f.help ?? "One item per line."} />
        </div>
      );
    }
    case "tags": {
      const list = Array.isArray(value) ? (value as string[]) : [];
      return (
        <div>
          <Label field={f} htmlFor={id} />
          <input id={id} defaultValue={list.join(", ")} onBlur={(e) => ctx.set(path, e.target.value.split(",").map((x) => x.trim()).filter(Boolean))} className={inputCls} />
          <Help text={f.help ?? "Separate with commas."} />
        </div>
      );
    }
    case "toggle":
      return (
        <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-line bg-paper/40 p-3.5">
          <input type="checkbox" checked={value === true} onChange={(e) => ctx.set(path, e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#0b6f80]" />
          <span>
            <span className="block text-[14px] font-medium">{f.label}</span>
            {f.help ? <span className="mt-0.5 block text-[12.5px] text-fg-subtle">{f.help}</span> : null}
          </span>
        </label>
      );
    case "select":
      return (
        <div>
          <Label field={f} htmlFor={id} />
          <select
            id={id}
            value={typeof value === "string" ? value : typeof value === "number" ? String(value) : ""}
            onChange={(e) => ctx.set(path, f.numeric ? (e.target.value === "" ? null : Number(e.target.value)) : e.target.value)}
            className={cn(inputCls, "h-10")}
            aria-invalid={!!ctx.errors[p] || undefined}
          >
            <option value="">Choose...</option>
            {f.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <Err msg={ctx.errors[p]} />
          <Help text={f.help} />
        </div>
      );
    case "multiselect": {
      const list = Array.isArray(value) ? (value as string[]) : [];
      return (
        <fieldset>
          <legend className="mb-1.5 text-[13.5px] font-medium">{f.label}</legend>
          <div className="flex flex-wrap gap-2">
            {ctx.serviceOptions.map((o) => {
              const on = list.includes(o.value);
              return (
                <label key={o.value} className={cn("inline-flex cursor-pointer items-center gap-2 rounded-md border px-3 py-1.5 text-[13.5px]", on ? "border-accent-ink bg-accent-wash text-accent-ink" : "border-line-strong bg-white")}>
                  <input type="checkbox" className="sr-only" checked={on} onChange={() => ctx.set(path, on ? list.filter((x) => x !== o.value) : [...list, o.value])} />
                  {o.label}
                </label>
              );
            })}
          </div>
          <Help text={f.help} />
        </fieldset>
      );
    }
    case "url":
    case "email":
      return (
        <div>
          <Label field={f} htmlFor={id} />
          <input id={id} type={f.kind === "email" ? "email" : "url"} inputMode={f.kind === "email" ? "email" : "url"} value={typeof value === "string" ? value : ""} placeholder={f.kind === "url" ? (f.placeholder ?? "https://") : "name@company.com"} onChange={(e) => ctx.set(path, e.target.value.trim())} className={inputCls} aria-invalid={!!ctx.errors[p] || undefined} />
          <Err msg={ctx.errors[p]} />
          <Help text={f.help} />
        </div>
      );
    case "number":
      return (
        <div>
          <Label field={f} htmlFor={id} />
          <div className="flex max-w-[16rem] items-center gap-2">
            <input
              id={id}
              type="number"
              inputMode={f.integer ? "numeric" : "decimal"}
              min={f.min}
              max={f.max}
              step={f.integer ? 1 : "any"}
              value={typeof value === "number" && Number.isFinite(value) ? value : ""}
              onChange={(e) => ctx.set(path, e.target.value === "" ? null : Number(e.target.value))}
              className={inputCls}
              aria-invalid={!!ctx.errors[p] || undefined}
            />
            {f.suffix ? <span className="text-[13.5px] text-fg-muted">{f.suffix}</span> : null}
          </div>
          <Err msg={ctx.errors[p]} />
          <Help text={f.help} />
        </div>
      );
    case "date":
      return (
        <div>
          <Label field={f} htmlFor={id} />
          <div className="flex max-w-[20rem] items-center gap-2">
            <input id={id} type="date" value={typeof value === "string" ? value : ""} onChange={(e) => ctx.set(path, e.target.value)} className={cn(inputCls, "h-10")} aria-invalid={!!ctx.errors[p] || undefined} />
            {typeof value === "string" && value ? (
              <button type="button" className={btn("ghost", "sm")} onClick={() => ctx.set(path, "")}>
                Clear
              </button>
            ) : null}
          </div>
          <Err msg={ctx.errors[p]} />
          <Help text={f.help} />
        </div>
      );
    case "phone":
      return (
        <div>
          <Label field={f} htmlFor={id} />
          <input id={id} type="tel" inputMode="tel" autoComplete="off" value={typeof value === "string" ? value : ""} placeholder={f.placeholder} onChange={(e) => ctx.set(path, e.target.value)} className={inputCls} aria-invalid={!!ctx.errors[p] || undefined} />
          <Err msg={ctx.errors[p]} />
          <Help text={f.help} />
        </div>
      );
    case "image":
      return (
        <div>
          <Label field={f} />
          <ImagePicker ctx={ctx} selected={typeof value === "string" && value ? [value] : []} onChange={(ids) => ctx.set(path, ids[0] ?? null)} single />
          <Help text={f.help} />
        </div>
      );
    case "images":
      return (
        <div>
          <Label field={f} />
          <ImagePicker ctx={ctx} selected={Array.isArray(value) ? (value as string[]) : []} onChange={(ids) => ctx.set(path, ids)} />
          <Help text={f.help} />
        </div>
      );
    case "group":
      return (
        <fieldset className="rounded-xl border border-line bg-white p-5 sm:p-6">
          <legend className="px-1 text-[14.5px] font-semibold">{f.label}</legend>
          {f.help ? <p className="-mt-1 mb-4 text-[12.5px] text-fg-subtle">{f.help}</p> : null}
          <div className="space-y-5">
            <Fields fields={f.fields} value={isObj(value) ? value : {}} path={path} ctx={ctx} />
          </div>
        </fieldset>
      );
    case "items":
      return <ItemsField field={f} value={Array.isArray(value) ? (value as Obj[]) : []} path={path} ctx={ctx} />;
  }
}

function Counter({ n, max }: { n: number; max: number }) {
  return <span className={cn("tabular text-[11.5px]", n > max ? "text-danger" : "text-fg-subtle")}>{n}/{max}</span>;
}

function ItemsField({ field: f, value, path, ctx }: { field: Extract<Field, { kind: "items" }>; value: Obj[]; path: (string | number)[]; ctx: Ctx }) {
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const move = (i: number, d: number) => {
    const next = [...value];
    const [x] = next.splice(i, 1);
    next.splice(i + d, 0, x);
    ctx.set(path, next);
  };
  const titleOf = (item: Obj, i: number) => {
    const t = item[f.titleField];
    const s = isObj(t) ? (t.en as string) || (t.az as string) : typeof t === "string" ? t : "";
    return s?.trim() || `${f.itemLabel} ${i + 1}`;
  };
  return (
    <section className="rounded-xl border border-line bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3.5 sm:px-6">
        <div>
          <h3 className="text-[14.5px] font-semibold">{f.label}</h3>
          {f.help ? <p className="text-[12.5px] text-fg-subtle">{f.help}</p> : null}
        </div>
        <span className="tabular text-[12.5px] text-fg-muted">{value.length} {value.length === 1 ? "item" : "items"}</span>
      </div>
      <ol className="divide-y divide-line">
        {value.map((item, i) => {
          const k = (item._key as string) || String(i);
          const isOpen = open[k] ?? false;
          const hidden = item._hidden === true;
          const approved = "approved" in item ? item.approved === true : null;
          return (
            <li key={k} className={cn(hidden && "bg-paper/60")}>
              <div className="flex items-center gap-2 px-3 py-2 sm:px-4">
                <button type="button" onClick={() => setOpen((o) => ({ ...o, [k]: !isOpen }))} className="flex min-h-10 min-w-0 flex-1 items-center gap-2 rounded-md px-2 text-left hover:bg-paper" aria-expanded={isOpen}>
                  <ChevronDown className={cn("h-4 w-4 shrink-0 text-fg-subtle transition-transform duration-150", !isOpen && "-rotate-90")} aria-hidden />
                  <span className="tabular w-6 shrink-0 font-mono text-[12px] text-fg-subtle">{String(i + 1).padStart(2, "0")}</span>
                  <span className={cn("truncate text-[14px] font-medium", hidden && "text-fg-subtle line-through")}>{titleOf(item, i)}</span>
                  {hidden ? <Badge className="ml-1">Hidden</Badge> : null}
                  {approved === false ? <Badge tone="warning" className="ml-1">Not approved, not shown</Badge> : null}
                </button>
                <div className="flex shrink-0 items-center">
                  <IconBtn label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>
                    <ArrowUp className="h-3.5 w-3.5" />
                  </IconBtn>
                  <IconBtn label="Move down" disabled={i === value.length - 1} onClick={() => move(i, 1)}>
                    <ArrowDown className="h-3.5 w-3.5" />
                  </IconBtn>
                  {f.hideable ? (
                    <IconBtn label={hidden ? "Show on the site" : "Hide from the site"} onClick={() => ctx.set([...path, i, "_hidden"], !hidden)}>
                      {hidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                    </IconBtn>
                  ) : null}
                  <IconBtn label="Duplicate" onClick={() => ctx.set(path, [...value.slice(0, i + 1), { ...structuredClone(item), _key: keyOf() }, ...value.slice(i + 1)])}>
                    <Copy className="h-3.5 w-3.5" />
                  </IconBtn>
                  <IconBtn label="Remove" danger onClick={() => window.confirm(`Remove "${titleOf(item, i)}"? You can still discard the change before publishing.`) && ctx.set(path, value.filter((_, j) => j !== i))}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </IconBtn>
                </div>
              </div>
              {isOpen ? (
                <div className="space-y-5 border-t border-line bg-paper/30 px-5 py-5 sm:px-6">
                  <Fields fields={f.fields} value={item} path={[...path, i]} ctx={ctx} />
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>
      <div className="border-t border-line px-5 py-3 sm:px-6">
        <button
          type="button"
          className={btn("secondary", "sm")}
          onClick={() => {
            const item = blank(f.fields);
            ctx.set(path, [...value, item]);
            setOpen((o) => ({ ...o, [item._key as string]: true }));
          }}
        >
          <Plus className="h-3.5 w-3.5" aria-hidden /> Add {f.itemLabel.toLowerCase()}
        </button>
      </div>
    </section>
  );
}

function IconBtn({ label, onClick, children, disabled, danger }: { label: string; onClick: () => void; children: ReactNode; disabled?: boolean; danger?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} title={label} aria-label={label} className={cn("inline-flex h-9 w-9 items-center justify-center rounded-md text-fg-muted transition-colors hover:bg-paper-2 hover:text-fg disabled:opacity-30", danger && "hover:text-danger")}>
      {children}
    </button>
  );
}

function ImagePicker({ ctx, selected, onChange, single }: { ctx: Ctx; selected: string[]; onChange: (ids: string[]) => void; single?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  // The library grid exists only while the dialog is open: a section with many image fields
  // used to keep a hidden copy of every library image for each field.
  const [open, setOpen] = useState(false);
  const byId = useMemo(() => new Map(ctx.images.map((i) => [i.id, i])), [ctx.images]);
  return (
    <div>
      <div className="flex flex-wrap gap-3">
        {selected.map((id, i) => {
          const img = byId.get(id);
          return (
            <div key={id} className="group relative w-40 overflow-hidden rounded-lg border border-line bg-paper">
              {img ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={img.url} alt={img.alt} className="aspect-[4/3] w-full object-cover" />
              ) : (
                <div className="flex aspect-[4/3] items-center justify-center p-2 text-center text-[12px] text-danger">Image missing from the library</div>
              )}
              <div className="flex items-center justify-between gap-1 border-t border-line bg-white px-1.5 py-1">
                {!single ? (
                  <span className="flex">
                    <IconBtn label="Move left" disabled={i === 0} onClick={() => onChange(selected.map((x, j) => (j === i - 1 ? id : j === i ? selected[i - 1] : x)))}>
                      <ArrowUp className="h-3.5 w-3.5 -rotate-90" />
                    </IconBtn>
                  </span>
                ) : (
                  <span />
                )}
                <IconBtn label="Remove image" danger onClick={() => onChange(selected.filter((x) => x !== id))}>
                  <X className="h-3.5 w-3.5" />
                </IconBtn>
              </div>
            </div>
          );
        })}
        {!single || !selected.length ? (
          <button
            type="button"
            onClick={() => {
              setOpen(true);
              dialog.current?.showModal();
            }}
            className="flex aspect-[4/3] w-40 flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-line-strong bg-white text-[13px] text-fg-muted hover:border-ink hover:text-fg">
            <ImagePlus className="h-5 w-5" aria-hidden />
            {selected.length ? "Add image" : "Choose image"}
          </button>
        ) : null}
      </div>
      <dialog ref={dialog} onClose={() => setOpen(false)} className="admin-dialog m-auto w-[min(56rem,calc(100vw-2rem))] rounded-xl border border-line bg-white p-0 text-fg shadow-lift" aria-label="Choose an image">
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <h2 className="text-[15.5px] font-semibold">Choose an image</h2>
          <IconBtn label="Close" onClick={() => dialog.current?.close()}>
            <X className="h-4 w-4" />
          </IconBtn>
        </div>
        <div className="max-h-[70vh] overflow-y-auto p-5">
          <Uploader
            bucket="public"
            accept=".jpg,.jpeg,.png,.webp,.avif,.gif"
            compact
            label="Upload a new image (JPG, PNG, WebP), or"
            onUploaded={(m: UploadedMedia) => {
              if (!m.storageKey) return;
              ctx.addImage({ id: m.id, url: `/media/${m.storageKey}`, filename: m.filename, alt: "" });
            }}
          />
          {!open ? null : ctx.images.length ? (
            <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {ctx.images.map((img) => {
                const on = selected.includes(img.id);
                return (
                  <li key={img.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onChange(single ? [img.id] : on ? selected.filter((x) => x !== img.id) : [...selected, img.id]);
                        if (single) dialog.current?.close();
                      }}
                      className={cn("block w-full overflow-hidden rounded-lg border text-left", on ? "border-accent-ink ring-2 ring-accent/50" : "border-line hover:border-line-strong")}
                      aria-pressed={on}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={img.url} alt={img.alt} loading="lazy" className="aspect-[4/3] w-full bg-paper object-cover" />
                      <span className="block truncate px-2 py-1.5 text-[12px] text-fg-muted">{img.filename}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-5 text-center text-[13.5px] text-fg-muted">No images in the library yet. Upload one above.</p>
          )}
        </div>
        {!single ? (
          <div className="flex justify-end border-t border-line px-5 py-3">
            <button type="button" className={btn("primary", "sm")} onClick={() => dialog.current?.close()}>
              Done
            </button>
          </div>
        ) : null}
      </dialog>
    </div>
  );
}
