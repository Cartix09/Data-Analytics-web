"use client";

import { useRef, useState } from "react";
import { CircleAlert, CircleCheck, Loader2, UploadCloud, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { btn } from "./ui";

export interface UploadedMedia {
  id: string;
  filename: string;
  kind: string;
  bucket: "public" | "private";
  size: number;
  width: number | null;
  height: number | null;
  storageKey?: string;
}

type Item = { key: string; file: File; loaded: number; state: "uploading" | "done" | "error" | "cancelled"; error?: string; media?: UploadedMedia };

const RESUME_KEY = "anl_uploads_v1";
const fileKey = (f: File, bucket: string) => `${bucket}:${f.name}:${f.size}:${f.lastModified}`;
const resumeMap = (): Record<string, string> => {
  try {
    return JSON.parse(localStorage.getItem(RESUME_KEY) || "{}");
  } catch {
    return {};
  }
};
const remember = (k: string, id: string | null) => {
  const m = resumeMap();
  if (id) m[k] = id;
  else delete m[k];
  localStorage.setItem(RESUME_KEY, JSON.stringify(m));
};

async function imageSize(file: File): Promise<{ width?: number; height?: number }> {
  if (!file.type.startsWith("image/")) return {};
  try {
    const bmp = await createImageBitmap(file);
    const out = { width: bmp.width, height: bmp.height };
    bmp.close();
    return out;
  } catch {
    return {};
  }
}

async function json<T>(res: Response): Promise<T> {
  const body = (await res.json().catch(() => ({}))) as T & { ok?: boolean; error?: string };
  if (!res.ok || body.ok === false) throw new Error(body.error || `The server answered ${res.status}.`);
  return body;
}

/**
 * Parts in flight at once on this page, across every file and uploader: a
 * batch of twenty files used to send sixty 10 MiB parts together, which
 * starves the connection (each part then risks a timeout) and the Worker.
 */
const MAX_PARTS_IN_FLIGHT = 4;
let inFlight = 0;
const waiting: (() => void)[] = [];
async function withSlot<T>(fn: () => Promise<T>): Promise<T> {
  if (inFlight >= MAX_PARTS_IN_FLIGHT) await new Promise<void>((go) => waiting.push(go));
  else inFlight++;
  try {
    return await fn();
  } finally {
    const next = waiting.shift();
    if (next) next(); // the slot passes straight to the next part
    else inFlight--;
  }
}

/** Sends one part with XHR (fetch has no upload progress), retrying network failures. */
function sendPart(id: string, n: number, blob: Blob, onProgress: (bytes: number) => void, signal: AbortSignal): Promise<void> {
  const attempt = () =>
    new Promise<void>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("PUT", `/api/admin/uploads/${id}/parts/${n}`);
      xhr.setRequestHeader("Content-Type", "application/octet-stream");
      xhr.upload.onprogress = (e) => onProgress(e.loaded);
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) return resolve();
        let msg = `The server answered ${xhr.status}.`;
        try {
          msg = JSON.parse(xhr.responseText).error || msg;
        } catch {}
        reject(Object.assign(new Error(msg), { fatal: xhr.status >= 400 && xhr.status < 500 }));
      };
      xhr.onerror = () => reject(new Error("Network error."));
      const stop = () => xhr.abort();
      if (signal.aborted) return reject(Object.assign(new Error("Cancelled."), { fatal: true }));
      signal.addEventListener("abort", stop, { once: true });
      xhr.onloadend = () => signal.removeEventListener("abort", stop);
      xhr.onabort = () => reject(Object.assign(new Error("Cancelled."), { fatal: true }));
      xhr.send(blob);
    });
  return (async () => {
    for (let i = 0; ; i++) {
      try {
        return await withSlot(attempt);
      } catch (e) {
        if ((e as { fatal?: boolean }).fatal || i >= 3 || signal.aborted) throw e;
        onProgress(0);
        await new Promise((r) => setTimeout(r, 1000 * 2 ** i));
      }
    }
  })();
}

/**
 * Uploads files to the media library in 10 MiB parts, three at a time per
 * file and at most MAX_PARTS_IN_FLIGHT on the page.
 * Progress is exact; a failed part is retried; an interrupted upload
 * (closed tab, lost connection) resumes when the same file is chosen again.
 */
export function Uploader({ bucket, accept, multiple = true, label, onUploaded, compact }: { bucket: "public" | "private"; accept: string; multiple?: boolean; label?: string; onUploaded?: (m: UploadedMedia) => void; compact?: boolean }) {
  const [items, setItems] = useState<Item[]>([]);
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const controllers = useRef(new Map<string, AbortController>());

  const update = (key: string, patch: Partial<Item>) => setItems((list) => list.map((i) => (i.key === key ? { ...i, ...patch } : i)));

  const upload = async (file: File) => {
    const key = `${fileKey(file, bucket)}:${Date.now()}`;
    const ctrl = new AbortController();
    controllers.current.set(key, ctrl);
    setItems((l) => [...l, { key, file, loaded: 0, state: "uploading" }]);
    const rk = fileKey(file, bucket);
    let reportTimer: number | undefined;
    try {
      let id = resumeMap()[rk];
      let partSize = 0;
      let partCount = 0;
      let done = new Set<number>();
      if (id) {
        const status = (await fetch(`/api/admin/uploads/${id}`)
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null)) as { ok?: boolean; status?: string; partSize: number; partCount: number; uploaded: number[] } | null;
        if (status?.ok && status.status === "uploading") {
          partSize = status.partSize;
          partCount = status.partCount;
          done = new Set(status.uploaded);
        } else id = "";
      }
      if (!id) {
        const dims = await imageSize(file);
        const created = await json<{ id: string; partSize: number; partCount: number }>(
          await fetch("/api/admin/uploads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ filename: file.name, size: file.size, bucket, ...dims }) })
        );
        id = created.id;
        partSize = created.partSize;
        partCount = created.partCount;
        remember(rk, id);
      }
      const progress = new Map<number, number>();
      for (const n of done) progress.set(n, Math.min(partSize, file.size - (n - 1) * partSize));
      // Progress events arrive many times a second for each part: the list re-renders at most every 150 ms.
      const push = () => update(key, { loaded: [...progress.values()].reduce((a, b) => a + b, 0) });
      const report = () => {
        if (reportTimer === undefined) reportTimer = window.setTimeout(() => ((reportTimer = undefined), push()), 150);
      };
      push();
      // One failed part stops the others: the upload can be resumed, and the rest would only be wasted.
      const parts = new AbortController();
      const abortParts = () => parts.abort();
      ctrl.signal.addEventListener("abort", abortParts, { once: true });
      const send = (n: number, blob: Blob) =>
        sendPart(id!, n, blob, (b) => {
          progress.set(n, b);
          report();
        }, parts.signal).catch((e) => {
          parts.abort();
          throw e;
        });
      const queue = Array.from({ length: partCount }, (_, i) => i + 1).filter((n) => !done.has(n));
      const worker = async () => {
        for (let n = queue.shift(); n; n = queue.shift()) {
          if (parts.signal.aborted) return;
          const blob = file.slice((n - 1) * partSize, Math.min(file.size, n * partSize));
          await send(n, blob);
          progress.set(n, blob.size);
          report();
        }
      };
      // The first part is checked for the real file type: send it alone, then the rest in parallel.
      if (queue[0] === 1) {
        queue.shift();
        const blob = file.slice(0, Math.min(file.size, partSize));
        await send(1, blob);
        progress.set(1, blob.size);
        report();
      }
      await Promise.all([worker(), worker(), worker()]);
      ctrl.signal.removeEventListener("abort", abortParts);
      window.clearTimeout(reportTimer);
      const res = await json<{ media: UploadedMedia }>(await fetch(`/api/admin/uploads/${id}/complete`, { method: "POST" }));
      remember(rk, null);
      update(key, { state: "done", loaded: file.size, media: res.media });
      onUploaded?.(res.media);
    } catch (e) {
      const msg = (e as Error).message;
      if (/no longer active|does not match|not accepted|larger than|empty/i.test(msg)) remember(rk, null);
      update(key, ctrl.signal.aborted ? { state: "cancelled" } : { state: "error", error: msg });
    } finally {
      window.clearTimeout(reportTimer);
      controllers.current.delete(key);
    }
  };

  const cancel = async (item: Item) => {
    controllers.current.get(item.key)?.abort();
    const id = resumeMap()[fileKey(item.file, bucket)];
    if (id) {
      await fetch(`/api/admin/uploads/${id}`, { method: "DELETE" }).catch(() => {});
      remember(fileKey(item.file, bucket), null);
    }
  };

  const pick = (files: FileList | null) => {
    if (!files) return;
    for (const f of Array.from(files).slice(0, multiple ? 20 : 1)) void upload(f);
  };

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          pick(e.dataTransfer.files);
        }}
        className={cn(
          "flex flex-col items-center justify-center rounded-lg border border-dashed text-center transition-colors",
          compact ? "px-4 py-4" : "px-6 py-8",
          drag ? "border-accent-ink bg-accent-wash" : "border-line-strong bg-paper/50"
        )}
      >
        <UploadCloud className="h-6 w-6 text-fg-subtle" aria-hidden />
        <p className="mt-2 text-[14px] text-fg-muted">{label ?? "Drag files here, or"}</p>
        <button type="button" className={cn(btn("secondary", "sm"), "mt-3")} onClick={() => input.current?.click()}>
          Choose {multiple ? "files" : "a file"}
        </button>
        <input ref={input} type="file" accept={accept} multiple={multiple} className="sr-only" onChange={(e) => (pick(e.target.files), (e.target.value = ""))} tabIndex={-1} aria-hidden />
      </div>
      {items.length ? (
        <ul className="mt-3 space-y-2">
          {items.map((it) => {
            const pct = it.file.size ? Math.min(100, Math.round((it.loaded / it.file.size) * 100)) : 0;
            return (
              <li key={it.key} className="rounded-md border border-line bg-white px-3 py-2.5">
                <div className="flex items-center gap-2.5 text-[13.5px]">
                  {it.state === "uploading" ? <Loader2 className="h-4 w-4 shrink-0 animate-spin text-accent-ink" aria-hidden /> : it.state === "done" ? <CircleCheck className="h-4 w-4 shrink-0 text-success" aria-hidden /> : <CircleAlert className="h-4 w-4 shrink-0 text-danger" aria-hidden />}
                  <span className="min-w-0 flex-1 truncate">{it.file.name}</span>
                  <span className="tabular shrink-0 text-fg-muted">{it.state === "done" ? "Uploaded" : it.state === "cancelled" ? "Cancelled" : it.state === "error" ? "Failed" : `${pct}%`}</span>
                  {it.state === "uploading" ? (
                    <button type="button" onClick={() => cancel(it)} className="rounded p-1 text-fg-subtle hover:text-fg" aria-label={`Cancel ${it.file.name}`}>
                      <X className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                </div>
                {it.state === "uploading" ? (
                  <div className="mt-2 h-1 overflow-hidden rounded-full bg-paper-2" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`Uploading ${it.file.name}`}>
                    <div className="h-full rounded-full bg-accent-ink transition-[width] duration-200" style={{ width: `${pct}%` }} />
                  </div>
                ) : null}
                {it.state === "error" ? (
                  <p className="mt-1 text-[12.5px] text-danger">
                    {it.error} {/no longer active|does not match|not accepted|larger than|empty/i.test(it.error ?? "") ? null : "Choose the same file again to resume."}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
