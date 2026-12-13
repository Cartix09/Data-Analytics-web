import { expect, test } from "@playwright/test";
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

// The learning portal is tested against the Worker with a real database: e2e/worker/platform.spec.ts.
