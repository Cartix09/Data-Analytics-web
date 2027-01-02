import "server-only";
import { all, batch, cfEnv, first, run, stmt } from "./db";
import { newId, randomToken } from "./crypto";

/**
 * Media library: files in R2, catalogue in D1.
 *
 *   public   bucket MEDIA          website images, served at /media/<key>
 *   private  bucket PRIVATE_MEDIA  course videos and downloads, served only
 *                                  through entitlement-checked routes
 *
 * Uploads go browser -> Worker -> R2 as a multipart upload in fixed 10 MiB
 * parts (well under the Worker request limit), one request per part, so
 * there is no size ceiling from the Worker, progress is exact, and an
 * interrupted upload resumes from the last stored part. No storage keys or
 * URLs are ever typed by hand.
 *
 * Every file is checked twice: the extension must be on the allow-list for
 * its bucket, and the first bytes must match that type (an .mp4 that is
 * really an executable is refused). SVG and HTML are never accepted: they
 * can carry scripts.
 */

export const PART_SIZE = 10 * 1024 * 1024;
export type Bucket = "public" | "private";
export type MediaKind = "image" | "video" | "pdf" | "spreadsheet" | "powerbi" | "data" | "archive" | "document";

interface TypeRule {
  ext: string[];
  mime: string;
  kind: MediaKind;
  sniff: (b: Uint8Array) => boolean;
  max: number;
}

const MB = 1024 * 1024;
const GB = 1024 * MB;
const starts = (b: Uint8Array, sig: number[], offset = 0) => sig.every((v, i) => b[offset + i] === v);
const ascii = (b: Uint8Array, s: string, offset = 0) => starts(b, [...s].map((c) => c.charCodeAt(0)), offset);
const isZip = (b: Uint8Array) => starts(b, [0x50, 0x4b, 0x03, 0x04]) || starts(b, [0x50, 0x4b, 0x05, 0x06]);
const isText = (b: Uint8Array) => {
  // Text files: no NUL bytes and not a script or markup header.
  if (b.subarray(0, 4096).includes(0)) return false;
  const head = new TextDecoder().decode(b.subarray(0, 256)).trimStart().toLowerCase();
  return !head.startsWith("<") && !head.startsWith("#!");
};
const isOle = (b: Uint8Array) => starts(b, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
// Captions: text with at least one cue timing (00:00:01.000 --> 00:00:04.000).
const isCaptions = (b: Uint8Array) => isText(b) && /\d{2}[.,]\d{3}\s+-->\s+/.test(new TextDecoder().decode(b.subarray(0, 4096)));

const TYPES: Record<string, TypeRule> = {
  jpg: { ext: ["jpg", "jpeg"], mime: "image/jpeg", kind: "image", sniff: (b) => starts(b, [0xff, 0xd8, 0xff]), max: 15 * MB },
  png: { ext: ["png"], mime: "image/png", kind: "image", sniff: (b) => starts(b, [0x89, 0x50, 0x4e, 0x47]), max: 15 * MB },
  webp: { ext: ["webp"], mime: "image/webp", kind: "image", sniff: (b) => ascii(b, "RIFF") && ascii(b, "WEBP", 8), max: 15 * MB },
  avif: { ext: ["avif"], mime: "image/avif", kind: "image", sniff: (b) => ascii(b, "ftyp", 4) && (ascii(b, "avif", 8) || ascii(b, "avis", 8)), max: 15 * MB },
  gif: { ext: ["gif"], mime: "image/gif", kind: "image", sniff: (b) => ascii(b, "GIF8"), max: 15 * MB },
  mp4: { ext: ["mp4", "m4v"], mime: "video/mp4", kind: "video", sniff: (b) => ascii(b, "ftyp", 4), max: 5 * GB },
  mov: { ext: ["mov"], mime: "video/quicktime", kind: "video", sniff: (b) => ascii(b, "ftyp", 4) || ascii(b, "moov", 4) || ascii(b, "wide", 4) || ascii(b, "mdat", 4), max: 5 * GB },
  webm: { ext: ["webm"], mime: "video/webm", kind: "video", sniff: (b) => starts(b, [0x1a, 0x45, 0xdf, 0xa3]), max: 5 * GB },
  pdf: { ext: ["pdf"], mime: "application/pdf", kind: "pdf", sniff: (b) => ascii(b, "%PDF"), max: 200 * MB },
  xlsx: { ext: ["xlsx"], mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", kind: "spreadsheet", sniff: isZip, max: 200 * MB },
  xls: { ext: ["xls"], mime: "application/vnd.ms-excel", kind: "spreadsheet", sniff: isOle, max: 200 * MB },
  csv: { ext: ["csv"], mime: "text/csv", kind: "data", sniff: isText, max: 500 * MB },
  json: { ext: ["json"], mime: "application/json", kind: "data", sniff: isText, max: 500 * MB },
  txt: { ext: ["txt", "sql", "md"], mime: "text/plain", kind: "document", sniff: isText, max: 50 * MB },
  pbix: { ext: ["pbix", "pbit"], mime: "application/octet-stream", kind: "powerbi", sniff: isZip, max: 1 * GB },
  docx: { ext: ["docx"], mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", kind: "document", sniff: isZip, max: 200 * MB },
  pptx: { ext: ["pptx"], mime: "application/vnd.openxmlformats-officedocument.presentationml.presentation", kind: "document", sniff: isZip, max: 500 * MB },
  ppt: { ext: ["ppt"], mime: "application/vnd.ms-powerpoint", kind: "document", sniff: isOle, max: 500 * MB },
  vtt: { ext: ["vtt"], mime: "text/vtt", kind: "document", sniff: isCaptions, max: 5 * MB },
  srt: { ext: ["srt"], mime: "text/plain", kind: "document", sniff: isCaptions, max: 5 * MB },
  zip: { ext: ["zip"], mime: "application/zip", kind: "archive", sniff: isZip, max: 2 * GB },
};

const PUBLIC_TYPES = ["jpg", "png", "webp", "avif", "gif", "pdf"];
const PRIVATE_TYPES = Object.keys(TYPES).filter((k) => !["gif", "avif"].includes(k));

export function ruleFor(filename: string, bucket: Bucket): TypeRule | null {
  const ext = filename.toLowerCase().split(".").pop() ?? "";
  const allowed = bucket === "public" ? PUBLIC_TYPES : PRIVATE_TYPES;
  const key = allowed.find((k) => TYPES[k].ext.includes(ext));
  return key ? TYPES[key] : null;
}

export const acceptFor = (bucket: Bucket) => (bucket === "public" ? PUBLIC_TYPES : PRIVATE_TYPES).flatMap((k) => TYPES[k].ext.map((e) => `.${e}`)).join(",");
/** Caption files for the video player. */
export const CAPTION_ACCEPT = ".vtt,.srt";
export const isCaptionFile = (filename: string) => /\.(vtt|srt)$/i.test(filename);

/** A small private text file (captions), or null when missing or larger than max bytes. */
export async function readText(bucket: Bucket, key: string, max: number): Promise<string | null> {
  const obj = await bucketBinding(bucket).get(key);
  if (!obj || obj.size > max) return null;
  return obj.text();
}

/** Rejects names with paths or control characters; keeps something readable. */
export const cleanFilename = (name: string) =>
  name
    .replace(/[\\/]/g, "_")
    .replace(/[\u0000-\u001f\u007f"<>|]/g, "")
    .trim()
    .slice(0, 140) || "file";

export function bucketBinding(bucket: Bucket): R2Bucket {
  const env = cfEnv();
  const b = bucket === "public" ? env?.MEDIA : env?.PRIVATE_MEDIA;
  if (!b) throw new Error(`The ${bucket} media bucket is not configured.`);
  return b;
}

export interface MediaRow {
  id: string;
  bucket: Bucket;
  storage_key: string;
  filename: string;
  content_type: string;
  size: number;
  kind: MediaKind;
  width: number | null;
  height: number | null;
  title: string | null;
  alt_en: string | null;
  alt_az: string | null;
  status: "uploading" | "ready" | "failed";
  upload_id: string | null;
  part_size: number | null;
  parts: string | null;
  created_by: string | null;
  created_at: number;
  updated_at: number;
}

export const getMedia = (id: string) => first<MediaRow>(`SELECT * FROM media WHERE id = ?`, id);

export class UploadError extends Error {}

/**
 * An upload in progress can only be continued, finished or cancelled by the
 * person who started it. Returns the upload's row.
 */
export async function assertOwnUpload(id: string, userId: string) {
  const m = await getMedia(id);
  if (!m || m.status !== "uploading" || m.created_by !== userId) throw new UploadError("This upload is no longer active. Start it again.");
  return m;
}

export async function createUpload(input: { filename: string; size: number; bucket: Bucket; width?: number; height?: number; userId: string }) {
  const filename = cleanFilename(input.filename);
  const rule = ruleFor(filename, input.bucket);
  if (!rule) throw new UploadError(`This file type is not accepted here. Allowed: ${acceptFor(input.bucket).replace(/\./g, "").replace(/,/g, ", ")}.`);
  if (!Number.isFinite(input.size) || input.size <= 0) throw new UploadError("The file is empty.");
  if (input.size > rule.max) throw new UploadError(`This file is larger than the ${Math.round(rule.max / MB)} MB limit for this type.`);
  const id = newId();
  const ext = filename.toLowerCase().split(".").pop();
  // Unguessable, unique keys: nothing can be found by trying names, and nothing is ever overwritten.
  const key = `${input.bucket === "public" ? "img" : "course"}/${new Date().toISOString().slice(0, 7)}/${randomToken(12)}.${ext}`;
  const upload = await bucketBinding(input.bucket).createMultipartUpload(key, {
    httpMetadata: { contentType: rule.mime, ...(input.bucket === "private" ? { contentDisposition: `attachment; filename="${filename.replace(/[^\x20-\x7e]/g, "_")}"` } : {}) },
  });
  const now = Date.now();
  const dims = (n?: number) => (n && Number.isInteger(n) && n > 0 && n < 50_000 ? n : null);
  await run(
    `INSERT INTO media (id, bucket, storage_key, filename, content_type, size, kind, width, height, status, upload_id, part_size, parts, created_by, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'uploading', ?, ?, '[]', ?, ?, ?)`,
    id, input.bucket, key, filename, rule.mime, input.size, rule.kind,
    rule.kind === "image" ? dims(input.width) : null, rule.kind === "image" ? dims(input.height) : null,
    upload.uploadId, PART_SIZE, input.userId, now, now
  );
  return { id, partSize: PART_SIZE, partCount: Math.ceil(input.size / PART_SIZE) };
}

const partsOf = (m: MediaRow): R2UploadedPart[] => {
  try {
    return (JSON.parse(m.parts || "[]") as R2UploadedPart[]).sort((a, b) => a.partNumber - b.partNumber);
  } catch {
    return [];
  }
};

export async function uploadStatus(id: string) {
  const m = await getMedia(id);
  if (!m) return null;
  return { status: m.status, partSize: m.part_size ?? PART_SIZE, partCount: Math.ceil(m.size / (m.part_size ?? PART_SIZE)), uploaded: [...new Set(partsOf(m).map((p) => p.partNumber))] };
}

/** `known`: the row the caller just checked (assertOwnUpload), so it is not read again for every part. */
export async function uploadPart(id: string, partNumber: number, body: ArrayBuffer, known?: MediaRow) {
  const m = known ?? (await getMedia(id));
  if (!m || m.status !== "uploading" || !m.upload_id) throw new UploadError("This upload is no longer active. Start it again.");
  const partSize = m.part_size ?? PART_SIZE;
  const count = Math.ceil(m.size / partSize);
  if (!Number.isInteger(partNumber) || partNumber < 1 || partNumber > count) throw new UploadError("Unexpected part number.");
  const expected = partNumber < count ? partSize : m.size - partSize * (count - 1);
  if (body.byteLength !== expected) throw new UploadError("The uploaded part has an unexpected size. Try again.");
  if (partNumber === 1) {
    const rule = ruleFor(m.filename, m.bucket);
    if (!rule || !rule.sniff(new Uint8Array(body.slice(0, 4096)))) {
      await abortUpload(id, "The file content does not match its type.");
      throw new UploadError(`The file content does not match a .${m.filename.split(".").pop()} file. It was not uploaded.`);
    }
  }
  const part = await bucketBinding(m.bucket).resumeMultipartUpload(m.storage_key, m.upload_id).uploadPart(partNumber, body);
  // Appended atomically in SQL, so parts arriving in parallel are all kept.
  await run(`UPDATE media SET parts = json_insert(COALESCE(parts, '[]'), '$[#]', json(?)), updated_at = ? WHERE id = ?`, JSON.stringify({ partNumber: part.partNumber, etag: part.etag }), Date.now(), id);
  return { partNumber: part.partNumber };
}

export async function completeUpload(id: string) {
  const m = await getMedia(id);
  if (!m || m.status !== "uploading" || !m.upload_id) throw new UploadError("This upload is no longer active.");
  const count = Math.ceil(m.size / (m.part_size ?? PART_SIZE));
  const latest = new Map<number, R2UploadedPart>();
  for (const p of partsOf(m)) latest.set(p.partNumber, p);
  if (latest.size !== count) throw new UploadError(`Only ${latest.size} of ${count} parts have arrived. Resume the upload.`);
  const obj = await bucketBinding(m.bucket).resumeMultipartUpload(m.storage_key, m.upload_id).complete([...latest.values()].sort((a, b) => a.partNumber - b.partNumber));
  if (obj.size !== m.size) {
    await abortUpload(id, "Size mismatch after upload.");
    throw new UploadError("The stored file size does not match. It was removed; upload it again.");
  }
  await run(`UPDATE media SET status = 'ready', upload_id = NULL, parts = NULL, updated_at = ? WHERE id = ?`, Date.now(), id);
  return getMedia(id);
}

export async function abortUpload(id: string, reason = "Cancelled") {
  const m = await getMedia(id);
  if (!m || m.status !== "uploading") return;
  if (m.upload_id) await bucketBinding(m.bucket).resumeMultipartUpload(m.storage_key, m.upload_id).abort().catch(() => {});
  await run(`DELETE FROM media WHERE id = ? AND status = 'uploading'`, id);
  console.info(`[media] upload ${id} aborted: ${reason}`);
}

/** Removes unfinished uploads older than a week (R2 also expires them). */
export async function cleanupStaleUploads() {
  const stale = await all<{ id: string }>(`SELECT id FROM media WHERE status = 'uploading' AND updated_at < ?`, Date.now() - 7 * 86_400_000);
  for (const s of stale) await abortUpload(s.id, "stale");
}

/** Where a file is used; a file in use cannot be deleted. */
export async function mediaUsage(id: string): Promise<string[]> {
  const like = `%"${id}"%`;
  const [entries, courses, lessons, resources, captions] = await Promise.all([
    all<{ key: string }>(`SELECT key FROM content_entries WHERE draft LIKE ? OR published LIKE ?`, like, like),
    all<{ slug: string }>(`SELECT slug FROM courses WHERE image_id = ?`, id),
    all<{ slug: string }>(`SELECT slug FROM lessons WHERE video_media_id = ?`, id),
    all<{ title_en: string }>(`SELECT title_en FROM lesson_resources WHERE media_id = ?`, id),
    all<{ slug: string; lang: string }>(`SELECT l.slug, c.lang FROM lesson_captions c JOIN lessons l ON l.id = c.lesson_id WHERE c.media_id = ?`, id),
  ]);
  return [
    ...entries.map((e) => `Website section "${e.key}"`),
    ...courses.map((c) => `Course image (${c.slug})`),
    ...lessons.map((l) => `Lesson video (${l.slug})`),
    ...resources.map((r) => `Lesson download "${r.title_en}"`),
    ...captions.map((c) => `Captions (${c.lang === "az" ? "Azerbaijani" : "English"}) of lesson ${c.slug}`),
  ];
}

export async function deleteMedia(id: string) {
  const m = await getMedia(id);
  if (!m) return;
  await bucketBinding(m.bucket).delete(m.storage_key);
  await batch([stmt(`DELETE FROM media WHERE id = ?`, id)]);
}

/* ------------------------------------------------------------------ */
/* Delivery                                                            */
/* ------------------------------------------------------------------ */

/** Parses a single HTTP byte range into offset and length. Multi-range requests get the whole file. */
export function parseRange(header: string | null, size: number): { offset: number; length: number } | null | "invalid" {
  if (!header) return null;
  const m = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!m) return null;
  const [, a, b] = m;
  if (a === "" && b === "") return "invalid";
  if (a === "") {
    const suffix = Math.min(Number(b), size);
    return suffix > 0 ? { offset: size - suffix, length: suffix } : "invalid";
  }
  const start = Number(a);
  if (start >= size) return "invalid";
  const end = b === "" ? size - 1 : Math.min(Number(b), size - 1);
  if (end < start) return "invalid";
  return { offset: start, length: end - start + 1 };
}

/**
 * Streams an R2 object with HTTP Range support (Safari and iOS require it
 * for video). Private files are never cached by shared caches. `size`, when
 * the database has it (checked when the upload completed), saves a lookup in
 * storage before each range; a stored size that no longer matches falls
 * back to that lookup.
 */
export async function serveObject(bucket: Bucket, key: string, req: Request, opts: { filename?: string; download?: boolean; contentType?: string; size?: number }): Promise<Response> {
  const b = bucketBinding(bucket);
  if (opts.size && opts.size > 0 && bucket === "private" && !opts.download) return serveKnownSize(b, key, req, opts as typeof opts & { size: number });
  const head = await b.head(key);
  if (!head) return new Response("Not found", { status: 404 });
  const size = head.size;
  const range = parseRange(req.headers.get("range"), size);
  const headers = new Headers({
    "Accept-Ranges": "bytes",
    "Content-Type": opts.contentType ?? head.httpMetadata?.contentType ?? "application/octet-stream",
    "X-Content-Type-Options": "nosniff",
    ETag: head.httpEtag,
    "Cache-Control": bucket === "public" ? "public, max-age=31536000, immutable" : "private, no-store",
    "Content-Security-Policy": "default-src 'none'; img-src 'self'; media-src 'self'; style-src 'unsafe-inline'; sandbox",
  });
  if (opts.download && opts.filename) headers.set("Content-Disposition", `attachment; filename="${opts.filename.replace(/[^\x20-\x7e]/g, "_").replace(/"/g, "")}"; filename*=UTF-8''${encodeURIComponent(opts.filename)}`);
  if (range === "invalid") {
    headers.set("Content-Range", `bytes */${size}`);
    return new Response(null, { status: 416, headers });
  }
  if (bucket === "public" && req.headers.get("if-none-match") === head.httpEtag) return new Response(null, { status: 304, headers });
  const obj = await b.get(key, range ? { range } : undefined);
  if (!obj || !("body" in obj)) return new Response("Not found", { status: 404 });
  if (range) {
    headers.set("Content-Range", `bytes ${range.offset}-${range.offset + range.length - 1}/${size}`);
    headers.set("Content-Length", String(range.length));
    return new Response(obj.body, { status: 206, headers });
  }
  headers.set("Content-Length", String(size));
  return new Response(obj.body, { status: 200, headers });
}

async function serveKnownSize(b: R2Bucket, key: string, req: Request, opts: { contentType?: string; size: number }): Promise<Response> {
  const size = opts.size;
  const range = parseRange(req.headers.get("range"), size);
  const headers = new Headers({
    "Accept-Ranges": "bytes",
    "Content-Type": opts.contentType ?? "application/octet-stream",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "private, no-store",
    "Content-Security-Policy": "default-src 'none'; img-src 'self'; media-src 'self'; style-src 'unsafe-inline'; sandbox",
  });
  if (range === "invalid") {
    headers.set("Content-Range", `bytes */${size}`);
    return new Response(null, { status: 416, headers });
  }
  const obj = await b.get(key, range ? { range } : undefined);
  if (!obj || !("body" in obj)) return new Response("Not found", { status: 404 });
  if (obj.size !== size) {
    // The stored size is out of date: read it from storage instead.
    await obj.body.cancel();
    return serveObject("private", key, req, { contentType: opts.contentType });
  }
  headers.set("ETag", obj.httpEtag);
  if (range) {
    headers.set("Content-Range", `bytes ${range.offset}-${range.offset + range.length - 1}/${size}`);
    headers.set("Content-Length", String(range.length));
    return new Response(obj.body, { status: 206, headers });
  }
  headers.set("Content-Length", String(size));
  return new Response(obj.body, { status: 200, headers });
}
