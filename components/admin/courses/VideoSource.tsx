"use client";

import Link from "@/components/ui/DynamicLink";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, ExternalLink, FolderSearch, Loader2, Play } from "lucide-react";
import { setLessonVideo, setLessonVideoSource } from "@/app/admin/actions/courses";
import { checkDriveVideo, setVideoDelivery } from "@/app/admin/actions/learning";
import { drivePreviewUrl, driveViewUrl, parseDriveFileId, parseYouTubeId, toEmbed, youTubeEmbedUrl, youTubeWatchUrl, type VideoProvider } from "@/lib/video";
import { ActionButton } from "../client";
import { Uploader } from "../Uploader";
import { useToast } from "../toast";
import { Badge, btn, Card, fmtBytes, inputBase, inputCls } from "../ui";
import { cn } from "@/lib/cn";

export interface VideoSourceProps {
  lessonId: string;
  provider: VideoProvider;
  videoRef: string | null;
  videoUrl: string | null;
  upload: { id: string; filename: string; size: number } | null;
  privateVideos: { id: string; filename: string; size: number }[];
  accept: string;
  /** Drive sharing for this lesson's file (when it is a Drive video). */
  sharing: { granted: number; pending: number; revoke: number } | null;
  /** Google Picker, when the Drive API is connected and the Picker is configured. */
  picker: { clientId: string; apiKey: string; appId: string } | null;
  published: boolean;
  /** How a Drive video reaches students: through the website ("stream") or Drive's player ("embed"). */
  delivery: "embed" | "stream";
  /** Google Drive is connected on the Video sharing page: needed to stream through the website. */
  driveConnected: boolean;
  /** The last time Google refused to stream a video, in plain words. */
  streamError: { at: number; message: string } | null;
}

const OPTIONS: { value: Exclude<VideoProvider, "none">; label: string; hint: string }[] = [
  { value: "gdrive", label: "Google Drive", hint: "Free. The file stays private in your Drive and plays in the website's player. Google limits how often one file can be played per day." },
  { value: "r2", label: "Private upload", hint: "Most reliable on every device. Free up to 10 GB, then about US$0.015 per GB a month (about US$0.60 for 50 GB)." },
  { value: "youtube", label: "YouTube", hint: "Not private: anyone with the link can watch. Suits free previews only." },
  { value: "external", label: "Other player", hint: "Vimeo, Bunny Stream, Mux or another https player link." },
];

export function VideoSource(p: VideoSourceProps) {
  const toast = useToast();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [choice, setChoice] = useState<Exclude<VideoProvider, "none">>(p.provider === "none" ? "gdrive" : p.provider);
  const [drive, setDrive] = useState(p.provider === "gdrive" && p.videoRef ? driveViewUrl(p.videoRef) : "");
  const [yt, setYt] = useState(p.provider === "youtube" && p.videoRef ? youTubeWatchUrl(p.videoRef) : "");
  const [ext, setExt] = useState(p.videoUrl ?? "");
  const [preview, setPreview] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [info, setInfo] = useState<{ name: string; size: number | null; durationSeconds: number | null; linkShared: boolean } | null>(null);
  const [checking, setChecking] = useState(false);
  // Saved straight away: shows the choice at once, and the saved one after the refresh.
  const [delivery, setDelivery] = useState(p.delivery);
  useEffect(() => setDelivery(p.delivery), [p.delivery]);
  const check = async () => {
    setChecking(true);
    const r = await checkDriveVideo(p.lessonId);
    setChecking(false);
    if (!r.ok) return toast("error", r.error);
    if (r.data) setInfo(r.data);
  };

  const call = (fn: () => Promise<{ ok: boolean; error?: string; message?: string }>) =>
    start(async () => {
      const r = await fn();
      if (!r.ok) toast("error", r.error ?? "Not saved.");
      else {
        if (r.message) toast("success", r.message);
        router.refresh();
      }
    });

  const driveParsed = drive.trim() ? parseDriveFileId(drive) : null;
  const ytParsed = yt.trim() ? parseYouTubeId(yt) : null;
  const extOk = /^https:\/\/[^\s]+$/.test(ext.trim());
  const current = (v: VideoProvider) => p.provider === v;

  const pick = async () => {
    if (!p.picker) return;
    setPicking(true);
    try {
      const id = await pickFromDrive(p.picker);
      if (id) {
        setDrive(driveViewUrl(id));
        call(() => setLessonVideoSource(p.lessonId, "gdrive", id));
      }
    } catch {
      toast("error", "Google Drive could not be opened. Allow pop-ups for this site and try again.");
    } finally {
      setPicking(false);
    }
  };

  return (
    <Card title="Video" description="Where this lesson's video plays from. Students see it only if their enrollment opens this module.">
      <fieldset>
        <legend className="sr-only">Video source</legend>
        <div className="space-y-1.5">
          {OPTIONS.map((o) => (
            <label key={o.value} className={cn("flex cursor-pointer items-start gap-2.5 rounded-md border px-3 py-2.5 text-[13.5px]", choice === o.value ? "border-ink bg-paper/60" : "border-line hover:border-line-strong")}>
              <input type="radio" name="video-provider" value={o.value} checked={choice === o.value} onChange={() => (setChoice(o.value), setPreview(null))} className="mt-0.5 accent-[#0b6f80]" />
              <span className="min-w-0">
                <span className="flex flex-wrap items-center gap-2 font-medium">
                  {o.label}
                  {current(o.value) ? <Badge tone="success">In use</Badge> : null}
                </span>
                <span className="block text-[12.5px] text-fg-subtle">{o.hint}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-4 border-t border-line pt-4">
        {choice === "gdrive" ? (
          <div className="space-y-3">
            <label htmlFor="drive-link" className="block text-[13px] font-medium">
              Google Drive link of the video
            </label>
            <input id="drive-link" value={drive} onChange={(e) => (setDrive(e.target.value), setPreview(null), setInfo(null))} placeholder="https://drive.google.com/file/d/..." className={inputCls} aria-invalid={driveParsed?.ok === false || undefined} aria-describedby="drive-help" />
            <p id="drive-help" className={cn("text-[12.5px]", driveParsed?.ok === false ? "text-danger" : "text-fg-subtle")} role={driveParsed?.ok === false ? "alert" : undefined}>
              {driveParsed?.ok === false ? driveParsed.error : driveParsed?.ok ? `File id: ${driveParsed.id}` : "In Drive: right-click the video, Share, Copy link. General access must stay Restricted."}
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={btn("primary", "sm")} disabled={pending || !driveParsed?.ok} onClick={() => driveParsed?.ok && call(() => setLessonVideoSource(p.lessonId, "gdrive", driveParsed.id))}>
                {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : null}
                Save video
              </button>
              <button type="button" className={btn("secondary", "sm")} disabled={!driveParsed?.ok} onClick={() => driveParsed?.ok && setPreview(drivePreviewUrl(driveParsed.id))}>
                <Play className="h-3.5 w-3.5" aria-hidden /> Preview
              </button>
              {driveParsed?.ok ? (
                <a href={driveViewUrl(driveParsed.id)} target="_blank" rel="noopener noreferrer" className={btn("ghost", "sm")}>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden /> Open in Drive
                </a>
              ) : null}
              {p.picker ? (
                <button type="button" className={btn("secondary", "sm")} disabled={picking || pending} onClick={pick}>
                  {picking ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <FolderSearch className="h-3.5 w-3.5" aria-hidden />} Choose from Google Drive
                </button>
              ) : null}
            </div>
            {p.picker ? <p className="text-[12px] text-fg-subtle">The website can only stream or share videos chosen with Choose from Google Drive (once per video).</p> : null}

            {current("gdrive") ? (
              <fieldset className="rounded-md border border-line p-3">
                <legend className="px-1 text-[13px] font-medium">How students watch</legend>
                <div className="space-y-1.5">
                  {(
                    [
                      ["stream", "In the website's player", "Students need no Google account and never see Drive. Resume, speeds and captions work."],
                      ["embed", "In Google Drive's player", "Each student's Google account is shared on the file. Students must be signed in to that account."],
                    ] as const
                  ).map(([value, label, hint]) => (
                    <label key={value} className={cn("flex cursor-pointer items-start gap-2.5 rounded-md px-2 py-1.5 text-[13px]", delivery === value ? "bg-paper/70" : "hover:bg-paper/40", value === "stream" && !p.driveConnected && "cursor-not-allowed opacity-60")}>
                      <input
                        type="radio"
                        name="video-delivery"
                        checked={delivery === value}
                        disabled={pending || (value === "stream" && !p.driveConnected)}
                        onChange={() => {
                          const before = delivery;
                          setDelivery(value);
                          call(async () => {
                            const r = await setVideoDelivery(p.lessonId, value);
                            if (!r.ok) setDelivery(before);
                            return r;
                          });
                        }}
                        className="mt-0.5 accent-[#0b6f80]"
                      />
                      <span>
                        <span className="font-medium">{label}</span>
                        <span className="block text-[12px] text-fg-subtle">{hint}</span>
                      </span>
                    </label>
                  ))}
                </div>
                {!p.driveConnected ? (
                  <p className="mt-2 text-[12px] text-fg-muted">
                    To play videos in the website&apos;s player, connect Google Drive on the{" "}
                    <Link href="/admin/drive" className="font-medium text-accent-ink hover:underline">
                      Video sharing
                    </Link>{" "}
                    page.
                  </p>
                ) : null}
                {p.delivery === "stream" && p.streamError ? (
                  <p role="status" className="mt-2 flex gap-2 rounded-md border border-warning/40 bg-warning/5 px-2.5 py-2 text-[12px] leading-relaxed">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7a5410]" aria-hidden />
                    <span>
                      {new Date(p.streamError.at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}: {p.streamError.message}
                    </span>
                  </p>
                ) : null}
                {p.driveConnected ? (
                  <div className="mt-3 border-t border-line pt-3">
                    <button type="button" className={btn("secondary", "sm")} disabled={checking} onClick={check}>
                      {checking ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />} Check the file
                    </button>
                    {info ? (
                      <div role="status" className="mt-2 space-y-1.5 text-[12.5px]">
                        <p className="text-fg-muted">
                          {info.name}
                          {info.size ? `, ${fmtBytes(info.size)}` : ""}
                          {info.durationSeconds ? `, ${Math.floor(info.durationSeconds / 60)} min ${info.durationSeconds % 60} s` : ""}
                        </p>
                        {info.linkShared ? (
                          <p className="flex gap-2 rounded-md border border-danger/30 bg-danger/5 px-2.5 py-2 leading-relaxed">
                            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-danger" aria-hidden />
                            <span>Anyone with the link can open this file in Drive. In Drive, set General access to Restricted: the website still streams it to enrolled students.</span>
                          </p>
                        ) : (
                          <p className="text-success">Private in Drive: only the website and people you shared it with can open it.</p>
                        )}
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </fieldset>
            ) : null}

            {current("gdrive") && p.delivery === "embed" && p.sharing ? (
              <p className="rounded-md bg-paper/70 px-3 py-2 text-[12.5px] text-fg-muted">
                Shared with {p.sharing.granted} Google {p.sharing.granted === 1 ? "account" : "accounts"}
                {p.sharing.pending ? `, ${p.sharing.pending} waiting to be shared` : ""}
                {p.sharing.revoke ? `, ${p.sharing.revoke} to remove` : ""}.{" "}
                <Link href="/admin/drive" className="font-medium text-accent-ink hover:underline">
                  Video sharing
                </Link>
              </p>
            ) : null}
            <p className="text-[12px] text-fg-subtle">The preview works when this browser is signed in to a Google account that can open the file.</p>
          </div>
        ) : null}

        {choice === "youtube" ? (
          <div className="space-y-3">
            <p className="flex gap-2 rounded-md border border-warning/40 bg-warning/5 px-3 py-2.5 text-[12.5px] leading-relaxed">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7a5410]" aria-hidden />
              <span>
                YouTube is not private. An unlisted video can be watched by anyone who has the link, including people who were never enrolled or whose access ended. Use Google Drive or a private upload for paid lessons; YouTube suits free previews.
              </span>
            </p>
            <label htmlFor="yt-link" className="block text-[13px] font-medium">
              YouTube link
            </label>
            <input id="yt-link" value={yt} onChange={(e) => (setYt(e.target.value), setPreview(null))} placeholder="https://www.youtube.com/watch?v=..." className={inputCls} aria-invalid={ytParsed?.ok === false || undefined} />
            {ytParsed?.ok === false ? (
              <p className="text-[12.5px] text-danger" role="alert">
                {ytParsed.error}
              </p>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <button type="button" className={btn("primary", "sm")} disabled={pending || !ytParsed?.ok} onClick={() => ytParsed?.ok && call(() => setLessonVideoSource(p.lessonId, "youtube", ytParsed.id))}>
                Save video
              </button>
              <button type="button" className={btn("secondary", "sm")} disabled={!ytParsed?.ok} onClick={() => ytParsed?.ok && setPreview(youTubeEmbedUrl(ytParsed.id))}>
                <Play className="h-3.5 w-3.5" aria-hidden /> Preview
              </button>
            </div>
          </div>
        ) : null}

        {choice === "r2" ? (
          <div>
            {p.upload ? (
              <div className="rounded-md border border-line bg-paper/50 p-3">
                <p className="truncate text-[14px] font-medium">{p.upload.filename}</p>
                <p className="text-[12.5px] text-fg-subtle">{fmtBytes(p.upload.size)}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {!current("r2") ? (
                    <button type="button" className={btn("primary", "sm")} disabled={pending} onClick={() => call(() => setLessonVideoSource(p.lessonId, "r2", ""))}>
                      Use this upload
                    </button>
                  ) : null}
                  <a href={`/api/admin/media/${p.upload.id}`} target="_blank" rel="noopener noreferrer" className={btn("secondary", "sm")}>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden /> Watch
                  </a>
                  <ActionButton action={() => setLessonVideo(p.lessonId, null)} variant="ghost" confirm={{ title: "Remove the upload from this lesson?", body: "The file stays in the media library and can be attached again.", confirmLabel: "Remove" }}>
                    Remove
                  </ActionButton>
                </div>
              </div>
            ) : (
              <p className="mb-3 text-[13.5px] text-fg-muted">No uploaded video yet.</p>
            )}
            <div className="mt-4">
              <Uploader bucket="private" accept={p.accept} multiple={false} compact label={p.upload ? "Replace with a new upload (MP4 recommended)" : "Upload the lesson video (MP4 recommended)"} onUploaded={(m) => call(() => setLessonVideo(p.lessonId, m.id))} />
            </div>
            {p.privateVideos.length ? (
              <div className="mt-4">
                <label htmlFor="pick-video" className="mb-1.5 block text-[13px] font-medium">
                  Or use a video already in the library
                </label>
                <select id="pick-video" value="" onChange={(e) => e.target.value && call(() => setLessonVideo(p.lessonId, e.target.value))} className={cn(inputBase, "block h-9 w-full px-3 text-[13.5px]")}>
                  <option value="">Choose a video...</option>
                  {p.privateVideos.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.filename} ({fmtBytes(v.size)})
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
          </div>
        ) : null}

        {choice === "external" ? (
          <div className="space-y-3">
            <label htmlFor="ext-link" className="block text-[13px] font-medium">
              Player link
            </label>
            <input id="ext-link" type="url" value={ext} onChange={(e) => (setExt(e.target.value.trim()), setPreview(null))} placeholder="https://" className={inputCls} />
            <p className="text-[12.5px] text-fg-subtle">Privacy follows that service&apos;s own settings. Links the portal cannot embed open in a new tab.</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={btn("primary", "sm")} disabled={pending || !extOk} onClick={() => call(() => setLessonVideoSource(p.lessonId, "external", ext))}>
                Save video
              </button>
              <button type="button" className={btn("secondary", "sm")} disabled={!toEmbed(ext)} onClick={() => setPreview(toEmbed(ext))}>
                <Play className="h-3.5 w-3.5" aria-hidden /> Preview
              </button>
            </div>
          </div>
        ) : null}

        {preview ? (
          <div className="relative mt-4 aspect-video overflow-hidden rounded-md border border-line bg-ink">
            <iframe src={preview} title="Video preview" className="absolute inset-0 h-full w-full" allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
          </div>
        ) : null}

        {p.provider !== "none" ? (
          <div className="mt-4 border-t border-line pt-3">
            <ActionButton action={() => setLessonVideoSource(p.lessonId, "none", "")} variant="ghost" confirm={{ title: "Remove the video from this lesson?", body: p.published ? "Unpublish the lesson first: a published video lesson needs a video." : "The lesson will have no video. Drive files and uploads themselves are not deleted.", confirmLabel: "Remove video" }}>
              Remove video from lesson
            </ActionButton>
          </div>
        ) : null}
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Google Picker                                                       */
/* ------------------------------------------------------------------ */

type G = {
  accounts: { oauth2: { initTokenClient: (c: { client_id: string; scope: string; callback: (r: { access_token?: string; error?: string }) => void; error_callback?: (e: unknown) => void }) => { requestAccessToken: (o?: { prompt?: string }) => void } } };
  picker: Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
};

function loadScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const s = document.createElement("script");
    s.src = src;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(`Could not load ${src}`));
    document.head.appendChild(s);
  });
}

/**
 * Opens the Google Picker. The access token comes from Google straight to
 * this browser (Google Identity Services), for the Google account signed
 * in here, and lives only in this page's memory. The server's stored
 * access never reaches the browser. Picking a file is what gives the
 * website (drive.file) the right to share that one file.
 */
async function pickFromDrive(cfg: { clientId: string; apiKey: string; appId: string }): Promise<string | null> {
  await Promise.all([loadScript("https://accounts.google.com/gsi/client"), loadScript("https://apis.google.com/js/api.js")]);
  const w = window as unknown as { gapi: { load: (n: string, cb: () => void) => void }; google: G };
  await new Promise<void>((r) => w.gapi.load("picker", () => r()));
  const token = await new Promise<string>((resolve, reject) => {
    const client = w.google.accounts.oauth2.initTokenClient({
      client_id: cfg.clientId,
      scope: "https://www.googleapis.com/auth/drive.file",
      callback: (r) => (r.access_token ? resolve(r.access_token) : reject(new Error(r.error ?? "denied"))),
      error_callback: reject,
    });
    client.requestAccessToken({ prompt: "" });
  });
  const P = w.google.picker;
  return new Promise((resolve) => {
    const view = new P.DocsView(P.ViewId.DOCS_VIDEOS).setIncludeFolders(true).setSelectFolderEnabled(false);
    const picker = new P.PickerBuilder()
      .setAppId(cfg.appId)
      .setDeveloperKey(cfg.apiKey)
      .setOAuthToken(token)
      .setTitle("Choose the lesson video")
      .addView(view)
      .setCallback((d: { action: string; docs?: { id: string }[] }) => {
        if (d.action === P.Action.PICKED) resolve(d.docs?.[0]?.id ?? null);
        else if (d.action === P.Action.CANCEL) resolve(null);
      })
      .build();
    picker.setVisible(true);
  });
}
