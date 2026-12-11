// Local stand-ins for Resend, Upstash Redis (REST) and the enquiry webhook, so
// the real delivery code can be tested end to end without sending anything.
//
//   node e2e/mock-services.mjs            (listens on 127.0.0.1:4010, or MOCK_PORT)
//
// Start the app against it (see README, "Testing email delivery"):
//   RESEND_API_KEY=test RESEND_API_BASE=http://127.0.0.1:4010 CONTACT_TO_EMAIL=team@example.test
//   RESEND_FROM="ANLYTICS <hello@example.test>"
//   ENQUIRY_WEBHOOK_URL=http://127.0.0.1:4010/hook ENQUIRY_WEBHOOK_SECRET=test-secret
//   UPSTASH_REDIS_REST_URL=http://127.0.0.1:4010/upstash UPSTASH_REDIS_REST_TOKEN=test
//
// Inspect: GET /__messages   Clear: POST /__reset
// Failure simulation: anything containing "FAILTEST" makes both the email and
// the webhook fail, so the "not delivered" path can be tested too.
import { createServer } from "node:http";

const port = Number(process.env.MOCK_PORT || 4010);
let emails = [];
let hooks = [];
const kv = new Map(); // key -> { value, expiresAt }

const now = () => Date.now();
function alive(key) {
  const e = kv.get(key);
  if (e && e.expiresAt && e.expiresAt <= now()) kv.delete(key);
  return kv.get(key);
}

function redis(cmd) {
  const [name, ...args] = cmd;
  const op = String(name).toUpperCase();
  if (op === "INCR") {
    const e = alive(args[0]);
    const value = (e ? Number(e.value) : 0) + 1;
    kv.set(args[0], { value: String(value), expiresAt: e?.expiresAt });
    return value;
  }
  if (op === "PEXPIRE") {
    const e = alive(args[0]);
    if (!e) return 0;
    e.expiresAt = now() + Number(args[1]);
    return 1;
  }
  if (op === "SET") {
    const [key, value, ...opts] = args;
    const upper = opts.map((o) => String(o).toUpperCase());
    if (upper.includes("NX") && alive(key)) return null;
    const px = upper.indexOf("PX");
    kv.set(key, { value: String(value), expiresAt: px >= 0 ? now() + Number(opts[px + 1]) : undefined });
    return "OK";
  }
  if (op === "EXISTS") return alive(args[0]) ? 1 : 0;
  if (op === "GET") return alive(args[0])?.value ?? null;
  throw new Error(`unsupported command ${op}`);
}

const send = (res, status, body) => {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
};

createServer(async (req, res) => {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks).toString("utf8");
  const body = raw ? JSON.parse(raw) : null;
  const url = new URL(req.url, `http://127.0.0.1:${port}`);

  if (req.method === "GET" && url.pathname === "/__messages") return send(res, 200, { emails, hooks, keys: [...kv.keys()] });
  if (req.method === "POST" && url.pathname === "/__reset") {
    emails = [];
    hooks = [];
    kv.clear();
    return send(res, 200, { ok: true });
  }

  if (req.method === "POST" && url.pathname === "/emails") {
    if (req.headers.authorization !== "Bearer test") return send(res, 401, { message: "bad key" });
    if (raw.includes("FAILTEST")) return send(res, 500, { message: "simulated failure" });
    emails.push({ idempotencyKey: req.headers["idempotency-key"] ?? null, ...body });
    return send(res, 200, { id: `mock_${emails.length}` });
  }

  if (req.method === "POST" && url.pathname === "/hook") {
    if (raw.includes("FAILTEST")) return send(res, 500, { ok: false });
    const ok = body?.secret === "test-secret";
    if (ok) hooks.push(body);
    return send(res, 200, { ok });
  }

  if (req.method === "POST" && url.pathname.startsWith("/upstash")) {
    if (req.headers.authorization !== "Bearer test") return send(res, 401, { error: "unauthorized" });
    const cmds = url.pathname.endsWith("/pipeline") ? body : [body];
    try {
      const out = cmds.map((c) => ({ result: redis(c) }));
      return send(res, 200, url.pathname.endsWith("/pipeline") ? out : out[0]);
    } catch (err) {
      return send(res, 400, { error: err.message });
    }
  }

  send(res, 404, { error: "not found" });
}).listen(port, "127.0.0.1", () => console.log(`mock services on http://127.0.0.1:${port}`));
