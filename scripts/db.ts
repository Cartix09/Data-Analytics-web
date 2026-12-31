/**
 * Database tasks for the D1 database, run on your own computer.
 *
 *   pnpm db:seed [--local | --remote] [--env preview] [--dry-run]
 *       Fills a database with the website's current text and courses.
 *       Uses INSERT OR IGNORE: anything that already exists is never changed.
 *       The seed is first verified to reproduce the current site exactly.
 *
 *   pnpm admin:create-owner <email> --name "Full name" [--local | --remote] [--env preview]
 *       Creates the first owner account (only when no owner exists yet).
 *       The owner then signs in at /admin/login with an emailed link.
 *       No password, token or secret is created or printed.
 *
 *   pnpm db:backup [--local | --remote] [--env preview] [--out <file.sql>]
 *       Writes a full SQL export to backups/ (git-ignored; keep it private).
 *
 *   pnpm db:restore <file.sql> [--target <folder>]
 *       Restores a backup into a NEW, isolated local database (default
 *       .wrangler/restore-<time>) and checks it. Never touches production.
 *
 * --local is the default. --remote needs `wrangler login` first.
 * --persist-to <dir> targets an isolated local database (used by the tests).
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { buildCourses, buildEntries, verifySeed } from "@/lib/cms/seed";

const args = process.argv.slice(2);
const command = args[0];
const flag = (name: string) => args.includes(name);
const option = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const remote = flag("--remote");
const env = option("--env");
const persistTo = option("--persist-to");
if (remote && persistTo) {
  console.error("--persist-to applies to local databases only.");
  process.exit(1);
}
const where = [remote ? "--remote" : "--local", ...(env ? ["--env", env] : []), ...(persistTo ? ["--persist-to", persistTo] : [])];
const label = `${remote ? "remote" : "local"}${env ? ` (${env})` : " (production config)"}`;

const sql = (v: unknown): string => {
  if (v === null || v === undefined) return "NULL";
  if (typeof v === "number") return Number.isFinite(v) ? String(v) : "NULL";
  if (typeof v === "boolean") return v ? "1" : "0";
  return `'${String(v).replace(/'/g, "''")}'`;
};

function wrangler(extra: string[], opts: { capture?: boolean } = {}) {
  const bin = path.join(process.cwd(), "node_modules", ".bin", "wrangler");
  const res = spawnSync(bin, ["d1", ...extra], { stdio: opts.capture ? ["ignore", "pipe", "inherit"] : "inherit", encoding: "utf8", env: { ...process.env, CI: "1" } });
  if (res.status !== 0) {
    console.error(`wrangler d1 ${extra[0]} failed.`);
    process.exit(res.status ?? 1);
  }
  return res.stdout ?? "";
}

function query<T>(sqlText: string, extraWhere = where): T[] {
  const out = wrangler(["execute", "DB", ...extraWhere, "--json", "--command", sqlText], { capture: true });
  const parsed = JSON.parse(out) as { results: T[] }[];
  return parsed[0]?.results ?? [];
}

function tmpFile(name: string, body: string) {
  const dir = path.join(process.cwd(), ".wrangler", "tmp");
  mkdirSync(dir, { recursive: true });
  const file = path.join(dir, name);
  writeFileSync(file, body);
  return file;
}

function seed() {
  const entries = buildEntries();
  const courses = buildCourses();
  const problems = verifySeed(entries, courses);
  if (problems.length) {
    console.error(`The seed would change what the site shows:\n  ${problems.join("\n  ")}`);
    process.exit(1);
  }
  console.log(`Verified: ${Object.keys(entries).length} website sections and ${courses.length} courses reproduce the current site in English and Azerbaijani.`);
  const now = Date.now();
  const lines: string[] = [];
  for (const [key, data] of Object.entries(entries)) {
    const json = JSON.stringify(data);
    lines.push(`INSERT OR IGNORE INTO content_entries (key, draft, published, draft_updated_at, published_at, version) VALUES (${sql(key)}, ${sql(json)}, ${sql(json)}, ${now}, ${now}, 1);`);
  }
  for (const c of courses) {
    lines.push(
      `INSERT OR IGNORE INTO courses (id, slug, status, position, level, format, audience, featured, enrolling, content, created_at, updated_at, published_at) VALUES (${[
        c.id, c.slug, c.status, c.position, c.level, c.format, c.audience, c.featured, c.enrolling, JSON.stringify(c.content), now, now, c.status === "published" ? now : null,
      ].map(sql).join(", ")});`
    );
    for (const m of c.modules) {
      lines.push(
        `INSERT OR IGNORE INTO course_modules (id, course_id, slug, position, status, content, created_at, updated_at) SELECT ${[m.id, c.id, m.slug, m.position, m.status, JSON.stringify(m.content), now, now].map(sql).join(", ")} WHERE EXISTS (SELECT 1 FROM courses WHERE id = ${sql(c.id)});`
      );
    }
  }
  lines.push(`UPDATE app_meta SET value = CAST(CAST(value AS INTEGER) + 1 AS TEXT) WHERE key = 'content_version';`);
  const file = tmpFile("seed.sql", lines.join("\n") + "\n");
  if (flag("--dry-run")) return console.log(`Dry run: ${lines.length} statements written to ${file}. Nothing was executed.`);
  console.log(`Seeding the ${label} database (existing rows are left unchanged)...`);
  wrangler(["execute", "DB", ...where, "--file", file]);
  console.log("Done.");
}

function createOwner() {
  const email = args[1]?.trim().toLowerCase();
  const name = option("--name")?.trim() ?? "";
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    console.error('Usage: pnpm admin:create-owner you@example.com --name "Full name" [--remote]');
    process.exit(1);
  }
  const owners = query<{ n: number }>(`SELECT COUNT(*) AS n FROM users WHERE role = 'owner'`);
  if ((owners[0]?.n ?? 0) > 0) {
    console.error("An owner already exists. Add further people from the admin panel (Team).");
    process.exit(1);
  }
  const id = crypto.randomUUID();
  const now = Date.now();
  wrangler(["execute", "DB", ...where, "--command", `INSERT INTO users (id, email, name, role, status, locale, created_at, updated_at) VALUES (${[id, email, name, "owner", "invited", "en", now, now].map(sql).join(", ")})`]);
  wrangler(["execute", "DB", ...where, "--command", `INSERT INTO audit_log (at, actor_email, action, entity_type, entity_id, summary) VALUES (${[now, "cli", "team.owner_created", "user", id, `First owner ${email} created from the command line`].map(sql).join(", ")})`]);
  console.log(`Owner account created in the ${label} database for ${email}.\nSign in at /admin/login with that address; the link arrives by email.`);
}

function backup() {
  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const file = option("--out") ?? path.join("backups", `anlytics-${remote ? "remote" : "local"}${env ? `-${env}` : ""}-${stamp}.sql`);
  mkdirSync(path.dirname(file), { recursive: true });
  if (persistTo) {
    // `wrangler d1 export` has no --persist-to; it reads <config folder>/.wrangler/state.
    // Point a minimal throwaway config at the isolated database instead.
    const dir = mkdtempSync(path.join(tmpdir(), "anlytics-export-"));
    try {
      const real = readFileSync("wrangler.jsonc", "utf8");
      const id = /"database_name":\s*"anlytics",\s*"database_id":\s*"([^"]+)"/.exec(real)?.[1];
      writeFileSync(path.join(dir, "wrangler.json"), JSON.stringify({ name: "export", compatibility_date: "2026-12-01", d1_databases: [{ binding: "DB", database_name: "anlytics", ...(id ? { database_id: id } : {}) }] }));
      mkdirSync(path.join(dir, ".wrangler"));
      symlinkSync(path.resolve(persistTo), path.join(dir, ".wrangler", "state"), "dir");
      wrangler(["export", "DB", "--local", "--config", path.join(dir, "wrangler.json"), "--output", path.resolve(file)]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  } else {
    wrangler(["export", "DB", ...where, "--output", file]);
  }
  console.log(`Backup written to ${file}. It contains personal data: store it privately and delete old copies.`);
}

function restore() {
  const file = args[1];
  if (!file || !existsSync(file)) {
    console.error("Usage: pnpm db:restore backups/<file>.sql [--target .wrangler/restore-test]");
    process.exit(1);
  }
  if (remote) {
    console.error("Restoring into a remote database is deliberately not automated. See docs/OPERATIONS.md (Restore).");
    process.exit(1);
  }
  const target = option("--target") ?? path.join(".wrangler", `restore-${Date.now()}`);
  if (existsSync(path.join(target, "v3", "d1"))) {
    console.error(`${target} already holds a database. Choose an empty folder.`);
    process.exit(1);
  }
  const isolated = ["--local", "--persist-to", target];
  wrangler(["execute", "DB", ...isolated, "--file", file]);
  const tables = query<{ name: string }>(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' AND name <> 'd1_migrations' ORDER BY name`, isolated);
  // One query for every table: each query starts wrangler, which takes seconds.
  const row = tables.length ? (query<Record<string, number>>(`SELECT ${tables.map(({ name }) => `(SELECT COUNT(*) FROM "${name}") AS "${name}"`).join(", ")}`, isolated)[0] ?? {}) : {};
  const counts = tables.map(({ name }) => `${name}: ${row[name] ?? 0}`);
  const fk = query<Record<string, unknown>>(`PRAGMA foreign_key_check`, isolated);
  console.log(`Restored into ${target}.\n  ${counts.join("\n  ")}\nForeign key check: ${fk.length ? `${fk.length} problems` : "ok"}`);
  if (fk.length) process.exit(1);
}

switch (command) {
  case "seed":
    seed();
    break;
  case "create-owner":
    createOwner();
    break;
  case "backup":
    backup();
    break;
  case "restore":
    restore();
    break;
  default:
    console.error("Commands: seed, create-owner, backup, restore");
    process.exit(1);
}
