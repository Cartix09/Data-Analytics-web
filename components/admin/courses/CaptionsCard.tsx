"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Captions, Trash2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { removeLessonCaption, setLessonCaption } from "@/app/admin/actions/learning";
import type { ActionResult } from "../client";
import { Uploader } from "../Uploader";
import { useToast } from "../toast";
import { Card, fmtBytes, inputBase } from "../ui";

const LANGS = [
  { lang: "en", label: "English" },
  { lang: "az", label: "Azerbaijani" },
] as const;

/**
 * Subtitles for the website's video player, one file per language. WebVTT
 * (.vtt) and SubRip (.srt) both work; .srt is converted when it is played.
 * Drive's own player ignores these files.
 */
export function CaptionsCard({
  lessonId,
  captions,
  files,
  applies,
}: {
  lessonId: string;
  captions: { id: string; lang: "en" | "az"; filename: string; size: number }[];
  files: { id: string; filename: string; size: number }[];
  /** False when the video plays in a player that cannot show them. */
  applies: boolean;
}) {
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

  return (
    <Card title="Captions" description="Subtitles students can switch on in the player. Upload a .vtt or .srt file per language.">
      {!applies ? <p className="mb-4 rounded-md bg-paper/70 px-3 py-2 text-[12.5px] text-fg-muted">Captions show in the website&apos;s player: a private upload, or a Google Drive video played in the website&apos;s player.</p> : null}
      <ul className="space-y-4">
        {LANGS.map(({ lang, label }) => {
          const current = captions.find((c) => c.lang === lang);
          return (
            <li key={lang}>
              <p className="mb-1.5 text-[13.5px] font-medium">{label}</p>
              {current ? (
                <div className="flex items-center gap-2 rounded-md border border-line px-3 py-2">
                  <Captions className="h-4 w-4 shrink-0 text-accent-ink" aria-hidden />
                  <span className="min-w-0 flex-1 truncate text-[13.5px]">{current.filename}</span>
                  <span className="text-[12px] text-fg-subtle">{fmtBytes(current.size)}</span>
                  <button type="button" disabled={pending} onClick={() => call(() => removeLessonCaption(current.id))} className="rounded p-1 text-fg-subtle hover:text-danger" aria-label={`Remove ${label} captions`}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <>
                  <Uploader bucket="private" accept=".vtt,.srt" multiple={false} compact label={`Upload ${label} captions (.vtt or .srt)`} onUploaded={(m) => call(() => setLessonCaption(lessonId, lang, m.id))} />
                  {files.length ? (
                    <select
                      aria-label={`Use a caption file from the library for ${label}`}
                      value=""
                      disabled={pending}
                      onChange={(e) => e.target.value && call(() => setLessonCaption(lessonId, lang, e.target.value))}
                      className={cn(inputBase, "mt-2 block h-9 w-full px-3 text-[13.5px]")}
                    >
                      <option value="">Or use a caption file from the library...</option>
                      {files.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.filename} ({fmtBytes(f.size)})
                        </option>
                      ))}
                    </select>
                  ) : null}
                </>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
