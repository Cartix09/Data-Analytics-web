import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test, expect } from "@playwright/test";
import { adminSignIn, newContext, q, sql } from "./support";

/**
 * Phase 2 of `pnpm test:worker`: runs after the Worker has been stopped and
 * started again on the same local storage (E2E_PHASE=restart).
 */

const STATE = process.env.E2E_STATE ?? "";

function dbTool(...args: string[]) {
  const res = spawnSync(process.execPath, ["--disable-warning=MODULE_TYPELESS_PACKAGE_JSON", "--import", "./scripts/ts-paths.mjs", "scripts/db.ts", ...args], {
    encoding: "utf8",
    env: { ...process.env, CI: "1" },
  });
  return { status: res.status, out: `${res.stdout}\n${res.stderr}` };
}

test.describe.serial("after a restart @restart", () => {
  test.skip(!STATE, "Run through pnpm test:worker");

  test("24. content, students, progress, enquiries and files survive a restart", async ({ browser }, info) => {
    const [course] = await sql(`SELECT id, slug, json_extract(content, '$.title.en') AS title FROM courses WHERE slug LIKE 'e2e-analytics-course-%' AND status = 'published' ORDER BY created_at LIMIT 1`);
    test.skip(!course, "Phase 1 did not publish a test course");
    const tag = String(course.slug).replace("e2e-analytics-course-", "");

    const [counts] = await sql(`SELECT
      (SELECT COUNT(*) FROM course_modules WHERE course_id = ${q(String(course.id))}) AS modules,
      (SELECT COUNT(*) FROM users WHERE email = ${q(`student-${tag}@example.test`)}) AS students,
      (SELECT COUNT(*) FROM lesson_progress p JOIN users u ON u.id = p.user_id WHERE u.email = ${q(`student-${tag}@example.test`)} AND p.completed_at IS NOT NULL) AS progress,
      (SELECT COUNT(*) FROM enquiries WHERE email = ${q(`enquirer-${tag}@example.test`)} AND status = 'contacted') AS enquiries,
      (SELECT storage_key FROM media WHERE filename = ${q(`e2e-${tag}.png`)}) AS image`);
    expect(counts).toMatchObject({ modules: 5, students: 1, progress: 1, enquiries: 1 });

    await sql("DELETE FROM rate_limits"); // fresh sign-in allowance for this phase (test setup only)
    const ctx = await newContext(browser, info);
    const page = await ctx.newPage();
    // Public site: the course published before the restart is still live.
    await page.goto("/courses");
    await expect(page.getByText(String(course.title)).first()).toBeVisible();
    // Public image from storage.
    expect((await page.request.get(`/media/${counts.image}`)).status()).toBe(200);
    // Admin: sign in again and find the student and the enquiry.
    await adminSignIn(page, "owner@example.test");
    await page.goto(`/admin/students?q=${encodeURIComponent(`student-${tag}`)}`);
    await expect(page.getByText(`student-${tag}@example.test`).first()).toBeVisible();
    await page.goto("/admin/enquiries");
    await expect(page.getByText(`Enquirer ${tag}`).first()).toBeVisible();
    await ctx.close();
  });

  test("25. a backup restores into a separate database and production data is untouched", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "anlytics-backup-"));
    try {
      const file = path.join(dir, "backup.sql");
      const live = async () =>
        (await sql(`SELECT (SELECT COUNT(*) FROM users) AS users, (SELECT COUNT(*) FROM courses) AS courses, (SELECT COUNT(*) FROM enquiries) AS enquiries, (SELECT COUNT(*) FROM content_entries) AS entries`))[0];
      const before = await live();

      const backup = dbTool("backup", "--local", "--persist-to", STATE, "--out", file);
      expect(backup.status, backup.out).toBe(0);
      const dump = readFileSync(file, "utf8");
      expect(dump).toContain("CREATE TABLE");
      expect(dump).toContain("owner@example.test");

      // Restoring into the remote database is refused outright.
      const remote = dbTool("restore", file, "--remote");
      expect(remote.status).not.toBe(0);
      expect(remote.out).toContain("deliberately not automated");

      const target = path.join(dir, "restored");
      const restore = dbTool("restore", file, "--target", target);
      expect(restore.status, restore.out).toBe(0);
      expect(restore.out).toContain("Foreign key check: ok");
      for (const [table, n] of Object.entries({ users: before.users, courses: before.courses, enquiries: before.enquiries, content_entries: before.entries })) {
        expect(restore.out, table).toMatch(new RegExp(`\\b${table}: ${n}\\b`));
      }
      // A second restore into the same folder is refused rather than merged.
      expect(dbTool("restore", file, "--target", target).status).not.toBe(0);

      expect(await live()).toEqual(before);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
