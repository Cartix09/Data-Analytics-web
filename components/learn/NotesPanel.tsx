"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Clock } from "lucide-react";
import { clock, NOTE_MAX, noteParts } from "@/lib/notes";
import { fmt } from "@/lib/locale";
import { player } from "./player/bus";

type Status = "idle" | "saving" | "saved" | "error";

async function putNote(lessonId: string, body: string, keepalive = false) {
  const res = await fetch("/api/learn/notes", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lessonId, body }), keepalive });
  return res.ok;
}

/**
 * The student's private notes on a lesson. Saved a moment after typing
 * stops, on leaving the field and when the page closes. With a video, a
 * button adds the current time as [12:40]; timestamps jump the video there.
 */
export function NotesPanel({ lessonId, initial, video, t }: { lessonId: string; initial: string; video: boolean; t: { placeholder: string; addTime: string; saved: string; saving: string; error: string; tooLong: string; jump: string; private: string } }) {
  const [body, setBody] = useState(initial);
  const [status, setStatus] = useState<Status>("idle");
  const [now, setNow] = useState(0);
  const saved = useRef(initial);
  const latest = useRef(initial);
  const timer = useRef<number | null>(null);
  const area = useRef<HTMLTextAreaElement>(null);

  const flush = useCallback(
    async (keepalive = false) => {
      if (timer.current) window.clearTimeout(timer.current);
      timer.current = null;
      const text = latest.current;
      if (text === saved.current || text.length > NOTE_MAX) return;
      setStatus("saving");
      const ok = await putNote(lessonId, text, keepalive).catch(() => false);
      if (ok) saved.current = text;
      setStatus(ok ? "saved" : "error");
    },
    [lessonId]
  );

  useEffect(() => {
    const onHide = () => document.visibilityState === "hidden" && void flush(true);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      void flush(true);
    };
  }, [flush]);

  // Keeps the "Add timestamp" label on the video's current time.
  useEffect(() => {
    if (!video) return;
    // Whole seconds, so a paused video or a hidden tab does not re-render the panel.
    const id = window.setInterval(() => !document.hidden && setNow(Math.floor(player()?.time() ?? 0)), 1000);
    return () => window.clearInterval(id);
  }, [video]);

  const change = (text: string) => {
    setBody(text);
    latest.current = text;
    setStatus("idle");
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void flush(), 1200);
  };

  const stamp = () => {
    const el = area.current;
    const tag = `[${clock(player()?.time() ?? 0)}] `;
    const at = el?.selectionStart ?? body.length;
    const before = body.slice(0, at);
    const prefix = before && !before.endsWith("\n") ? "\n" : "";
    const next = `${before}${prefix}${tag}${body.slice(el?.selectionEnd ?? at)}`;
    change(next);
    requestAnimationFrame(() => {
      el?.focus();
      const pos = before.length + prefix.length + tag.length;
      el?.setSelectionRange(pos, pos);
    });
  };

  const stamps = noteParts(body).filter((p): p is { at: number; label: string } => "at" in p);
  const tooLong = body.length > NOTE_MAX;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {video ? (
          <button type="button" onClick={stamp} className="inline-flex min-h-10 items-center gap-2 rounded-md border border-line-strong bg-white px-3 text-[14px] font-medium transition-[border-color,transform] duration-150 hover:border-ink active:scale-[0.97]">
            <Clock className="h-4 w-4 text-accent-ink" aria-hidden />
            <span className="tabular">{fmt(t.addTime, { time: clock(now) })}</span>
          </button>
        ) : (
          <span />
        )}
        <span className="text-[13px] text-fg-subtle" aria-live="polite">
          {status === "saving" ? t.saving : status === "saved" ? t.saved : status === "error" ? <span className="text-danger">{t.error}</span> : t.private}
        </span>
      </div>
      <textarea
        ref={area}
        value={body}
        onChange={(e) => change(e.target.value)}
        onBlur={() => void flush()}
        placeholder={t.placeholder}
        aria-label={t.placeholder}
        rows={10}
        aria-invalid={tooLong || undefined}
        className="mt-3 block min-h-[14rem] w-full resize-y rounded-lg border border-line-strong bg-white px-4 py-3 text-[15px] leading-relaxed outline-none transition-[border-color,box-shadow] focus:border-ink focus:shadow-[0_0_0_3px_rgb(var(--accent-rgb)/0.25)]"
      />
      {tooLong ? (
        <p role="alert" className="mt-2 text-[13px] text-danger">
          {t.tooLong}
        </p>
      ) : null}
      {video && stamps.length ? (
        <ul className="mt-3 flex flex-wrap gap-2">
          {stamps.map((s, i) => (
            <li key={`${s.at}-${i}`}>
              <button type="button" onClick={() => player()?.seek(s.at)} aria-label={fmt(t.jump, { time: s.label })} className="rounded-full bg-accent-wash px-2.5 py-1 text-[12.5px] font-medium tabular text-accent-ink hover:bg-accent-ink hover:text-white">
                {s.label}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
