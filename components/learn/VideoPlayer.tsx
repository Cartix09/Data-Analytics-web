"use client";

import { useEffect, useRef, useState } from "react";
import { saveProgress } from "./Progress";

/**
 * Plays a lesson's private video from /api/learn/video/<lesson>, which
 * checks access on every range request. Resumes where the student stopped,
 * on any device, and saves the position every 15 seconds and on pause.
 * playsInline keeps iPhone playback in the page; the native controls work
 * on Mac, iPhone and iPad.
 */
export function VideoPlayer({ lessonId, start, title, errorLabel }: { lessonId: string; start: number; title: string; errorLabel: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const last = useRef(start);
  const [error, setError] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const save = (keepalive = false) => {
      const pos = Math.floor(v.currentTime);
      if (Math.abs(pos - last.current) < 5) return;
      last.current = pos;
      void saveProgress({ lessonId, positionSeconds: pos }, keepalive).catch(() => {});
    };
    const onLoaded = () => {
      if (start > 5 && start < v.duration - 10) v.currentTime = start;
    };
    const timer = window.setInterval(() => !v.paused && save(), 15_000);
    const onPause = () => save();
    const onHide = () => document.visibilityState === "hidden" && save(true);
    v.addEventListener("loadedmetadata", onLoaded);
    v.addEventListener("pause", onPause);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.clearInterval(timer);
      v.removeEventListener("loadedmetadata", onLoaded);
      v.removeEventListener("pause", onPause);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [lessonId, start]);

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-ink shadow-card">
      <video
        ref={ref}
        src={`/api/learn/video/${encodeURIComponent(lessonId)}`}
        controls
        playsInline
        preload="metadata"
        controlsList="nodownload"
        disablePictureInPicture={false}
        onContextMenu={(e) => e.preventDefault()}
        onError={() => setError(true)}
        className="aspect-video h-auto w-full bg-ink"
        aria-label={title}
      />
      {error ? (
        <p role="alert" className="bg-white px-4 py-3 text-[14px] text-danger">
          {errorLabel}
        </p>
      ) : null}
    </div>
  );
}
