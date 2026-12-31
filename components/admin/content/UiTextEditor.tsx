"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, RotateCcw } from "lucide-react";
import { cn } from "@/lib/cn";
import { publishSection, saveDraft } from "@/app/admin/actions/content";
import { useToast } from "../toast";
import { UnsavedGuard } from "../client";
import { Badge, btn, inputBase } from "../ui";

type Row = { path: string; en: string; az: string };
type Edits = { en: Record<string, string>; az: Record<string, string> };

const GROUP_LABELS: Record<string, string> = {
  meta: "Page titles and search descriptions (SEO)",
  nav: "Navigation",
  common: "Common words",
  home: "Homepage",
  consultingPage: "Consulting page",
  trainingPage: "Corporate training page",
  courses: "Courses",
  course: "Course pages",
  about: "About page",
  contact: "Contact page",
  resources: "Resources page",
  footer: "Footer",
  forms: "Forms",
  emails: "Confirmation emails",
  learn: "Learning portal",
  hub: "Student hub",
  notFound: "Page not found",
  legal: "Privacy and terms",
  preview: "Preview banner",
};

export function UiTextEditor({ rows, initial, since, canPublish }: { rows: Row[]; initial: Edits; since: number | null; canPublish: boolean }) {
  const toast = useToast();
  const router = useRouter();
  const [edits, setEdits] = useState<Edits>({ en: { ...(initial.en ?? {}) }, az: { ...(initial.az ?? {}) } });
  const [dirty, setDirty] = useState(false);
  const [q, setQ] = useState("");
  const groups = useMemo(() => Array.from(new Set(rows.map((r) => r.path.split(".")[0]))), [rows]);
  const [group, setGroup] = useState(groups[0] ?? "");
  const [onlyChanged, setOnlyChanged] = useState(false);
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<"save" | "publish" | null>(null);
  const stamp = useRef(since);

  const changedCount = Object.keys(edits.en).length + Object.keys(edits.az).length;
  const visible = rows.filter((r) => {
    if (onlyChanged && !(r.path in edits.en) && !(r.path in edits.az)) return false;
    if (q) {
      const s = q.toLowerCase();
      return r.en.toLowerCase().includes(s) || r.az.toLowerCase().includes(s) || (edits.en[r.path] ?? "").toLowerCase().includes(s) || r.path.toLowerCase().includes(s);
    }
    return onlyChanged || r.path.split(".")[0] === group;
  });

  const set = (lang: "en" | "az", path: string, value: string, base: string) => {
    setEdits((e) => {
      const next = { ...e[lang] };
      if (!value.trim() || value === base) delete next[path];
      else next[path] = value;
      return { ...e, [lang]: next };
    });
    setDirty(true);
  };

  const run = (kind: "save" | "publish") =>
    start(async () => {
      setBusy(kind);
      const json = JSON.stringify(edits);
      const res = kind === "publish" ? await publishSection("ui", json, stamp.current) : await saveDraft("ui", json, stamp.current);
      setBusy(null);
      if (!res.ok) return toast("error", res.fields ? `${res.error} ${Object.entries(res.fields)[0]?.join(": ")}` : res.error);
      stamp.current = res.data?.savedAt ?? Date.now();
      setDirty(false);
      toast("success", res.message ?? "Saved.");
      router.refresh();
    });

  const label = (path: string) =>
    path
      .split(".")
      .slice(1)
      .map((p) => (/^\d+$/.test(p) ? `#${Number(p) + 1}` : p.replace(/([A-Z])/g, " $1").toLowerCase()))
      .join(" › ");

  return (
    <div>
      <UnsavedGuard dirty={dirty} />
      <div className="sticky top-14 z-20 -mx-4 mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-line bg-paper/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:top-0 lg:-mx-10 lg:px-10">
        <div className="flex flex-wrap items-center gap-2">
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search all text" className={cn(inputBase, "block h-9 w-56 px-3 text-[14.5px]")} aria-label="Search all text" />
          {!q && !onlyChanged ? (
            <select value={group} onChange={(e) => setGroup(e.target.value)} className={cn(inputBase, "block h-9 w-auto px-3 text-[14.5px]")} aria-label="Area">
              {groups.map((g) => (
                <option key={g} value={g}>
                  {GROUP_LABELS[g] ?? g}
                </option>
              ))}
            </select>
          ) : null}
          <label className="inline-flex items-center gap-2 text-[13px] text-fg-muted">
            <input type="checkbox" checked={onlyChanged} onChange={(e) => setOnlyChanged(e.target.checked)} className="accent-[#0b6f80]" /> Only edited text ({changedCount})
          </label>
          {dirty ? <Badge tone="info">Unsaved changes</Badge> : null}
        </div>
        <div className="flex gap-2">
          <button type="button" className={btn("secondary", "sm")} disabled={pending} onClick={() => run("save")}>
            {busy === "save" ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : null}Save draft
          </button>
          {canPublish ? (
            <button type="button" className={btn("primary", "sm")} disabled={pending} onClick={() => run("publish")}>
              {busy === "publish" ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : null}Publish
            </button>
          ) : null}
        </div>
      </div>
      <p className="mb-4 text-[13px] text-fg-muted">
        Edit a text to override it. Clear the box (or use the reset button) to return to the original. Words in braces such as {"{name}"} are filled in automatically and must stay.
      </p>
      <div className="overflow-hidden rounded-xl border border-line bg-white">
        <div className="hidden grid-cols-[minmax(0,14rem)_1fr_1fr] gap-4 border-b border-line bg-paper/60 px-5 py-2.5 text-[12px] font-semibold uppercase tracking-[0.06em] text-fg-subtle md:grid">
          <span>Where</span>
          <span>English</span>
          <span>Azerbaijani</span>
        </div>
        <ul className="divide-y divide-line">
          {visible.slice(0, 300).map((r) => (
            <li key={r.path} className="grid gap-3 px-5 py-3.5 md:grid-cols-[minmax(0,14rem)_1fr_1fr] md:gap-4">
              <span className="text-[12.5px] leading-snug text-fg-muted">
                {(q || onlyChanged) && <span className="block text-fg-subtle">{GROUP_LABELS[r.path.split(".")[0]] ?? r.path.split(".")[0]}</span>}
                {label(r.path)}
              </span>
              {(["en", "az"] as const).map((lang) => {
                const base = lang === "en" ? r.en : r.az;
                const value = edits[lang][r.path] ?? base;
                const changed = r.path in edits[lang];
                const long = base.length > 70;
                const Tag = long ? "textarea" : "input";
                return (
                  <div key={lang} className="relative">
                    <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.08em] text-fg-subtle md:hidden">{lang === "en" ? "English" : "Azerbaijani"}</span>
                    <Tag
                      lang={lang}
                      value={value}
                      rows={long ? Math.min(6, Math.ceil(base.length / 60)) : undefined}
                      onChange={(e: { target: { value: string } }) => set(lang, r.path, e.target.value, base)}
                      className={cn(inputBase, "block w-full py-2 pl-3 text-[13.5px]", changed ? "border-accent-ink bg-accent-wash/40 pr-9" : "pr-3")}
                      aria-label={`${label(r.path)} (${lang === "en" ? "English" : "Azerbaijani"})`}
                    />
                    {changed ? (
                      <button type="button" onClick={() => set(lang, r.path, "", base)} className="absolute bottom-2 right-2 rounded p-1 text-fg-subtle hover:text-fg" title="Reset to the original" aria-label="Reset to the original">
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </li>
          ))}
        </ul>
        {visible.length > 300 ? <p className="border-t border-line px-5 py-3 text-[13px] text-fg-muted">Showing the first 300 of {visible.length}. Narrow the search to see more.</p> : null}
        {!visible.length ? <p className="px-5 py-8 text-center text-[14px] text-fg-muted">No text matches.</p> : null}
      </div>
    </div>
  );
}
