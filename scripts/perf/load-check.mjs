#!/usr/bin/env node
/**
 * A small, controlled load check for the public pages (read-only GET requests).
 *
 *   node scripts/perf/load-check.mjs [baseUrl] [--label=name] [--burst=120] [--concurrency=6]
 *
 * 1. Sequential: every public page once per language (English, Azerbaijani),
 *    then once more, so each page is seen cold and warm.
 * 2. Burst: `burst` requests spread over the same pages, `concurrency` at a time.
 *
 * Every request carries `x-anl-bench: <label>` so `wrangler tail --header`
 * can show the CPU time of these requests only, and no visitor's data.
 * It never signs in, never posts a form and never fetches private paths.
 */
const args = process.argv.slice(2);
const base = (args.find((a) => !a.startsWith("--")) ?? "https://anlytics.pl").replace(/\/$/, "");
const opt = (name, def) => {
  const a = args.find((x) => x.startsWith(`--${name}=`));
  return a ? a.split("=")[1] : def;
};
const label = opt("label", `bench-${Date.now()}`);
const burst = Number(opt("burst", "120"));
const concurrency = Number(opt("concurrency", "6"));

const PATHS = [
  "/",
  "/about",
  "/consulting",
  "/corporate-training",
  "/courses",
  "/courses/power-bi-pl-300",
  "/resources",
  "/contact",
  "/legal/privacy",
  "/legal/terms",
  "/login",
];
const LOCALES = ["en", "az"];

async function hit(path, locale) {
  const t0 = performance.now();
  try {
    const res = await fetch(base + path, {
      headers: { "x-anl-bench": label, cookie: `anlytics_locale=${locale}`, "user-agent": "anlytics-load-check" },
      redirect: "manual",
    });
    const body = await res.arrayBuffer();
    return { path, locale, status: res.status, ms: performance.now() - t0, bytes: body.byteLength, cache: res.headers.get("x-anl-cache") ?? "-" };
  } catch (e) {
    return { path, locale, status: 0, ms: performance.now() - t0, bytes: 0, cache: "-", error: String(e?.message ?? e) };
  }
}

const pct = (xs, p) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))];
};
function summary(name, rows) {
  const statuses = {};
  for (const r of rows) statuses[r.status] = (statuses[r.status] ?? 0) + 1;
  const caches = {};
  for (const r of rows) caches[r.cache] = (caches[r.cache] ?? 0) + 1;
  const ms = rows.map((r) => r.ms);
  const failed = rows.filter((r) => r.status >= 500 || r.status === 0).length;
  console.log(
    `${name}: ${rows.length} requests, failed ${failed} (${((failed / rows.length) * 100).toFixed(1)}%), statuses ${JSON.stringify(statuses)}, cache ${JSON.stringify(caches)}, time p50 ${pct(ms, 50).toFixed(0)} ms, p95 ${pct(ms, 95).toFixed(0)} ms, max ${Math.max(...ms).toFixed(0)} ms`
  );
}

console.log(`load check on ${base}, label ${label}`);
const seq = [];
for (const round of [1, 2])
  for (const path of PATHS)
    for (const locale of LOCALES) {
      const r = await hit(path, locale);
      r.round = round;
      seq.push(r);
    }
summary("sequential, first pass ", seq.filter((r) => r.round === 1));
summary("sequential, second pass", seq.filter((r) => r.round === 2));

const jobs = Array.from({ length: burst }, (_, i) => [PATHS[i % PATHS.length], LOCALES[Math.floor(i / PATHS.length) % 2]]);
const out = [];
let next = 0;
const t0 = performance.now();
await Promise.all(
  Array.from({ length: concurrency }, async () => {
    while (next < jobs.length) {
      const [path, locale] = jobs[next++];
      out.push(await hit(path, locale));
    }
  })
);
summary(`burst x${concurrency}            `, out);
console.log(`burst took ${((performance.now() - t0) / 1000).toFixed(1)} s`);
const bad = out.filter((r) => r.status >= 500 || r.status === 0);
if (bad.length) console.log("failed:", [...new Set(bad.map((r) => `${r.status} ${r.path}`))].join(", "));
