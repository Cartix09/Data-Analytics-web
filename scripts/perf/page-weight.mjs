#!/usr/bin/env node
/**
 * Page weight and loading timings for a few public pages, in Chromium.
 *
 *   node scripts/perf/page-weight.mjs [baseUrl]
 *
 * Two profiles: a phone on slow 4G with a 4x slower CPU (like Lighthouse's
 * mobile setting) and an unthrottled desktop. For each page: bytes by type,
 * requests that reach the Worker (document, RSC, /media, /api: everything not
 * served as a static file), first and largest contentful paint, and the time
 * the main thread was blocked by long tasks. Read-only: it only loads pages.
 */
import { chromium, devices } from "@playwright/test";

const base = (process.argv[2] ?? "https://anlytics.pl").replace(/\/$/, "");
const PAGES = ["/", "/consulting", "/courses", "/corporate-training"];
const PROFILES = [
  { name: "phone", device: devices["Pixel 7"], net: { latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 }, cpu: 4 },
  { name: "desktop", device: { viewport: { width: 1440, height: 900 } }, net: null, cpu: 1 },
];

const kind = (url, type) => {
  const p = new URL(url).pathname;
  if (type === "document") return "html";
  if (p.startsWith("/_next/static/") && p.endsWith(".js")) return "js";
  if (p.endsWith(".css")) return "css";
  if (/\.(woff2?|ttf|otf)$/.test(p)) return "font";
  if (/\.(png|jpe?g|webp|avif|svg|gif)$/.test(p) || p.startsWith("/media/")) return "image";
  if (url.includes("_rsc=")) return "rsc";
  return "other";
};
const isStatic = (url) => {
  const p = new URL(url).pathname;
  return p.startsWith("/_next/static/") || p.startsWith("/fonts/") || /\.(svg|png|ico|txt|woff2?)$/.test(p) && !p.startsWith("/media/");
};

const browser = await chromium.launch();
const rows = [];
for (const prof of PROFILES) {
  for (const path of PAGES) {
    const ctx = await browser.newContext({ ...prof.device });
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
    if (prof.net) await cdp.send("Network.emulateNetworkConditions", { offline: false, ...prof.net });
    if (prof.cpu > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: prof.cpu });
    const bytes = {};
    const sizes = new Map();
    let workerRequests = 0;
    cdp.on("Network.responseReceived", (e) => sizes.set(e.requestId, { url: e.response.url, type: e.type.toLowerCase() }));
    cdp.on("Network.loadingFinished", (e) => {
      const r = sizes.get(e.requestId);
      if (!r || !r.url.startsWith(base)) return;
      const k = kind(r.url, r.type);
      bytes[k] = (bytes[k] ?? 0) + e.encodedDataLength;
      if (!isStatic(r.url)) workerRequests++;
    });
    await page.addInitScript(() => {
      window.__lcp = 0;
      window.__tbt = 0;
      new PerformanceObserver((l) => {
        for (const e of l.getEntries()) window.__lcp = e.startTime;
      }).observe({ type: "largest-contentful-paint", buffered: true });
      new PerformanceObserver((l) => {
        for (const e of l.getEntries()) window.__tbt += Math.max(0, e.duration - 50);
      }).observe({ type: "longtask", buffered: true });
    });
    await page.goto(base + path, { waitUntil: "load", timeout: 120_000 });
    await page.waitForTimeout(3000);
    const m = await page.evaluate(() => ({
      fcp: performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? 0,
      lcp: window.__lcp,
      tbt: window.__tbt,
    }));
    const total = Object.values(bytes).reduce((a, b) => a + b, 0);
    rows.push({ profile: prof.name, path, ...m, total, bytes, workerRequests });
    await ctx.close();
  }
}
await browser.close();

const kb = (n) => `${Math.round((n ?? 0) / 1024)}`;
console.log(`page weight on ${base} (KB transferred; ms)`);
console.log("profile  page                  total   html  js   css font image rsc  | worker reqs | FCP    LCP    blocked");
for (const r of rows)
  console.log(
    `${r.profile.padEnd(8)} ${r.path.padEnd(20)} ${kb(r.total).padStart(6)} ${kb(r.bytes.html).padStart(5)} ${kb(r.bytes.js).padStart(4)} ${kb(r.bytes.css).padStart(4)} ${kb(r.bytes.font).padStart(4)} ${kb(r.bytes.image).padStart(5)} ${kb(r.bytes.rsc).padStart(4)} | ${String(r.workerRequests).padStart(11)} | ${String(Math.round(r.fcp)).padStart(5)} ${String(Math.round(r.lcp)).padStart(6)} ${String(Math.round(r.tbt)).padStart(8)}`
  );
