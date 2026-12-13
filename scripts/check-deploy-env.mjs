#!/usr/bin/env node
/**
 * Refuses a deploy from this machine while local .env files hold secrets.
 *
 * OpenNext bundles the Next.js .env files of the build machine into the
 * Worker (.open-next/cloudflare/next-env.mjs). On Workers Builds no such
 * files exist, so nothing is bundled. Locally, .env.local often holds API
 * keys for `next dev`: deploying from here would ship them inside the
 * Worker code. Secrets belong in `wrangler secret put` (or the dashboard).
 *
 * Prints variable names only, never values.
 */
import { existsSync, readFileSync } from "node:fs";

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
