// Local stand-ins for Resend and the optional enquiry webhook, so the real
// delivery code can be tested end to end without sending anything.
//
//   node e2e/mock-services.mjs            (listens on 127.0.0.1:4010, or MOCK_PORT)
//
// The app must run with RESEND_API_KEY=test and RESEND_API_BASE pointing here
// (scripts/e2e-worker.mjs does this for the Workers runtime tests).
//
// Inspect: GET /__messages   Clear: POST /__reset
// Like Resend, a repeated Idempotency-Key is answered without sending again.
// Failure simulation: anything containing "FAILTEST" makes the email and the
// webhook fail, so the "not delivered" path can be tested too.
//
// Also a stand-in for Google's OAuth and Drive sharing endpoints (the app
// needs GOOGLE_TEST_BASE pointing here). It imitates the documented request
// and response shapes only; it proves nothing about real Google accounts.
//   GET /__google                 recorded Drive calls and each file's permissions
//   POST /__google/inherit        { fileId, email } marks that access as coming from a folder
// Files whose id starts with NOTPICKED answer 404 (the app was not given the file).
// Emails containing "nogoogle" are refused like an address without a Google account.
//
// Drive file metadata and downloads (GET /drive/v3/files/:id, with ?alt=media
// and byte ranges) for the website's own player: ids starting with STREAM
// serve e2e/fixtures/lesson.webm (STREAMMP4: lesson.mp4); QUOTA answers like
// a file over Google's download limit; LINKSHARED files have an "anyone"
// permission (shared with anyone who has the link).
import { readFileSync } from "node:fs";
import { createServer } from "node:http";

const fixture = (name) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url));
const VIDEOS = { webm: fixture("lesson.webm"), mp4: fixture("lesson.mp4") };

const port = Number(process.env.MOCK_PORT || 4010);
let emails = [];
let hooks = [];
let google = { calls: [], files: {}, next: 1, code: null };
const GOOGLE_SCOPE = "https://www.googleapis.com/auth/drive.file";
const b64url = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const seen = new Map(); // idempotency key -> response id

const send = (res, status, body) => {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
};

createServer(async (req, res) => {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks).toString("utf8");
  let body = null;
  const form = (req.headers["content-type"] ?? "").includes("application/x-www-form-urlencoded");
  try {
    body = form ? Object.fromEntries(new URLSearchParams(raw)) : raw ? JSON.parse(raw) : null;
  } catch {
    return send(res, 400, { message: "invalid json" });
  }
  const url = new URL(req.url, `http://127.0.0.1:${port}`);

  /* ---- Google stand-in ---- */
  if (req.method === "GET" && url.pathname === "/__google") return send(res, 200, google);
  if (req.method === "POST" && url.pathname === "/__google/inherit") {
    const p = (google.files[body.fileId] ?? []).find((x) => x.emailAddress === body.email);
    if (p) p.permissionDetails = [{ inherited: true }];
    return send(res, 200, { ok: !!p });
  }
  if (req.method === "GET" && url.pathname === "/o/oauth2/v2/auth") {
    // Consent is given at once: back to the app with a one-time code.
    const back = new URL(url.searchParams.get("redirect_uri"));
    if (!(url.searchParams.get("scope") ?? "").includes(GOOGLE_SCOPE)) back.searchParams.set("error", "invalid_scope");
    else {
      google.code = `code-${google.next++}`;
      back.searchParams.set("code", google.code);
    }
    back.searchParams.set("state", url.searchParams.get("state") ?? "");
    res.writeHead(302, { Location: back.toString() });
    return res.end();
  }
  if (req.method === "POST" && url.pathname === "/token") {
    if (body?.client_secret !== "test-google-secret") return send(res, 401, { error: "invalid_client" });
    if (body.grant_type === "authorization_code" && body.code && body.code === google.code) {
      google.code = null;
      return send(res, 200, {
        access_token: "mock-access",
        refresh_token: "mock-refresh",
        expires_in: 3599,
        scope: `openid ${GOOGLE_SCOPE} https://www.googleapis.com/auth/userinfo.email`,
        id_token: `${b64url({ alg: "none" })}.${b64url({ email: "alish.drive@example.test", email_verified: true })}.sig`,
      });
    }
    if (body.grant_type === "refresh_token" && body.refresh_token === "mock-refresh") return send(res, 200, { access_token: "mock-access", expires_in: 3599 });
    return send(res, 400, { error: "invalid_grant" });
  }
  if (req.method === "POST" && url.pathname === "/revoke") return send(res, 200, {});
  const file = /^\/drive\/v3\/files\/([^/]+)$/.exec(url.pathname);
  if (file && req.method === "GET") {
    if (req.headers.authorization !== "Bearer mock-access") return send(res, 401, { error: { message: "Invalid Credentials", errors: [{ reason: "authError" }] } });
    const fileId = decodeURIComponent(file[1]);
    const media = url.searchParams.get("alt") === "media";
    google.calls.push({ method: "GET", fileId, media, range: req.headers.range ?? null, query: url.search });
    if (fileId.startsWith("NOTPICKED")) return send(res, 404, { error: { message: `File not found: ${fileId}.`, errors: [{ reason: "notFound" }] } });
    if (fileId.startsWith("QUOTA") && media)
      return send(res, 403, { error: { message: "The download quota for this file has been exceeded.", errors: [{ reason: "downloadQuotaExceeded" }] } });
    const kind = fileId.startsWith("STREAMMP4") ? "mp4" : "webm";
    const bytes = VIDEOS[kind];
    const type = `video/${kind}`;
    if (!media) return send(res, 200, { id: fileId, name: `${fileId}.${kind}`, mimeType: type, size: String(bytes.length), videoMediaMetadata: { durationMillis: "24000" } });
    const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? "");
    if (!m) {
      res.writeHead(200, { "Content-Type": type, "Content-Length": bytes.length, "Accept-Ranges": "bytes", ETag: '"mock"' });
      return res.end(bytes);
    }
    const start = m[1] === "" ? Math.max(0, bytes.length - Number(m[2])) : Number(m[1]);
    const end = m[1] === "" || m[2] === "" ? bytes.length - 1 : Math.min(Number(m[2]), bytes.length - 1);
    if (start >= bytes.length || start > end) {
      res.writeHead(416, { "Content-Range": `bytes */${bytes.length}` });
      return res.end();
    }
    res.writeHead(206, { "Content-Type": type, "Content-Length": end - start + 1, "Content-Range": `bytes ${start}-${end}/${bytes.length}`, "Accept-Ranges": "bytes", ETag: '"mock"' });
    return res.end(bytes.subarray(start, end + 1));
  }
  const drive = /^\/drive\/v3\/files\/([^/]+)\/permissions(?:\/([^/]+))?$/.exec(url.pathname);
  if (drive) {
    if (req.headers.authorization !== "Bearer mock-access") return send(res, 401, { error: { message: "Invalid Credentials", errors: [{ reason: "authError" }] } });
    const fileId = decodeURIComponent(drive[1]);
    google.calls.push({ method: req.method, fileId, permissionId: drive[2] ?? null, email: body?.emailAddress ?? null, query: url.search });
    if (fileId.startsWith("NOTPICKED")) return send(res, 404, { error: { message: `File not found: ${fileId}.`, errors: [{ reason: "notFound" }] } });
    const perms = (google.files[fileId] ??= [{ id: "owner", type: "user", role: "owner", emailAddress: "alish.drive@example.test" }, ...(fileId.startsWith("LINKSHARED") ? [{ id: "anyoneWithLink", type: "anyone", role: "reader" }] : [])]);
    if (req.method === "POST" && !drive[2]) {
      if (String(body?.emailAddress).includes("nogoogle"))
        return send(res, 400, { error: { message: "Bad Request. User message: \"You are trying to invite nogoogle. Since there is no Google account associated with this email address, you must check the 'Notify people' box.\"", errors: [{ reason: "invalidSharingRequest" }] } });
      const existing = perms.find((p) => p.emailAddress === body.emailAddress);
      if (existing) return send(res, 200, { id: existing.id });
      const p = { id: `perm${google.next++}`, type: body.type, role: body.role, emailAddress: body.emailAddress };
      perms.push(p);
      return send(res, 200, { id: p.id });
    }
    if (req.method === "GET" && !drive[2]) return send(res, 200, { permissions: perms });
    if (req.method === "DELETE" && drive[2]) {
      const i = perms.findIndex((p) => p.id === drive[2]);
      if (i < 0) return send(res, 404, { error: { message: "Permission not found", errors: [{ reason: "notFound" }] } });
      perms.splice(i, 1);
      res.writeHead(204);
      return res.end();
    }
  }

  if (req.method === "GET" && url.pathname === "/__messages") return send(res, 200, { emails, hooks });
  if (req.method === "POST" && url.pathname === "/__reset") {
    emails = [];
    hooks = [];
    seen.clear();
    google = { calls: [], files: {}, next: 1, code: null };
    return send(res, 200, { ok: true });
  }

  if (req.method === "POST" && url.pathname === "/emails") {
    if (req.headers.authorization !== "Bearer test") return send(res, 401, { message: "bad key" });
    if (raw.includes("FAILTEST")) return send(res, 500, { message: "simulated failure" });
    const key = req.headers["idempotency-key"] ?? null;
    if (key && seen.has(key)) return send(res, 200, { id: seen.get(key) });
    emails.push({ idempotencyKey: key, ...body });
    const id = `mock_${emails.length}`;
    if (key) seen.set(key, id);
    return send(res, 200, { id });
  }

  if (req.method === "POST" && url.pathname === "/hook") {
    if (raw.includes("FAILTEST")) return send(res, 500, { ok: false });
    const ok = body?.secret === "test-secret";
    if (ok) hooks.push(body);
    return send(res, 200, { ok });
  }

  send(res, 404, { error: "not found" });
}).listen(port, "127.0.0.1", () => console.log(`mock services on http://127.0.0.1:${port}`));
