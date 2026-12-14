#!/usr/bin/env node
/**
 * Pre-deploy checks (pnpm run deploy, deploy:preview, upload):
 *
 * 1. The D1 database id in wrangler.jsonc is filled in. The repository ships
 *    a placeholder on purpose: without any id, a deploy (including one
 *    started by Workers Builds from GitHub) would silently create a new,
 *    empty database. With the placeholder it stops here instead.
 *
 * 2. Local .env files hold no secrets.
 * OpenNext bundles the Next.js .env files of the build machine into the
 * Worker (.open-next/cloudflare/next-env.mjs). On Workers Builds no such
 * files exist, so nothing is bundled. Locally, .env.local often holds API
 * keys for `next dev`: deploying from here would ship them inside the
 * Worker code. Secrets belong in `wrangler secret put` (or the dashboard).
 *
 * Prints variable names only, never values.
 */
import { existsSync, readFileSync } from "node:fs";

const env = process.argv.includes("--env") ? process.argv[process.argv.indexOf("--env") + 1] : "production";
const placeholder = env === "preview" ? "SET-ME-wrangler-d1-create-anlytics-preview" : "SET-ME-wrangler-d1-create-anlytics";
const config = readFileSync("wrangler.jsonc", "utf8");
if (env === "preview" && config.includes("anlytics-pl-preview.SET-ME.workers.dev")) {
  console.error("\nDeploy stopped: the preview SITE_URL in wrangler.jsonc still contains SET-ME. Put the account's workers.dev subdomain there.\n");
  process.exit(1);
}
if (config.includes(`"${placeholder}"`)) {
  console.error(`\nDeploy stopped: the ${env} D1 database id in wrangler.jsonc is still the placeholder "${placeholder}".`);
  console.error(`Create the database (docs/CLOUDFLARE.md, step 1A for production, section 2 for preview), put its id in wrangler.jsonc and commit it.\n`);
  process.exit(1);
}

const FILES = [".env", ".env.local", ".env.production", ".env.production.local"];
const SECRET = /(KEY|SECRET|TOKEN|PASSWORD|PASS|PRIVATE|CREDENTIAL|WEBHOOK_URL)/i;

const found = [];
for (const file of FILES) {
  if (!existsSync(file)) continue;
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(line);
    if (m && SECRET.test(m[1]) && m[2].trim() && !m[1].startsWith("NEXT_PUBLIC_")) found.push(`${file}: ${m[1]}`);
  }
}

if (found.length) {
  console.error("\nDeploy stopped: these local .env files contain secrets that OpenNext would bundle into the Worker:\n");
  for (const f of found) console.error(`  ${f}`);
  console.error("\nDeploy through Workers Builds (push to GitHub), or move the values out of the .env files first.");
  console.error("Production secrets are set with `npx wrangler secret put NAME`. See docs/CLOUDFLARE.md.\n");
  process.exit(1);
}
