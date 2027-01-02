#!/usr/bin/env node
/**
 * Local benchmark for signed-in pages, run against a LOCAL Worker
 * (`wrangler dev` with the synthetic database from seed-scale.mjs). It
 * never talks to production: the base URL must be localhost.
 *
 *   node scripts/perf/bench-local.mjs --state .wrangler/perf-state --base http://localhost:8788 --inspector 9230 --label before
 *
 * For every page it makes warm-up requests, then N timed ones, and samples
 * the Worker's JavaScript CPU through the inspector (Profiler domain), so
 * the numbers are CPU per request, not only wall time. It also measures
 * video range requests (single viewer and many at once) and progress saves.
 */
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

// The inspector proxy in wrangler dev only accepts connections that name a
// DevTools origin, which Node's built-in WebSocket cannot send: use ws.
const wsDir = readdirSync("node_modules/.pnpm").find((d) => d.startsWith("ws@8"));
const WS = createRequire(import.meta.url)(path.resolve("node_modules/.pnpm", wsDir, "node_modules/ws"));

const args = process.argv.slice(2);
const opt = (n, d) => {
  const i = args.indexOf(n);
  return i >= 0 ? args[i + 1] : d;
};
const BASE = opt("--base", "http://localhost:8788");
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) {
  console.error("This benchmark only runs against a local Worker.");
  process.exit(1);
}
const STATE = opt("--state", ".wrangler/perf-state");
const INSPECTOR = Number(opt("--inspector", 9230));
const LABEL = opt("--label", "run");
const N = Number(opt("--n", 6));
const ONLY = opt("--only");
/** Pages to leave out (substring), e.g. one that hangs on the old build. */
const SKIP = opt("--skip");
const tokens = JSON.parse(readFileSync(path.join(STATE, "sessions.json"), "utf8"));
const studentIds = Object.keys(tokens.students);
const cookieFor = (who) => `anl_session=${who === "owner" ? tokens.owner : tokens.students[who]}`;

/* ---- inspector: JS CPU samples of the Worker ---- */
let ws;
let msgId = 0;
const pending = new Map();
async function connect() {
  const list = await (await fetch(`http://127.0.0.1:${INSPECTOR}/json`)).json();
  const target = list.find((t) => !/devtools|internal/i.test(t.title ?? "")) ?? list[0];
  ws = new WS(target.webSocketDebuggerUrl, { headers: { origin: "https://devtools.devprod.cloudflare.dev" } });
  await new Promise((r, e) => (ws.once("open", r), ws.once("error", e)));
  ws.on("message", (m) => {
    const d = JSON.parse(String(m));
    if (d.id && pending.has(d.id)) {
      pending.get(d.id)(d.result ?? d.error);
      pending.delete(d.id);
    }
  });
  await send("Profiler.enable");
  await send("Profiler.setSamplingInterval", { interval: 200 });
}
const send = (method, params = {}) =>
  new Promise((r) => {
    const id = ++msgId;
    pending.set(id, r);
    ws.send(JSON.stringify({ id, method, params }));
  });
async function profile(fn) {
  await send("Profiler.start");
  const t0 = performance.now();
  const extra = await fn();
  const wall = performance.now() - t0;
  const { profile: p } = await send("Profiler.stop");
  const idle = new Set(p.nodes.filter((n) => ["(idle)", "(program)"].includes(n.callFrame.functionName)).map((n) => n.id));
  let busy = 0;
  p.samples.forEach((s, i) => {
    if (!idle.has(s)) busy += p.timeDeltas[i] ?? 0;
  });
  return { cpu: busy / 1000, wall, p, extra };
}

/* ---- pages ---- */
const C = "synthetic-large-course";
const PAGES = [
  ["public / (uncached)", "anon", "/?bench=1"],
  ["public /courses (uncached)", "anon", "/courses?bench=1"],
  ["public course (uncached)", "anon", `/courses/${C}?bench=1`],
  ["admin overview", "owner", "/admin"],
  ["admin students", "owner", "/admin/students"],
  ["admin students search", "owner", "/admin/students?q=student12"],
  ["admin student detail", "owner", "/admin/students/usr_syn_1"],
  ["admin courses", "owner", "/admin/courses"],
  ["admin course details", "owner", "/admin/courses/crs_syn_big"],
  ["admin course curriculum", "owner", "/admin/courses/crs_syn_big?tab=curriculum"],
  ["admin course students", "owner", "/admin/courses/crs_syn_big?tab=students"],
  ["admin lesson editor", "owner", "/admin/courses/crs_syn_big/lessons/les_syn_big_44"],
  ["admin enquiries", "owner", "/admin/enquiries"],
  ["admin applications", "owner", "/admin/applications"],
  ["admin payments", "owner", "/admin/payments"],
  ["admin access", "owner", "/admin/access"],
  ["admin activity", "owner", "/admin/activity"],
  ["admin media", "owner", "/admin/media"],
  ["admin website home", "owner", "/admin/website/home"],
  ["admin drive", "owner", "/admin/drive"],
  ["admin search", "owner", "/admin/search?q=synthetic"],
  ["learn dashboard", "usr_syn_1", "/learn"],
  ["learn dashboard (grants)", "usr_syn_3", "/learn"],
  ["learn course", "usr_syn_1", `/learn/${C}`],
  ["learn module", "usr_syn_1", `/learn/${C}/module-12`],
  ["learn lesson (video)", "usr_syn_1", `/learn/${C}/module-12/lesson-3`],
  ["learn lesson (text)", "usr_syn_1", `/learn/${C}/module-12/lesson-2`],
  ["learn lesson (quiz)", "usr_syn_1", `/learn/${C}/module-12/lesson-20`],
  ["learn lesson (grants)", "usr_syn_3", `/learn/${C}/module-2/lesson-3`],
  ["learn notes", "usr_syn_10", "/learn/notes"],
];

async function get(url, who, rsc) {
  const headers = { "x-anl-bench": "1", "accept-encoding": "identity" };
  if (who !== "anon") headers.cookie = cookieFor(who);
  if (rsc) headers.rsc = "1";
  const t0 = performance.now();
  const r = await fetch(BASE + url, { headers, redirect: "manual" });
  const buf = await r.arrayBuffer();
  return { status: r.status, ms: performance.now() - t0, bytes: buf.byteLength };
}

const median = (a) => {
  const s = [...a].sort((x, y) => x - y);
  return s.length ? s[Math.floor((s.length - 1) / 2)] : 0;
};

await connect();
const results = [];
for (const [name, who, url] of PAGES) {
  if (ONLY && !name.includes(ONLY)) continue;
  if (SKIP && name.includes(SKIP)) continue;
  for (const rsc of [false, true]) {
    await get(url, who, rsc);
    await get(url, who, rsc);
    const times = [];
    let last;
    const { cpu } = await profile(async () => {
      for (let i = 0; i < N; i++) {
        last = await get(url, who, rsc);
        times.push(last.ms);
      }
    });
    const row = { name: name + (rsc ? " (rsc)" : ""), status: last.status, cpu: +(cpu / N).toFixed(1), wall: +median(times).toFixed(1), kb: +(last.bytes / 1024).toFixed(1) };
    results.push(row);
    console.log(`${row.name.padEnd(36)} ${String(row.status).padStart(3)}  cpu ${String(row.cpu).padStart(6)} ms  wall ${String(row.wall).padStart(6)} ms  ${String(row.kb).padStart(7)} KB`);
  }
}

/* ---- video ranges and progress saves ---- */
async function videoTest() {
  const who = "usr_syn_1";
  const url = `/api/learn/video/les_syn_big_0`;
  const head = await fetch(BASE + url, { headers: { cookie: cookieFor(who), range: "bytes=0-1" } });
  const total = Number(head.headers.get("content-range")?.split("/")[1] ?? 0);
  await head.arrayBuffer();
  if (!total) return console.log("video: no content-range", head.status);
  const chunk = 1 << 20;
  const ranges = [];
  for (let s = 0; s < total; s += chunk) ranges.push(`bytes=${s}-${Math.min(total - 1, s + chunk - 1)}`);
  const one = await profile(async () => {
    const t = [];
    for (const r of ranges.slice(0, 12)) {
      const t0 = performance.now();
      const res = await fetch(BASE + url, { headers: { cookie: cookieFor(who), range: r } });
      await res.arrayBuffer();
      t.push(performance.now() - t0);
    }
    return t;
  });
  const n1 = Math.min(12, ranges.length);
  results.push({ name: "video range (1 viewer)", cpu: +(one.cpu / n1).toFixed(2), wall: +median(one.extra).toFixed(1), kb: 1024 });
  console.log(`video range, one viewer: cpu ${(one.cpu / n1).toFixed(2)} ms per range, wall median ${median(one.extra).toFixed(1)} ms (${(total / 1048576).toFixed(1)} MB file)`);
  const viewers = studentIds.filter((s) => s !== "usr_syn_1500").slice(0, 6);
  const many = await profile(async () => {
    const t = [];
    await Promise.all(
      Array.from({ length: 24 }, (_, v) => (async () => {
        const who2 = viewers[v % viewers.length];
        for (let k = 0; k < 6; k++) {
          const t0 = performance.now();
          const res = await fetch(BASE + url, { headers: { cookie: cookieFor(who2), range: ranges[(v + k) % ranges.length] } });
          await res.arrayBuffer();
          t.push([res.status, performance.now() - t0]);
        }
      })())
    );
    return t;
  });
  const ok = many.extra.filter(([s]) => s === 206).length;
  const w = many.extra.map(([, ms]) => ms).sort((a, b) => a - b);
  results.push({ name: "video range (24 viewers)", cpu: +(many.cpu / many.extra.length).toFixed(2), wall: +median(w).toFixed(1), p95: +w[Math.floor(w.length * 0.95)].toFixed(1), ok });
  console.log(`video ranges, 24 viewers x 6: ${ok}/${many.extra.length} ok, cpu ${(many.cpu / many.extra.length).toFixed(2)} ms per range, wall p50 ${median(w).toFixed(0)} p95 ${w[Math.floor(w.length * 0.95)].toFixed(0)} ms`);
}
async function progressTest() {
  const who = "usr_syn_2";
  const saves = await profile(async () => {
    const t = [];
    for (let k = 0; k < 10; k++) {
      const t0 = performance.now();
      const res = await fetch(BASE + "/api/learn/progress", {
        method: "POST",
        headers: { cookie: cookieFor(who), "content-type": "application/json", origin: BASE },
        body: JSON.stringify({ lessonId: "les_syn_big_0", positionSeconds: 30 + k * 15, durationSeconds: 60, watchedSeconds: 15 }),
      });
      await res.arrayBuffer();
      t.push([res.status, performance.now() - t0]);
    }
    return t;
  });
  const w = saves.extra.map(([, ms]) => ms);
  results.push({ name: "progress save", status: saves.extra[0][0], cpu: +(saves.cpu / 10).toFixed(2), wall: +median(w).toFixed(1) });
  console.log(`progress save: status ${saves.extra.map(([s]) => s).join(",")}, cpu ${(saves.cpu / 10).toFixed(2)} ms, wall median ${median(w).toFixed(1)} ms`);
}
if (!ONLY || ONLY === "api") {
  await videoTest();
  await progressTest();
}
ws.close();
mkdirSync(path.join(STATE, "bench"), { recursive: true });
writeFileSync(path.join(STATE, "bench", `${LABEL}.json`), JSON.stringify(results, null, 2));
console.log(`Saved ${path.join(STATE, "bench", `${LABEL}.json`)}`);
