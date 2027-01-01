import { readFileSync } from "node:fs";
import { expect, type Browser, type BrowserContext, type Page, type TestInfo } from "@playwright/test";

export const MAIL = process.env.E2E_MAIL_URL ?? "http://127.0.0.1:4010";
const BASE = process.env.E2E_BASE_URL ?? "http://localhost:8799";

interface Email {
  to: string | string[];
  subject: string;
  text: string;
  html?: string;
  idempotencyKey: string | null;
}

export async function mails(): Promise<Email[]> {
  return ((await (await fetch(`${MAIL}/__messages`)).json()) as { emails: Email[] }).emails;
}

const toList = (e: Email) => (Array.isArray(e.to) ? e.to : [e.to]).map((x) => x.toLowerCase());

/** The newest sign-in or invitation link sent to an address after `after` emails. */
export async function linkFor(to: string, area: "admin" | "learn", after: number): Promise<string> {
  const re = new RegExp(`https?://[^\\s"<>]+/${area}/verify\\?token=[A-Za-z0-9_%-]+`);
  for (let i = 0; i < 40; i++) {
    const list = (await mails()).slice(after).filter((e) => toList(e).includes(to.toLowerCase()));
    const m = list.reverse().map((e) => re.exec(e.text)?.[0]).find(Boolean);
    if (m) return new URL(m).pathname + new URL(m).search;
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`No ${area} link emailed to ${to}`);
}

/** The local explorer addresses a database by its id (the binding name when wrangler.jsonc gives none). */
const DB_ID = /"database_name":\s*"anlytics",\s*"database_id":\s*"([^"]+)"/.exec(readFileSync("wrangler.jsonc", "utf8"))?.[1] ?? "DB";

/** Runs SQL in the running local D1 through wrangler's local explorer (test servers only). */
export async function sql(query: string): Promise<Record<string, unknown>[]> {
  const send = () =>
    fetch(`${BASE.replace("localhost", "127.0.0.1")}/cdn-cgi/local/explorer/api/d1/database/${encodeURIComponent(DB_ID)}/raw`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sql: query }),
    });
  // A kept-alive connection can go stale while a test blocks on a child process; retry once on a fresh one.
  const res = await send().catch(() => send());
  const j = (await res.json()) as { success: boolean; errors: unknown; result: { results: unknown }[] };
  if (!j.success) throw new Error(`SQL failed: ${JSON.stringify(j.errors)}`);
  const r = j.result[0].results as { columns: string[]; rows: unknown[][] };
  return r.rows.map((row) => Object.fromEntries(r.columns.map((c, i) => [c, row[i]])));
}

export const q = (s: string) => `'${s.replace(/'/g, "''")}'`;

/** A fresh browser context with the project's device settings (viewport, touch, user agent, client address). */
export async function newContext(browser: Browser, info: TestInfo): Promise<BrowserContext> {
  const u = info.project.use;
  return browser.newContext({
    baseURL: u.baseURL,
    viewport: u.viewport,
    userAgent: u.userAgent,
    deviceScaleFactor: u.deviceScaleFactor,
    isMobile: u.isMobile,
    hasTouch: u.hasTouch,
    extraHTTPHeaders: u.extraHTTPHeaders,
  });
}

export async function adminSignIn(page: Page, email: string) {
  await page.goto("/admin/login");
  await page.fill("#admin-email", email);
  const before = (await mails()).length;
  await page.getByRole("button", { name: "Email me a sign-in link" }).click();
  await expect(page.getByText("Check your inbox.")).toBeVisible();
  const link = await linkFor(email, "admin", before);
  await page.goto(link);
  await page.getByRole("button", { name: "Continue to the admin panel" }).click();
  await expect(page).toHaveURL(/\/admin$/);
  return link;
}

export async function studentSignIn(page: Page, email: string) {
  await page.goto("/learn");
  await page.fill("#learn-email", email);
  const before = (await mails()).length;
  await page.getByRole("button", { name: /Email me a sign-in link/ }).click();
  const link = await linkFor(email, "learn", before);
  await page.goto(link);
  await page.getByRole("button", { name: /Sign in to the portal/ }).click();
  await expect(page).toHaveURL(/\/learn$/);
  return link;
}

/**
 * Records every toast as it appears, so a check cannot miss a short-lived
 * one when the browser is slow (WebKit steps can take seconds). Call once per
 * page, before navigating.
 */
export async function trackToasts(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __toasts: string[] };
    w.__toasts = [];
    const seen = new WeakSet<Element>();
    const scan = () =>
      document.querySelectorAll('[aria-live] [role="status"], [aria-live] [role="alert"]').forEach((el) => {
        if (seen.has(el)) return;
        seen.add(el);
        w.__toasts.push(el.textContent ?? "");
      });
    new MutationObserver(scan).observe(document, { childList: true, subtree: true });
  });
}

/** Waits for a toast containing the text and consumes it, so a repeated message must appear again. */
export async function toast(page: Page, text: string | RegExp) {
  const source = typeof text === "string" ? text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") : text.source;
  await expect
    .poll(
      () =>
        page.evaluate((src) => {
          const list = (window as unknown as { __toasts?: string[] }).__toasts ?? [];
          const i = list.findIndex((t) => new RegExp(src).test(t));
          if (i < 0) return list.join(" | ") || "(no toasts)";
          list.splice(i, 1);
          return "found";
        }, source),
      // WebKit on a loaded test machine can take far longer than Chromium to show a confirmation.
      { message: `toast ${String(text)}`, timeout: page.context().browser()?.browserType().name() === "webkit" ? 45_000 : undefined }
    )
    .toBe("found");
}

/** Opens the confirmation dialog of an action button and confirms it. */
export async function confirmAction(page: Page, button: string | RegExp, confirmLabel: string | RegExp) {
  await page.getByRole("button", { name: button, exact: typeof button === "string" }).first().click();
  await page.locator("dialog[open]").getByRole("button", { name: confirmLabel }).click();
}

/**
 * Screenshots go to screenshots/worker/<project>/ (git-ignored), which no
 * Playwright run clears, and are also attached to the HTML report.
 */
export const shot = (page: Page, info: TestInfo, name: string) =>
  page
    .screenshot({ path: `screenshots/worker/${info.project.name}/${name}.png`, fullPage: false, animations: "disabled" })
    .then((b) => info.attach(name, { body: b, contentType: "image/png" }));

/* Small valid files (synthetic). */
export const PNG = Buffer.from("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da63f8cfc0f01f0005000201a2dd8a3a0000000049454e44ae426082", "hex");
export const PDF = Buffer.from("%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n");
export function mp4(bytes: number) {
  const b = Buffer.alloc(bytes, 0x2e);
  Buffer.from("00000018667479706d703432000000006d70343269736f6d", "hex").copy(b, 0);
  return b;
}
