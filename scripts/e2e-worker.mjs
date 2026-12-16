#!/usr/bin/env node
/**
 * End-to-end tests against the real Workers runtime (workerd, through
 * `wrangler dev`) with a throwaway local database and storage, and a mock
 * email API. Nothing is sent and no Cloudflare account is touched.
 *
 *   pnpm build:worker            (once, after code changes)
 *   pnpm test:worker             (all worker specs, Chromium and WebKit)
 *   pnpm test:worker -- --project=chromium-desktop -g "enquiry"
 *   KEEP=1 pnpm test:worker      (leave the server running afterwards for manual checks)
 *
 * After the main run, the Worker is restarted on the same storage and the
 * @restart tests check persistence and backup/restore (E2E_SKIP_RESTART=1 skips).
 *
 * State lives in .wrangler/e2e-state and is recreated on every run.
 */
import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const STATE = path.join(root, ".wrangler", "e2e-state");
const PORT = Number(process.env.E2E_PORT || 8799);
const MOCK_PORT = Number(process.env.MOCK_PORT || 4010);
const BASE = `http://localhost:${PORT}`;
const bin = (name) => path.join(root, "node_modules", ".bin", name);
const children = [];

function run(cmd, args, opts = {}) {
  const res = spawnSync(cmd, args, { stdio: "inherit", env: { ...process.env, CI: "1", ...opts.env } });
  if (res.status !== 0) {
    console.error(`\n${path.basename(cmd)} ${args.join(" ")} failed.`);
    cleanup(1);
  }
}

function cleanup(code = 0) {
  for (const c of children) if (!c.killed) c.kill("SIGTERM");
  process.exit(code);
}
process.on("SIGINT", () => cleanup(130));

async function waitFor(url, ms = 90_000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try {
      const r = await fetch(url, { redirect: "manual" });
      if (r.status < 500) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`${url} did not answer in time`);
}

if (!existsSync(path.join(root, ".open-next", "worker.js"))) {
  console.error("Build the Worker first: pnpm build:worker");
  process.exit(1);
}

rmSync(STATE, { recursive: true, force: true });
mkdirSync(STATE, { recursive: true });

// Test-only configuration. NEXTJS_ENV=test makes OpenNext ignore .env.local.
const envFile = path.join(STATE, "test.env");
writeFileSync(
  envFile,
  [
    "NEXTJS_ENV=test",
    `AUTH_SECRET=${randomBytes(32).toString("hex")}`,
    "RESEND_API_KEY=test",
    `RESEND_API_BASE=http://127.0.0.1:${MOCK_PORT}`,
    'RESEND_FROM="ANLYTICS Test <hello@example.test>"',
    "CONTACT_TO_EMAIL=team@example.test",
    `SITE_URL=${BASE}`,
    // Google OAuth and Drive answered by the local mock (no Google account is involved).
    "GOOGLE_CLIENT_ID=test-client.apps.googleusercontent.com",
    "GOOGLE_CLIENT_SECRET=test-google-secret",
    `GOOGLE_TEST_BASE=http://127.0.0.1:${MOCK_PORT}`,
    "",
  ].join("\n")
);

console.log("\n> Applying migrations to an isolated local database");
run(bin("wrangler"), ["d1", "migrations", "apply", "DB", "--local", "--persist-to", STATE]);
const db = (cmd, ...extra) =>
  run(process.execPath, ["--disable-warning=MODULE_TYPELESS_PACKAGE_JSON", "--import", "./scripts/ts-paths.mjs", "scripts/db.ts", cmd, ...extra, "--local", "--persist-to", STATE]);
console.log("\n> Seeding website content and courses");
db("seed");
console.log("\n> Creating the first owner (synthetic address)");
db("create-owner", "owner@example.test", "--name", "Test Owner");

console.log("\n> Starting the mock email API");
const mock = spawn(process.execPath, ["e2e/mock-services.mjs"], { stdio: "inherit", env: { ...process.env, MOCK_PORT: String(MOCK_PORT) } });
children.push(mock);

function startWorker() {
  const worker = spawn(bin("wrangler"), ["dev", "--port", String(PORT), "--ip", "127.0.0.1", "--persist-to", STATE, "--env-file", envFile, "--var", `SITE_URL:${BASE}`, "--show-interactive-dev-session=false"], {
    stdio: ["ignore", "inherit", "inherit"],
    env: { ...process.env, CI: "1" },
  });
  children.push(worker);
  return worker;
}

async function stopWorker(worker) {
  if (worker.exitCode !== null) return;
  const exited = new Promise((r) => worker.once("exit", r));
  worker.kill("SIGTERM");
  await Promise.race([exited, new Promise((r) => setTimeout(r, 10_000))]);
  if (worker.exitCode === null) worker.kill("SIGKILL");
}

console.log("\n> Starting the Worker (wrangler dev, workerd)");
let worker = startWorker();
try {
  await waitFor(`http://127.0.0.1:${MOCK_PORT}/__messages`);
  await waitFor(`${BASE}/`);
} catch (e) {
  console.error(e.message);
  cleanup(1);
}

const playwright = (extraEnv, args) =>
  spawnSync(bin("playwright"), ["test", "--config", "playwright.worker.config.ts", ...args], {
    stdio: "inherit",
    env: { ...process.env, E2E_BASE_URL: BASE, E2E_MAIL_URL: `http://127.0.0.1:${MOCK_PORT}`, E2E_STATE: STATE, ...extraEnv },
  }).status ?? 1;

if (process.env.KEEP) {
  console.log(`\nWorker running at ${BASE} (mock email at http://127.0.0.1:${MOCK_PORT}/__messages). Ctrl+C to stop.`);
} else {
  // `pnpm test:worker -- --project=x` passes the "--" through; Playwright would read what follows as file filters.
  const args = process.argv.slice(2).filter((a, i) => !(i === 0 && a === "--"));
  const first = playwright({}, args);
  let second = 0;
  if (!process.env.E2E_SKIP_RESTART) {
    // Phase 2: stop and start the Worker on the same storage, then check that
    // everything written in phase 1 is still there, and test backup/restore.
    console.log("\n> Restarting the Worker on the same storage");
    await stopWorker(worker);
    worker = startWorker();
    try {
      await waitFor(`${BASE}/`);
    } catch (e) {
      console.error(e.message);
      cleanup(1);
    }
    second = playwright({ E2E_PHASE: "restart" }, ["--project=chromium-desktop"]);
  }
  cleanup(first || second);
}
