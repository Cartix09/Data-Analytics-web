/**
 * Turns a stored video link into an embeddable player URL. Unknown hosts
 * return null and the lesson shows an "open video" link instead.
 */
export function toEmbed(url: string | undefined): string | null {
  if (!url) return null;
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^www\./, "");
  if (host === "youtube.com" || host === "m.youtube.com") {
    const id = u.searchParams.get("v") || u.pathname.match(/\/(?:embed|shorts)\/([\w-]{6,})/)?.[1];
    return id ? `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1` : null;
  }
  if (host === "youtu.be") return `https://www.youtube-nocookie.com/embed/${u.pathname.slice(1)}?rel=0&modestbranding=1`;
  if (host === "vimeo.com") {
    const [, id, hash] = u.pathname.split("/");
    return /^\d+$/.test(id ?? "") ? `https://player.vimeo.com/video/${id}${hash ? `?h=${hash}` : ""}` : null;
  }
  if (host === "player.vimeo.com") return url;
  if (host === "drive.google.com") {
    const id = u.pathname.match(/\/file\/d\/([\w-]+)/)?.[1] || u.searchParams.get("id");
    return id ? `https://drive.google.com/file/d/${id}/preview` : null;
  }
  if (host === "iframe.mediadelivery.net" || host === "player.mediadelivery.net") return url;
  if (host === "stream.mux.com") {
    const id = u.pathname.replace(/^\//, "").replace(/\.m3u8$/, "");
    return id ? `https://player.mux.com/${id}` : null;
  }
  if (host === "player.mux.com") return url;
  return null;
}

/* ------------------------------------------------------------------ */
/* Lesson video providers                                              */
/* ------------------------------------------------------------------ */

export const VIDEO_PROVIDERS = ["none", "gdrive", "youtube", "r2", "external"] as const;
export type VideoProvider = (typeof VIDEO_PROVIDERS)[number];

export type ParseResult = { ok: true; id: string } | { ok: false; error: string };

/** Google Drive file ids: letters, digits, "-" and "_"; 25 to 80 characters in practice. */
const DRIVE_ID = /^[A-Za-z0-9_-]{25,80}$/;
const DRIVE_HOSTS = new Set(["drive.google.com", "docs.google.com", "drive.usercontent.google.com"]);

/**
 * The Drive file id in a pasted share link, or the id itself. Accepts the
 * usual forms: /file/d/ID/view, /file/d/ID/preview, /open?id=ID, /uc?id=ID,
 * account prefixes such as /u/0/ or /a/domain/. Folders, Docs, Sheets and
 * other links are refused with a message saying what to paste instead.
 */
export function parseDriveFileId(input: string): ParseResult {
  const raw = input.trim();
  if (!raw) return { ok: false, error: "Paste the Google Drive link of the video file." };
  if (DRIVE_ID.test(raw)) return { ok: true, id: raw };
  let u: URL;
  try {
    u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    return { ok: false, error: "This is not a link. Copy the link from Google Drive (Share, then Copy link) and paste it here." };
  }
  const host = u.hostname.toLowerCase().replace(/^www\./, "");
  if (!DRIVE_HOSTS.has(host)) return { ok: false, error: "This is not a Google Drive link. It should start with https://drive.google.com/." };
  const path = u.pathname;
  if (/\/(drive\/)?(u\/\d+\/)?folders\//.test(path) || /\/drive\/(u\/\d+\/)?(my-drive|shared-with-me|home)/.test(path))
    return { ok: false, error: "This is a link to a folder. Open the video file itself in Drive and copy that file's link." };
  if (/^\/(document|spreadsheets|presentation|forms|drawings)\//.test(path.replace(/^\/a\/[^/]+/, "")))
    return { ok: false, error: "This is a Google Docs, Sheets, Slides or Forms link, not a video file. Upload the video to Drive and copy the video's link." };
  const id = path.match(/\/file\/(?:u\/\d+\/)?d\/([^/?#]+)/)?.[1] ?? u.searchParams.get("id") ?? "";
  if (!id) return { ok: false, error: "No file was found in this link. In Drive, right-click the video, choose Share, then Copy link." };
  if (!DRIVE_ID.test(id)) return { ok: false, error: "The file id in this link looks incomplete. Copy the link again from Drive." };
  return { ok: true, id };
}

export const driveViewUrl = (id: string) => `https://drive.google.com/file/d/${id}/view`;
export const drivePreviewUrl = (id: string) => `https://drive.google.com/file/d/${id}/preview`;

const YT_ID = /^[A-Za-z0-9_-]{11}$/;

/** The YouTube video id in a watch, youtu.be, embed, shorts or live link, or the id itself. */
export function parseYouTubeId(input: string): ParseResult {
  const raw = input.trim();
  if (!raw) return { ok: false, error: "Paste the YouTube link of the video." };
  if (YT_ID.test(raw)) return { ok: true, id: raw };
  let u: URL;
  try {
    u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    return { ok: false, error: "This is not a link. Copy the video's link from YouTube." };
  }
  const host = u.hostname.toLowerCase().replace(/^(www|m|music)\./, "");
  let id: string | null = null;
  if (host === "youtu.be") id = u.pathname.split("/")[1] ?? null;
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (/^\/playlist/.test(u.pathname) && !u.searchParams.get("v")) return { ok: false, error: "This is a playlist link. Open the video itself and copy its link." };
    id = u.searchParams.get("v") ?? u.pathname.match(/^\/(?:embed|shorts|live|v)\/([^/?#]+)/)?.[1] ?? null;
  } else return { ok: false, error: "This is not a YouTube link." };
  if (!id || !YT_ID.test(id)) return { ok: false, error: "No video was found in this link. Copy the link of the video itself." };
  return { ok: true, id };
}

export const youTubeEmbedUrl = (id: string) => `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`;
export const youTubeWatchUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`;
