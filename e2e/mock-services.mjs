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
import { createServer } from "node:http";

const port = Number(process.env.MOCK_PORT || 4010);
let emails = [];
let hooks = [];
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
  try {
    body = raw ? JSON.parse(raw) : null;
  } catch {
    return send(res, 400, { message: "invalid json" });
  }
  const url = new URL(req.url, `http://127.0.0.1:${port}`);

  if (req.method === "GET" && url.pathname === "/__messages") return send(res, 200, { emails, hooks });
  if (req.method === "POST" && url.pathname === "/__reset") {
    emails = [];
    hooks = [];
    seen.clear();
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
