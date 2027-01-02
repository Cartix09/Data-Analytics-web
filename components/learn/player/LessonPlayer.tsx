"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Captions, Check, Loader2, Maximize, Minimize, Pause, PictureInPicture2, Play, RotateCcw, RotateCw, Volume2, VolumeX } from "lucide-react";
import { saveProgress } from "../Progress";
import { registerPlayer } from "./bus";
import { clock } from "@/lib/notes";
import { fmt } from "@/lib/locale";
import { cn } from "@/lib/cn";

export interface PlayerLabels {
  play: string;
  pause: string;
  mute: string;
  unmute: string;
  volume: string;
  speed: string;
  captions: string;
  captionsOff: string;
  fullscreen: string;
  exitFullscreen: string;
  seek: string;
  back: string;
  forward: string;
  pip: string;
  resumeFrom: string;
  startOver: string;
  nextIn: string;
  playNext: string;
  stay: string;
  completedAuto: string;
  unavailable: string;
  retry: string;
  shortcuts: string;
}

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
/** Share of the video after which the lesson counts as watched. */
const COMPLETE_AT = 0.9;
const SAVE_EVERY = 30_000;
const NEXT_COUNTDOWN = 8;
const PREFS = "anl-player";

type Prefs = { rate?: number; volume?: number; muted?: boolean; captions?: string | null };
const readPrefs = (): Prefs => {
  try {
    return JSON.parse(localStorage.getItem(PREFS) ?? "{}") as Prefs;
  } catch {
    return {};
  }
};
let prefsTimer: ReturnType<typeof setTimeout> | undefined;
/** For the volume slider: saved once the thumb rests, not for every step of a drag. */
const writePrefsSoon = (p: Prefs) => {
  clearTimeout(prefsTimer);
  prefsTimer = setTimeout(() => writePrefs(p), 250);
};
const writePrefs = (p: Prefs) => {
  try {
    localStorage.setItem(PREFS, JSON.stringify({ ...readPrefs(), ...p }));
  } catch {
    // Private mode: preferences last for this page only.
  }
};

/**
 * The lesson video player. A native <video> (so iPhone, iPad, Android and
 * desktop browsers each decode and buffer it their own way) with the
 * website's own controls. Loads only the video's metadata until play is
 * pressed; the server checks access on every range request.
 *
 * Progress: the position is saved every 15 seconds while playing, on pause
 * and when the page is hidden, so the lesson resumes on any device. At 90%
 * the lesson is marked complete. Watched time (real seconds) goes to the
 * student's study activity.
 */
export function LessonPlayer({
  lessonId,
  src,
  title,
  start,
  completed: initiallyCompleted,
  captions,
  preferredCaption,
  next,
  t,
}: {
  lessonId: string;
  src: string;
  title: string;
  start: number;
  completed: boolean;
  captions: { lang: string; src: string; label: string }[];
  /** Caption language to turn on when the student has not chosen yet (null: off). */
  preferredCaption: string | null;
  next: { href: string; title: string } | null;
  t: PlayerLabels;
}) {
  const router = useRouter();
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [waiting, setWaiting] = useState(false);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [rate, setRate] = useState(1);
  const [caption, setCaption] = useState<string | null>(null);
  const [full, setFull] = useState(false);
  const [menu, setMenu] = useState<"speed" | "captions" | null>(null);
  const [chrome, setChrome] = useState(true);
  const [error, setError] = useState(false);
  const [resumed, setResumed] = useState<number | null>(null);
  const [done, setDone] = useState(initiallyCompleted);
  const [flash, setFlash] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [pip, setPip] = useState(false);

  const lastSaved = useRef(start);
  const watched = useRef(0);
  const flashTimer = useRef<number | null>(null);
  // Dragging the seek bar: seeks at most four times a second (each seek to a part not yet
  // loaded is a new request for the video), and once more where the drag ends.
  const scrub = useRef({ active: false, lastSeek: 0, lastInput: 0, pending: null as number | null });
  const scrubbing = () => scrub.current.active && performance.now() - scrub.current.lastInput < 1000;
  const endScrub = () => {
    const sc = scrub.current;
    if (!sc.active) return;
    sc.active = false;
    if (sc.pending !== null && video.current) video.current.currentTime = sc.pending;
    sc.pending = null;
  };
  const tick = useRef<number | null>(null);
  const doneRef = useRef(initiallyCompleted);
  const hideTimer = useRef<number | null>(null);
  const visible = useRef(true);
  const visibleAtDown = useRef(true);

  /* ---------------- Saving ---------------- */

  // Saves while playing (every 30 seconds), on pause, at the end, when the page is hidden or
  // left, and when the player unmounts (going to another lesson in the app). The video element
  // is passed in by the effect, because React clears the ref before the effect's cleanup runs.
  const save = useCallback(
    (opts: { keepalive?: boolean; completed?: boolean; force?: boolean } = {}, el?: HTMLVideoElement | null) => {
      const v = el ?? video.current;
      if (!v) return;
      const pos = Math.floor(v.currentTime);
      const secs = Math.floor(watched.current);
      if (!opts.force && !opts.completed && secs < 1 && Math.abs(pos - lastSaved.current) < 5) return;
      const before = lastSaved.current;
      watched.current -= secs;
      lastSaved.current = pos;
      // A failed save is sent again with the next one.
      const restore = () => {
        watched.current += secs;
        if (lastSaved.current === pos) lastSaved.current = before;
      };
      void saveProgress(
        {
          lessonId,
          positionSeconds: pos,
          ...(Number.isFinite(v.duration) && v.duration > 0 ? { durationSeconds: Math.round(v.duration) } : {}),
          ...(secs > 0 ? { watchedSeconds: secs } : {}),
          ...(opts.completed ? { completed: true } : {}),
        },
        opts.keepalive
      )
        .then((ok) => {
          if (!ok) return restore();
          if (opts.completed) router.refresh();
        })
        .catch(restore);
    },
    [lessonId, router]
  );

  /* ---------------- Video events ---------------- */

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    const p = readPrefs();
    if (p.rate && SPEEDS.includes(p.rate)) v.playbackRate = p.rate;
    if (typeof p.volume === "number") v.volume = Math.min(1, Math.max(0, p.volume));
    if (p.muted) v.muted = true;
    setRate(v.playbackRate);
    setVolume(v.volume);
    setMuted(v.muted);
    const chosen = p.captions === undefined ? preferredCaption : p.captions;
    setCaption(chosen && captions.some((c) => c.lang === chosen) ? chosen : null);
    setPip(typeof document !== "undefined" && "pictureInPictureEnabled" in document && !!document.pictureInPictureEnabled);

    const params = new URLSearchParams(window.location.search);
    const at = Number(params.get("t"));
    const target = Number.isFinite(at) && at > 0 ? at : start;

    const onMeta = () => {
      setDuration(v.duration);
      if (target > 5 && target < v.duration - 10) {
        v.currentTime = target;
        if (!(at > 0)) setResumed(target);
      }
      if (params.get("autoplay") === "1") v.play().catch(() => {});
    };
    const onTime = () => {
      if (!scrubbing()) setTime(v.currentTime);
      if (!v.paused && tick.current !== null) {
        const now = performance.now();
        const d = (now - tick.current) / 1000;
        if (d > 0 && d < 2) watched.current += d;
        tick.current = now;
      }
      if (!doneRef.current && v.duration > 0 && v.currentTime / v.duration >= COMPLETE_AT) {
        doneRef.current = true;
        setDone(true);
        setFlash(true);
        if (flashTimer.current) window.clearTimeout(flashTimer.current);
        flashTimer.current = window.setTimeout(() => setFlash(false), 3500);
        save({ completed: true });
      }
    };
    // A seek reports its time only once data there has loaded (with preload="metadata", not before
    // playing): show the new position at once, for a resume and for taps on the seek bar.
    const onSeeking = () => !scrubbing() && setTime(v.currentTime);
    const onProgress = () => {
      const b = v.buffered;
      for (let i = 0; i < b.length; i++) if (b.start(i) <= v.currentTime + 0.5 && b.end(i) >= v.currentTime) return setBuffered(b.end(i));
      if (b.length) setBuffered(b.end(b.length - 1));
    };
    const onPlay = () => {
      setPlaying(true);
      setStarted(true);
      setCountdown(null);
      setResumed(null);
      tick.current = performance.now();
    };
    const onPause = () => {
      setPlaying(false);
      tick.current = null;
      save();
    };
    const onEnded = () => {
      setPlaying(false);
      tick.current = null;
      save({ force: true });
      if (next) setCountdown(NEXT_COUNTDOWN);
    };
    const onWaiting = () => setWaiting(true);
    const onPlaying = () => setWaiting(false);
    const onError = () => {
      if (v.error) setError(true);
    };
    const onRate = () => setRate(v.playbackRate);
    const onVolume = () => {
      setVolume(v.volume);
      setMuted(v.muted);
    };
    v.addEventListener("loadedmetadata", onMeta);
    const onDuration = () => setDuration(v.duration);
    v.addEventListener("durationchange", onDuration);
    v.addEventListener("timeupdate", onTime);
    v.addEventListener("seeking", onSeeking);
    v.addEventListener("progress", onProgress);
    v.addEventListener("play", onPlay);
    v.addEventListener("pause", onPause);
    v.addEventListener("ended", onEnded);
    v.addEventListener("waiting", onWaiting);
    v.addEventListener("playing", onPlaying);
    v.addEventListener("canplay", onPlaying);
    v.addEventListener("error", onError);
    v.addEventListener("ratechange", onRate);
    v.addEventListener("volumechange", onVolume);
    if (v.readyState >= 1) onMeta();

    const timer = window.setInterval(() => !v.paused && save(), SAVE_EVERY);
    const onHide = () => document.visibilityState === "hidden" && save({ keepalive: true });
    const onLeave = () => save({ keepalive: true });
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onLeave);
    registerPlayer({
      time: () => v.currentTime,
      seek: (s) => {
        v.currentTime = Math.max(0, Math.min(s, v.duration || s));
        box.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
        v.play().catch(() => {});
      },
    });
    return () => {
      save({ keepalive: true }, v);
      window.clearInterval(timer);
      if (flashTimer.current) window.clearTimeout(flashTimer.current);
      v.removeEventListener("durationchange", onDuration);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onLeave);
      registerPlayer(null);
      v.removeEventListener("loadedmetadata", onMeta);
      v.removeEventListener("timeupdate", onTime);
      v.removeEventListener("seeking", onSeeking);
      v.removeEventListener("progress", onProgress);
      v.removeEventListener("play", onPlay);
      v.removeEventListener("pause", onPause);
      v.removeEventListener("ended", onEnded);
      v.removeEventListener("waiting", onWaiting);
      v.removeEventListener("playing", onPlaying);
      v.removeEventListener("canplay", onPlaying);
      v.removeEventListener("error", onError);
      v.removeEventListener("ratechange", onRate);
      v.removeEventListener("volumechange", onVolume);
    };
    // Runs once per lesson: the handlers read the latest values through refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonId]);

  /* ---------------- Captions ---------------- */

  // The chosen track stays "hidden" and its cue is drawn by the player, so it
  // sits above the controls in every browser. In the iPhone's own fullscreen
  // player the system draws it instead.
  const [cue, setCue] = useState("");
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    let native = false;
    const chosen = () => Array.from(v.textTracks).find((tr) => tr.language === caption) ?? null;
    const read = () => {
      const tr = chosen();
      const active = tr?.activeCues ? Array.from(tr.activeCues) : [];
      setCue(active.map((c) => ((c as VTTCue).text ?? "").replace(/<[^>]*>/g, "")).join("\n"));
    };
    const apply = () => {
      for (const tr of Array.from(v.textTracks)) {
        tr.mode = tr.language === caption ? (native ? "showing" : "hidden") : "disabled";
        tr.oncuechange = tr.language === caption ? read : null;
      }
      read();
    };
    const begin = () => ((native = true), apply());
    const end = () => ((native = false), apply());
    apply();
    v.textTracks.addEventListener?.("addtrack", apply);
    v.addEventListener("webkitbeginfullscreen", begin);
    v.addEventListener("webkitendfullscreen", end);
    return () => {
      v.textTracks.removeEventListener?.("addtrack", apply);
      v.removeEventListener("webkitbeginfullscreen", begin);
      v.removeEventListener("webkitendfullscreen", end);
      for (const tr of Array.from(v.textTracks)) tr.oncuechange = null;
    };
  }, [caption]);

  /* ---------------- Next lesson ---------------- */

  useEffect(() => {
    if (countdown === null || !next) return;
    if (countdown <= 0) {
      router.push(`${next.href}?autoplay=1`);
      return;
    }
    const id = window.setTimeout(() => setCountdown((c) => (c === null ? null : c - 1)), 1000);
    return () => window.clearTimeout(id);
  }, [countdown, next, router]);

  /* ---------------- Fullscreen ---------------- */

  useEffect(() => {
    const onChange = () => setFull(!!(document.fullscreenElement ?? (document as Document & { webkitFullscreenElement?: Element }).webkitFullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    document.addEventListener("webkitfullscreenchange", onChange);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      document.removeEventListener("webkitfullscreenchange", onChange);
    };
  }, []);

  const toggleFull = () => {
    const el = box.current as (HTMLDivElement & { webkitRequestFullscreen?: () => void }) | null;
    const v = video.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    const d = document as Document & { webkitExitFullscreen?: () => void; webkitFullscreenElement?: Element };
    if (d.fullscreenElement || d.webkitFullscreenElement) {
      (d.exitFullscreen?.() ?? d.webkitExitFullscreen?.())?.catch?.(() => {});
      return;
    }
    if (el?.requestFullscreen && document.fullscreenEnabled) el.requestFullscreen().catch(() => {});
    else if (el?.webkitRequestFullscreen) el.webkitRequestFullscreen();
    // iPhone: only the video itself can go full screen (the system player).
    else v?.webkitEnterFullscreen?.();
  };

  /* ---------------- Controls ---------------- */

  const toggle = () => {
    const v = video.current;
    if (!v) return;
    if (v.paused || v.ended) v.play().catch(() => {});
    else v.pause();
  };
  const skip = (s: number) => {
    const v = video.current;
    if (v) v.currentTime = Math.max(0, Math.min(v.currentTime + s, v.duration || v.currentTime + s));
  };
  const setSpeed = (r: number) => {
    if (video.current) video.current.playbackRate = r;
    writePrefs({ rate: r });
    setMenu(null);
  };
  const chooseCaption = (lang: string | null) => {
    setCaption(lang);
    writePrefs({ captions: lang });
    setMenu(null);
  };
  const toggleMute = () => {
    const v = video.current;
    if (!v) return;
    v.muted = !v.muted;
    if (!v.muted && v.volume === 0) v.volume = 0.6;
    writePrefs({ muted: v.muted, volume: v.volume });
  };

  const poke = useCallback(() => {
    setChrome(true);
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setChrome(false), 2600);
  }, []);
  useEffect(() => () => void (hideTimer.current && window.clearTimeout(hideTimer.current)), []);
  const showChrome = chrome || !playing || menu !== null || waiting;
  visible.current = showChrome;

  const onKey = (e: { key: string; target: EventTarget | null; metaKey: boolean; ctrlKey: boolean; altKey: boolean; preventDefault(): void }, page = false) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const target = e.target as HTMLElement;
    // From the page itself, only while the player can be seen: otherwise space scrolls as usual.
    if (page) {
      const r = box.current?.getBoundingClientRect();
      if (!r || r.bottom < 80 || r.top > window.innerHeight - 80) return;
    }
    const seekBar = target.dataset.seek !== undefined;
    const inRange = target.tagName === "INPUT" && !seekBar;
    const k = e.key.toLowerCase();
    const handled = (() => {
      if (k === " " || k === "k") return !(target.tagName === "BUTTON" && k === " ") && (toggle(), true);
      if (k === "j") return skip(-10), true;
      if (k === "l") return skip(10), true;
      if (!inRange && k === "arrowleft") return skip(-5), true;
      if (!inRange && k === "arrowright") return skip(5), true;
      if (k === "m") return toggleMute(), true;
      if (k === "f") return toggleFull(), true;
      if (k === "c" && captions.length) return chooseCaption(caption ? null : (captions[0]?.lang ?? null)), true;
      if (k === "escape" && menu) return setMenu(null), true;
      return false;
    })();
    if (handled) {
      e.preventDefault();
      poke();
    }
  };

  // After the big play button disappears, focus falls back to the page:
  // shortcuts still work then, as on any video site, but never while typing.
  const keyRef = useRef(onKey);
  keyRef.current = onKey;
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.target === document.body && !e.defaultPrevented) keyRef.current(e, true);
    };
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, []);

  const pct = (n: number) => (duration > 0 ? `${Math.min(100, (n / duration) * 100)}%` : "0%");
  const iconBtn = "grid h-10 w-10 shrink-0 place-items-center rounded-md text-white/90 transition-[background-color,transform] duration-150 hover:bg-white/10 hover:text-white active:scale-[0.94] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent";

  return (
    <div
      ref={box}
      tabIndex={-1}
      onKeyDown={onKey}
      onPointerMove={poke}
      onPointerDownCapture={() => {
        visibleAtDown.current = visible.current;
        poke();
      }}
      onFocus={poke}
      className={cn("group/player relative isolate w-full select-none overflow-hidden bg-black outline-none", full ? "h-full" : "aspect-video max-h-[calc(100dvh-7.5rem)]", !showChrome && "cursor-none")}
      aria-label={title}
      role="region"
    >
      <video
        ref={video}
        src={src}
        playsInline
        preload="metadata"
        controlsList="nodownload noremoteplayback"
        disableRemotePlayback
        onContextMenu={(e) => e.preventDefault()}
        onClick={(e) => {
          // Touch: the first tap shows the controls, the next one plays or pauses.
          if ((e.nativeEvent as PointerEvent).pointerType === "touch" && !visibleAtDown.current) return;
          toggle();
        }}
        className="lp-video absolute inset-0 h-full w-full object-contain"
        data-lesson-video
      >
        {captions.map((c) => (
          <track key={c.lang} kind="subtitles" srcLang={c.lang} label={c.label} src={c.src} />
        ))}
      </video>

      {caption && cue ? (
        <div
          aria-hidden
          className={cn(
            // Raised above the controls with a transform (4rem = 5.25rem - 1.25rem), so the move is composited, not laid out every frame.
            "pointer-events-none absolute inset-x-0 bottom-5 z-[5] flex justify-center px-4 transition-transform duration-200 ease-out",
            showChrome ? "-translate-y-16" : "translate-y-0",
            full ? "text-[clamp(1.1rem,2.4vw,2rem)]" : "text-[clamp(0.9rem,2.1vw,1.45rem)]"
          )}
        >
          <p className="max-w-[min(48rem,92%)] whitespace-pre-line rounded bg-black/80 px-3 py-1 text-center font-medium leading-snug text-white">{cue}</p>
        </div>
      ) : null}

      {/* Big play button before the first play, and while paused with nothing else on screen. */}
      {!playing && !error && countdown === null ? (
        <button type="button" onClick={toggle} aria-label={t.play} className="absolute inset-0 z-10 grid place-items-center bg-black/25 transition-colors hover:bg-black/15">
          <span className="grid h-[4.5rem] w-[4.5rem] place-items-center rounded-full bg-accent text-ink shadow-lg transition-transform duration-150 active:scale-95">
            <Play className="ml-1 h-8 w-8" fill="currentColor" aria-hidden />
          </span>
        </button>
      ) : null}

      {waiting && playing ? (
        <span className="pointer-events-none absolute inset-0 z-10 grid place-items-center" aria-hidden>
          <Loader2 className="h-10 w-10 animate-spin text-white/85" />
        </span>
      ) : null}

      {resumed !== null && !started ? (
        <div className="absolute left-3 top-3 z-20 flex items-center gap-3 rounded-md bg-black/75 px-3 py-2 text-[13px] text-white">
          <span className="tabular">{fmt(t.resumeFrom, { time: clock(resumed) })}</span>
          <button
            type="button"
            className="font-semibold text-accent underline-offset-4 hover:underline"
            onClick={() => {
              if (video.current) video.current.currentTime = 0;
              setResumed(null);
            }}
          >
            {t.startOver}
          </button>
        </div>
      ) : null}

      {flash ? (
        <div role="status" className="absolute right-3 top-3 z-20 flex items-center gap-2 rounded-md bg-accent px-3 py-2 text-[13px] font-semibold text-ink">
          <Check className="h-4 w-4" aria-hidden />
          {t.completedAuto}
        </div>
      ) : (
        <span className="sr-only" role="status">
          {done ? t.completedAuto : ""}
        </span>
      )}

      {error ? (
        <div role="alert" className="absolute inset-0 z-30 grid place-items-center bg-black/85 p-6 text-center">
          <div className="max-w-md">
            <p className="text-[15px] leading-relaxed text-white">{t.unavailable}</p>
            <button
              type="button"
              className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-md bg-white px-4 text-[14px] font-semibold text-ink"
              onClick={() => {
                setError(false);
                video.current?.load();
              }}
            >
              <RotateCw className="h-4 w-4" aria-hidden />
              {t.retry}
            </button>
          </div>
        </div>
      ) : null}

      {countdown !== null && next ? (
        <div className="absolute inset-0 z-30 grid place-items-center bg-black/80 p-6 text-center">
          <div className="max-w-md">
            <p className="text-[14px] tabular text-white/75" aria-live="polite">
              {fmt(t.nextIn, { n: countdown })}
            </p>
            <p className="mt-2 text-[18px] font-semibold text-white">{next.title}</p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button type="button" onClick={() => router.push(`${next.href}?autoplay=1`)} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-accent px-5 text-[14.5px] font-semibold text-ink">
                <Play className="h-4 w-4" fill="currentColor" aria-hidden />
                {t.playNext}
              </button>
              <button type="button" onClick={() => setCountdown(null)} className="inline-flex min-h-11 items-center rounded-md border border-white/30 px-5 text-[14.5px] font-medium text-white hover:bg-white/10">
                {t.stay}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Control bar */}
      <div
        className={cn(
          "absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/85 via-black/50 to-transparent px-2 pb-1.5 pt-10 transition-opacity duration-200 sm:px-3",
          showChrome ? "opacity-100" : "pointer-events-none opacity-0"
        )}
      >
        <div className="relative mx-1 h-[18px]">
          <div className="pointer-events-none absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 overflow-hidden rounded-full bg-white/25">
            <div className="absolute inset-y-0 left-0 bg-white/35" style={{ width: pct(buffered) }} />
            <div className="absolute inset-y-0 left-0 bg-accent" style={{ width: pct(time) }} />
          </div>
          <input
            type="range"
            className="lp-range absolute inset-0"
            data-seek
            min={0}
            max={duration || 0}
            step={0.1}
            value={Math.min(time, duration || 0)}
            aria-label={t.seek}
            aria-valuetext={`${clock(time)} / ${clock(duration)}`}
            onPointerDown={() => {
              scrub.current.active = true;
              const end = () => {
                window.removeEventListener("pointerup", end);
                window.removeEventListener("pointercancel", end);
                endScrub();
              };
              window.addEventListener("pointerup", end);
              window.addEventListener("pointercancel", end);
            }}
            onBlur={endScrub}
            onChange={(e) => {
              const s = Number(e.target.value);
              const sc = scrub.current;
              const now = performance.now();
              setTime(s);
              sc.lastInput = now;
              if (!sc.active || now - sc.lastSeek >= 250) {
                const v = video.current;
                if (v) v.currentTime = s;
                sc.lastSeek = now;
                sc.pending = null;
              } else sc.pending = s;
            }}
          />
        </div>
        <div className="flex items-center gap-0.5 text-white">
          <button type="button" className={iconBtn} onClick={toggle} aria-label={playing ? t.pause : t.play}>
            {playing ? <Pause className="h-5 w-5" fill="currentColor" aria-hidden /> : <Play className="h-5 w-5" fill="currentColor" aria-hidden />}
          </button>
          <button type="button" className={cn(iconBtn, "hidden min-[400px]:grid")} onClick={() => skip(-10)} aria-label={t.back}>
            <RotateCcw className="h-[18px] w-[18px]" aria-hidden />
          </button>
          <button type="button" className={cn(iconBtn, "hidden min-[400px]:grid")} onClick={() => skip(10)} aria-label={t.forward}>
            <RotateCw className="h-[18px] w-[18px]" aria-hidden />
          </button>
          <button type="button" className={iconBtn} onClick={toggleMute} aria-label={muted || volume === 0 ? t.unmute : t.mute}>
            {muted || volume === 0 ? <VolumeX className="h-5 w-5" aria-hidden /> : <Volume2 className="h-5 w-5" aria-hidden />}
          </button>
          {/* Volume is set by the buttons on phones and tablets, so the slider shows only with a mouse. */}
          <div className="hidden w-20 [@media(hover:hover)_and_(pointer:fine)]:block">
            <div className="relative h-[18px]">
              <div className="pointer-events-none absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 overflow-hidden rounded-full bg-white/25">
                <div className="absolute inset-y-0 left-0 bg-white" style={{ width: `${(muted ? 0 : volume) * 100}%` }} />
              </div>
              <input
                type="range"
                className="lp-range absolute inset-0"
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                aria-label={t.volume}
                onChange={(e) => {
                  const v = video.current;
                  if (!v) return;
                  v.volume = Number(e.target.value);
                  v.muted = v.volume === 0;
                  writePrefsSoon({ volume: v.volume, muted: v.muted });
                }}
              />
            </div>
          </div>
          <span className="ml-2 whitespace-nowrap text-[12.5px] tabular text-white/85 sm:text-[13px]">
            {clock(time)} <span className="text-white/50">/ {clock(duration)}</span>
          </span>
          <span className="flex-1" />
          <Menu
            open={menu === "speed"}
            onOpen={() => setMenu(menu === "speed" ? null : "speed")}
            label={t.speed}
            button={<span className="px-1 text-[13px] font-semibold tabular">{rate}×</span>}
            className={iconBtn}
          >
            {SPEEDS.map((s) => (
              <MenuItem key={s} checked={rate === s} onSelect={() => setSpeed(s)}>
                {s === 1 ? "1×" : `${s}×`}
              </MenuItem>
            ))}
          </Menu>
          {captions.length ? (
            <Menu open={menu === "captions"} onOpen={() => setMenu(menu === "captions" ? null : "captions")} label={t.captions} button={<Captions className={cn("h-5 w-5", caption && "text-accent")} aria-hidden />} className={iconBtn}>
              <MenuItem checked={caption === null} onSelect={() => chooseCaption(null)}>
                {t.captionsOff}
              </MenuItem>
              {captions.map((c) => (
                <MenuItem key={c.lang} checked={caption === c.lang} onSelect={() => chooseCaption(c.lang)}>
                  {c.label}
                </MenuItem>
              ))}
            </Menu>
          ) : null}
          {pip ? (
            <button
              type="button"
              className={cn(iconBtn, "hidden sm:grid")}
              aria-label={t.pip}
              onClick={() => {
                const v = video.current;
                if (!v) return;
                if (document.pictureInPictureElement) document.exitPictureInPicture().catch(() => {});
                else v.requestPictureInPicture?.().catch(() => {});
              }}
            >
              <PictureInPicture2 className="h-5 w-5" aria-hidden />
            </button>
          ) : null}
          <button type="button" className={iconBtn} onClick={toggleFull} aria-label={full ? t.exitFullscreen : t.fullscreen}>
            {full ? <Minimize className="h-5 w-5" aria-hidden /> : <Maximize className="h-5 w-5" aria-hidden />}
          </button>
        </div>
      </div>
      <p className="sr-only">{t.shortcuts}</p>
    </div>
  );
}

function Menu({ open, onOpen, label, button, className, children }: { open: boolean; onOpen: () => void; label: string; button: React.ReactNode; className: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const toggleRef = useRef(onOpen);
  toggleRef.current = onOpen;
  // Only when the menu opens: the player re-renders several times a second while playing.
  useEffect(() => {
    if (!open) return;
    const first = ref.current?.querySelector<HTMLElement>("[role=menuitemradio][aria-checked=true]") ?? ref.current?.querySelector<HTMLElement>("[role=menuitemradio]");
    first?.focus();
    const close = (e: MouseEvent) => !ref.current?.parentElement?.contains(e.target as Node) && toggleRef.current();
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);
  return (
    <div className="relative">
      <button type="button" className={cn(className, "w-auto min-w-10 px-1.5")} aria-haspopup="menu" aria-expanded={open} aria-label={label} onClick={onOpen}>
        {button}
      </button>
      {open ? (
        <div
          ref={ref}
          role="menu"
          aria-label={label}
          onKeyDown={(e) => {
            const items = Array.from(ref.current?.querySelectorAll<HTMLElement>("[role=menuitemradio]") ?? []);
            const i = items.indexOf(document.activeElement as HTMLElement);
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              e.stopPropagation();
              items[(i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus();
            }
          }}
          className="absolute bottom-[calc(100%+6px)] right-0 z-40 min-w-[9.5rem] origin-bottom-right rounded-lg border border-white/10 bg-ink-2/95 p-1 text-[14px] text-white shadow-panel backdrop-blur"
        >
          <p className="px-3 pb-1 pt-1.5 text-[12px] text-white/60">{label}</p>
          {children}
        </div>
      ) : null}
    </div>
  );
}

function MenuItem({ checked, onSelect, children }: { checked: boolean; onSelect: () => void; children: React.ReactNode }) {
  return (
    <button type="button" role="menuitemradio" aria-checked={checked} onClick={onSelect} className="flex w-full items-center justify-between gap-4 rounded-md px-3 py-2 text-left tabular hover:bg-white/10 focus-visible:bg-white/10 focus-visible:outline-none">
      {children}
      {checked ? <Check className="h-4 w-4 text-accent" aria-hidden /> : null}
    </button>
  );
}
