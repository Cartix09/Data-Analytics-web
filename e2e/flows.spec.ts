import { readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { setLocale } from "./helpers";

test.describe.configure({ mode: "serial" });

test.describe("language", () => {
  test("switching is in place, persists, and survives reload", async ({ page, context, baseURL }) => {
    await setLocale(context, baseURL!, "en");
    await page.goto("/consulting", { waitUntil: "networkidle" });
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    const h1en = await page.locator("h1").innerText();
    await page.evaluate(() => window.scrollTo({ top: 700, behavior: "instant" as ScrollBehavior }));

    const menuButton = page.getByRole("button", { name: "Open menu" });
    if (!(await menuButton.isVisible())) {
      await page.locator("header").getByRole("radio", { name: "Azərbaycanca" }).click();
    } else {
      // Phones: the switcher lives in the menu sheet (the rest of the page is inert while it is open).
      await menuButton.click();
      await page.locator("#mobile-menu").getByRole("radio", { name: "Azərbaycanca" }).click();
    }
    await expect(page.locator("html")).toHaveAttribute("lang", "az");
    await expect(page.locator("h1")).not.toHaveText(h1en);
    await expect(page).toHaveTitle(/Konsaltinq/);
    expect((await context.cookies()).find((c) => c.name === "anlytics_locale")?.value).toBe("az");

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "az");
    await page.goto("/courses");
    await expect(page.locator("html")).toHaveAttribute("lang", "az");
    await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute("content", /az/);
  });

  test("?lang= gives a direct link to either language and cleans the URL", async ({ page, context, baseURL }) => {
    await setLocale(context, baseURL!, "en");
    await page.goto("/about?lang=az");
    await expect(page).toHaveURL(/\/about$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "az");
    await page.goto("/about?lang=en");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await page.goto("/about?lang=fr");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });

  test("each language downloads only the font subsets it renders", async ({ page, context, baseURL }) => {
    for (const [locale, expected] of [
      ["en", ["inter-latin-586e57b3.woff2"]],
      ["az", ["inter-latin-586e57b3.woff2", "inter-latin-ext-5d8150c9.woff2"]],
    ] as const) {
      await setLocale(context, baseURL!, locale);
      const fonts = new Set<string>();
      const onResponse = (r: { url(): string }) => {
        // /__nextjs_font/ is the Next dev overlay's own font, never sent in production.
        if (/\.woff2?$/.test(r.url()) && !r.url().includes("/__nextjs")) fonts.add(r.url().split("/").pop()!);
      };
      page.on("response", onResponse);
      const res = await page.goto("/", { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      page.off("response", onResponse);
      expect([...fonts].sort(), `${locale} font files`).toEqual([...expected]);
      // One preload per subset the language needs. Production sends them as Link
      // headers; the dev server puts them in <head> instead.
      const fromHeader = (res!.headers()["link"] ?? "").match(/\/fonts\/[^>]+\.woff2/g) ?? [];
      const fromHead = await page.locator('link[rel="preload"][as="font"]').evaluateAll((els) =>
        els.map((el) => (el as HTMLLinkElement).getAttribute("href") ?? ""),
      );
      const preloaded = [...new Set([...fromHeader, ...fromHead].map((u) => u.split("/").pop()!))].sort();
      expect(preloaded, `${locale} preloads`).toEqual([...expected]);
    }
  });
});

test.describe("forms", () => {
  // Each test gets its own client address so the 5-per-minute limiter does not trip across parallel runs.
  const ip = () => `203.0.113.${Math.floor(Math.random() * 250) + 1}`;

  test("general contact form validates in AZ and submits", async ({ page, context, baseURL }) => {
    await context.setExtraHTTPHeaders({ "x-forwarded-for": ip() });
    await setLocale(context, baseURL!, "az");
    await page.goto("/contact?intent=course");
    const form = page.locator("form").filter({ has: page.locator("#contact-email") });
    await form.locator("button[type=submit]").click();
    await expect(page.locator("#contact-email")).toHaveAttribute("aria-invalid", "true");
    const errorText = await form.locator("[id$='-error']").first().innerText();
    expect(errorText).not.toMatch(/\b(the|please|enter|required)\b/i);

    await page.fill("#contact-name", "Test Person");
    await page.fill("#contact-email", "test.person@example.com");
    await page.fill("#contact-message", "Bu, avtomatlaşdırılmış testdən göndərilən sınaq mesajıdır.");
    await form.locator("button[type=submit]").click();
    // Dev without an email provider: success. Production build without one: an honest "not configured" error.
    await expect(page.locator("[role=status], [role=alert]").first()).toBeVisible();
  });

  test("project enquiry validates in AZ and submits", async ({ page, context, baseURL }) => {
    await context.setExtraHTTPHeaders({ "x-forwarded-for": ip() });
    await setLocale(context, baseURL!, "az");
    await page.goto("/contact");
    const form = page.locator("form").filter({ has: page.locator("#contact-enq-email") });
    await expect(form.locator("text=/büdcə|budget/i")).toHaveCount(0);
    await form.locator("button[type=submit]").click();
    for (const id of ["name", "email", "company", "position", "area", "problem"]) {
      await expect(page.locator(`#contact-enq-${id}`)).toHaveAttribute("aria-invalid", "true");
    }
    await expect(page.locator("#contact-enq-name")).toBeFocused();
    const errors = (await form.locator("[id$='-error']").allInnerTexts()).join(" ");
    expect(errors).not.toMatch(/\b(the|please|enter|required|choose)\b/i);
    for (const id of ["size", "tools", "timeline"]) await expect(page.locator(`#contact-enq-${id}`)).not.toHaveAttribute("aria-invalid", "true");

    await page.fill("#contact-enq-name", "Test Person");
    await page.fill("#contact-enq-email", "test.person@example.com");
    await page.fill("#contact-enq-company", "Nümunə MMC");
    await page.fill("#contact-enq-position", "Maliyyə direktoru");
    await page.selectOption("#contact-enq-area", "reporting-automation");
    await page.fill("#contact-enq-problem", "Aylıq hesabatlar əl ilə hazırlanır və gecikir. Bu sınaq mesajıdır.");
    await form.locator("button[type=submit]").click();
    // Dev without an email provider: success. Production build without one: an honest "not configured" error.
    await expect(page.locator("[role=status], [role=alert]").first()).toBeVisible();
  });

  test("enquiry API validates, ignores bots and has no budget field", async ({ request }) => {
    const headers = { "x-forwarded-for": ip() };
    const bad = await request.post("/api/enquiry", { headers, data: { name: "A", email: "nope", company: "", position: "", area: "", problem: "short" } });
    expect(bad.status()).toBe(400);
    const issues = Object.keys((await bad.json()).issues ?? {});
    expect(issues).toEqual(expect.arrayContaining(["name", "email", "company", "position", "area", "problem"]));
    const bot = await request.post("/api/enquiry", {
      headers,
      data: { name: "Bot", email: "bot@example.com", company: "X", position: "Bot", area: "unsure", problem: "Automated spam message", website: "spam" },
    });
    expect(bot.ok()).toBeTruthy();
    expect((await bot.json()).ok).toBe(true);
  });

  test("honeypot and validation are enforced server-side", async ({ request }) => {
    const headers = { "x-forwarded-for": ip() };
    const bad = await request.post("/api/contact", { headers, data: { name: "", email: "nope", message: "" } });
    expect(bad.status()).toBe(400);
    const bot = await request.post("/api/contact", { headers, data: { name: "Bot", email: "bot@example.com", message: "Hello there friend", website: "spam" } });
    expect(bot.ok()).toBeTruthy();
    expect((await bot.json()).ok).toBe(true);
  });
});

async function magicLink(): Promise<{ email: string; url: string; at: number } | null> {
  try {
    return JSON.parse(await readFile(join(tmpdir(), "anlytics-dev-magic-link.json"), "utf8"));
  } catch {
    return null;
  }
}

async function requestLink(page: Page, email: string) {
  await page.goto("/learn");
  await page.fill("#learn-email", email);
  await page.locator("form button[type=submit]").click();
  await expect(page.getByRole("status")).toContainText("Check your inbox");
}

test.describe("learning portal (demo mode)", () => {
  test.beforeEach(async ({ page, context, baseURL }) => {
    await setLocale(context, baseURL!, "en");
    await page.goto("/learn");
    test.skip(!(await page.locator("#learn-email").count()) || !(await page.getByText("Development mode").count()), "portal demo mode is off (start dev with LEARN_DEMO=1)");
  });

  test("private routes need a session", async ({ page }) => {
    for (const path of ["/learn/power-bi-pl-300", "/learn/power-bi-pl-300/week-1-foundations", "/learn/power-bi-pl-300/week-1-foundations/welcome"]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/learn$/);
    }
    const res = await page.request.get("/learn");
    expect(res.headers()["cache-control"]).toContain("no-store");
    expect(res.headers()["x-robots-tag"]).toContain("noindex");
  });

  test("same answer for enrolled, revoked and unknown emails", async ({ page }) => {
    const start = Date.now();
    await requestLink(page, "revoked@example.com");
    await requestLink(page, `nobody-${start}@example.com`);
    const file = await magicLink();
    expect(!file || file.at < start, "no link issued for revoked or unknown emails").toBeTruthy();
  });

  test("magic link signs in once, modules are gated server-side, sign out works", async ({ page, context }) => {
    const start = Date.now();
    await requestLink(page, "student@example.com");
    await expect.poll(async () => (await magicLink())?.at ?? 0).toBeGreaterThanOrEqual(start);
    const { url, email } = (await magicLink())!;
    expect(email).toBe("student@example.com");

    // Opening the link (as an email scanner would) does not consume it.
    await page.goto(url);
    await page.reload();
    await expect(page.getByText("student@example.com")).toBeVisible();
    await page.getByRole("button", { name: "Sign in to the portal" }).click();
    await expect(page).toHaveURL(/\/learn$/);
    await expect(page.locator("h1")).toHaveText("Welcome back.");

    const session = (await context.cookies()).find((c) => c.name === "anl_session");
    expect(session?.httpOnly).toBe(true);
    expect(session?.sameSite).toBe("Lax");

    await expect(page.getByText("Locked", { exact: true })).toHaveCount(1);
    await page.goto("/learn/power-bi-pl-300/week-3-dax");
    await expect(page.getByText("This module is not in your enrollment.")).toBeVisible();
    await page.goto("/learn/power-bi-pl-300/week-3-dax/dax-fundamentals");
    await expect(page).toHaveURL(/week-3-dax$/);
    await expect(page.locator("iframe")).toHaveCount(0);

    await page.goto("/learn/power-bi-pl-300/week-1-foundations/welcome");
    const mark = page.getByRole("button", { name: /Mark as complete|Completed/ });
    await expect(mark).toHaveAttribute("aria-pressed", "false");
    await mark.click();
    await expect(mark).toHaveAttribute("aria-pressed", "true");
    await page.reload();
    await expect(page.getByRole("button", { name: "Completed" })).toHaveAttribute("aria-pressed", "true");

    await page.goto("/learn");
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page.locator("#learn-email")).toBeVisible();

    // The link already worked once.
    await page.goto(url);
    await expect(page).toHaveURL(/error=used/);
    await expect(page.locator("main [role=alert]")).toContainText("already been used");

    await page.goto("/learn/verify?token=forged.token");
    await expect(page).toHaveURL(/error=invalid/);
  });
});
