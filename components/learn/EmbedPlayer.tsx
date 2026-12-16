"use client";

import { useState } from "react";
import { Play } from "lucide-react";

/**
 * A third-party player (Google Drive, YouTube, Vimeo...) that loads only
 * when the student presses play. Until then the page fetches nothing from
 * the provider: no scripts, cookies or video data. The 16:9 frame is
 * reserved from the start, so nothing moves when the player appears.
 */
export function EmbedPlayer({ src, title, playLabel, note }: { src: string; title: string; playLabel: string; note?: string }) {
  const [on, setOn] = useState(false);
  return (
    <div className="relative aspect-video overflow-hidden rounded-xl border border-line bg-ink shadow-card" data-player={on ? "loaded" : "idle"}>
      {on ? (
        <iframe
          src={src}
          title={title}
          className="absolute inset-0 h-full w-full"
          allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : (
        <button type="button" onClick={() => setOn(true)} className="group absolute inset-0 flex flex-col items-center justify-center gap-4 text-fg-inverse focus-visible:outline-none">
          <span aria-hidden className="chart-paper pointer-events-none absolute inset-0 opacity-60" />
          <span className="relative inline-flex h-16 w-16 items-center justify-center rounded-full bg-accent text-ink shadow-panel transition-transform duration-150 ease-out group-hover:scale-[1.04] group-active:scale-[0.97] group-focus-visible:ring-2 group-focus-visible:ring-white group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-ink motion-reduce:transition-none">
            <Play className="ml-0.5 h-7 w-7" fill="currentColor" aria-hidden />
          </span>
          <span className="relative px-6 text-center">
            <span className="block text-[15.5px] font-medium">{playLabel}</span>
            {note ? <span className="mt-1 block text-[12.5px] text-fg-inverse-muted">{note}</span> : null}
          </span>
        </button>
      )}
    </div>
  );
}
