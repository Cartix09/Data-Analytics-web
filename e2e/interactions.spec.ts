import { expect, test } from "@playwright/test";
import { setLocale } from "./helpers";

test.describe("illustrative dashboard", () => {
  test.beforeEach(async ({ context, baseURL }) => setLocale(context, baseURL!, "en"));

  test("filters change the data", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    const dash = page.locator("section.dash").first();
    await expect(dash).toBeVisible();
    await expect(dash.getByText("Illustrative data")).toBeVisible();

    const kpis = dash.locator(".dash-kpis");
    const firstValue = async () => (await kpis.locator(".subgrid-card").first().innerText()).trim();
    const before = await firstValue();
    await expect(kpis).toContainText("Revenue");

    await dash.getByRole("radio", { name: "Supply" }).click();
    await expect(dash.getByRole("radio", { name: "Supply" })).toHaveAttribute("aria-checked", "true");
    await expect(kpis).toContainText("Forecast accuracy");
    await expect.poll(firstValue).not.toBe(before);

    await dash.getByRole("radio", { name: "Finance" }).click();
    await expect(kpis).toContainText("Operating cost");

    const chart = dash.getByRole("group").first();
    const axisBefore = await chart.locator("svg text").allTextContents();
    await dash.getByRole("radio", { name: "3M" }).click();
    await expect.poll(async () => (await chart.locator("svg text").allTextContents()).join("|")).not.toBe(axisBefore.join("|"));

    const region = dash.locator("select");
    const kpiText = await kpis.innerText();
    await region.selectOption({ index: 2 });
    await expect.poll(async () => kpis.innerText()).not.toBe(kpiText);
  });

  test("chart reads out values by pointer, touch and keyboard", async ({ page }, info) => {
    await page.goto("/", { waitUntil: "networkidle" });
    const dash = page.locator("section.dash").first();
    const chart = dash.getByRole("group").first();
    await chart.scrollIntoViewIfNeeded();
    const tip = dash.locator("[data-chart-tooltip]");
    const box = (await chart.locator("svg").first().boundingBox())!;

    if (info.project.use.hasTouch) {
      await page.touchscreen.tap(box.x + box.width * 0.6, box.y + box.height * 0.5);
      await expect(tip).toBeVisible();
      await dash.getByText(/Hover or tap/).tap();
      await expect(tip).toBeHidden();
    } else {
      await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.5);
      await expect(tip).toBeVisible();
      const first = await tip.innerText();
      await page.mouse.move(box.x + box.width * 0.9, box.y + box.height * 0.5);
      await expect.poll(() => tip.innerText()).not.toBe(first);
      await page.mouse.move(box.x + box.width * 0.5, box.y - 40);
      await expect(tip).toBeHidden();
    }

    await chart.focus();
    await page.keyboard.press("Home");
    await expect(tip).toBeVisible();
    await expect(tip).toContainText("Jan");
    await page.keyboard.press("ArrowRight");
    await expect(tip).toContainText("Feb");
    await expect(chart.locator("[aria-live]")).not.toHaveText("");
    await page.keyboard.press("Escape");
    await expect(tip).toBeHidden();
  });

  test("tooltip stays inside the chart", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    const dash = page.locator("section.dash").first();
    const chart = dash.getByRole("group").first();
    await chart.focus();
    const frame = (await chart.boundingBox())!;
    for (const key of ["Home", "End"]) {
      await page.keyboard.press(key);
      const tip = (await dash.locator("[data-chart-tooltip]").boundingBox())!;
      expect(tip.x).toBeGreaterThanOrEqual(frame.x - 1);
      expect(tip.x + tip.width).toBeLessThanOrEqual(frame.x + frame.width + 1);
    }
  });
});

test.describe("mobile navigation", () => {
  test("menu opens, locks scroll, traps Escape and navigates", async ({ page, context, baseURL }, info) => {
    test.skip((info.project.use.viewport?.width ?? 0) >= 1024, "desktop shows the full nav");
    await setLocale(context, baseURL!, "en");
    await page.goto("/", { waitUntil: "networkidle" });
    await page.evaluate(() => window.scrollTo({ top: 600, behavior: "instant" as ScrollBehavior }));
    const button = page.getByRole("button", { name: "Open menu" });
    await button.click();
    const sheet = page.locator("#mobile-menu");
    await expect(sheet).not.toHaveAttribute("inert", "");
    await expect(page.getByRole("button", { name: "Close menu" })).toHaveAttribute("aria-expanded", "true");
    expect(await page.evaluate(() => getComputedStyle(document.body).position)).toBe("fixed");

    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Open menu" })).toBeFocused();
    expect(await page.evaluate(() => Math.round(window.scrollY))).toBe(600);

    await page.getByRole("button", { name: "Open menu" }).click();
    await sheet.getByRole("link", { name: "Consulting" }).click();
    await expect(page).toHaveURL(/\/consulting$/);
    await expect(sheet).toHaveAttribute("inert", "");
    expect(await page.evaluate(() => getComputedStyle(document.body).position)).not.toBe("fixed");
  });
});

test.describe("accordions", () => {
  test("FAQ opens and closes with the keyboard", async ({ page, context, baseURL }) => {
    await setLocale(context, baseURL!, "en");
    await page.goto("/consulting", { waitUntil: "networkidle" });
    const first = page.locator("button[aria-expanded]").filter({ hasText: /\?/ }).first();
    await first.scrollIntoViewIfNeeded();
    const was = await first.getAttribute("aria-expanded");
    await first.focus();
    await page.keyboard.press("Enter");
    await expect(first).toHaveAttribute("aria-expanded", was === "true" ? "false" : "true");
  });
});

test.describe("business positioning", () => {
  test.beforeEach(async ({ context, baseURL }) => setLocale(context, baseURL!, "en"));

  test("homepage leads with consulting and keeps courses reachable", async ({ page }, info) => {
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1 })).toContainText("reporting your leadership trusts");
    const hero = page.locator("section").first();
    await expect(hero.getByRole("link", { name: "Discuss your project" })).toHaveAttribute("href", "/contact");
    await expect(hero.getByRole("link", { name: "Explore solutions" })).toHaveAttribute("href", "/consulting");
    await expect(hero.getByRole("link", { name: "See professional courses" })).toHaveAttribute("href", "/courses");

    if ((info.project.use.viewport?.width ?? 0) >= 1024) {
      const nav = page.getByRole("navigation", { name: "Primary" });
      await expect(nav.getByRole("link").first()).toHaveText("Consulting");
      await expect(nav.getByRole("link", { name: "Corporate training" })).toHaveAttribute("href", "/corporate-training");
    }

    // Problems and services come before the courses section.
    const order = await page.evaluate(() => ["problems-title", "services-title", "teams-title", "courses-title"].map((id) => document.getElementById(id)!.getBoundingClientRect().top + window.scrollY));
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    await expect(page.locator("#services-title").locator("xpath=ancestor::section[1]").locator("a[href^='/consulting#']")).toHaveCount(6);
  });

  test("a department on the homepage opens the explorer on that department", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    const link = page.getByRole("navigation", { name: "Explore solutions by department" }).getByRole("link", { name: /^Finance/ });
    await link.scrollIntoViewIfNeeded();
    await link.click();
    await expect(page).toHaveURL(/\/consulting\?team=finance#solutions$/);
    await expect(page.getByRole("tab", { name: "Finance" })).toHaveAttribute("aria-selected", "true");
    await expect(page.locator("#fn-panel .dash-kpis")).toContainText("Operating cost");
  });

  test("corporate training has its own page and the old course URL redirects", async ({ page }) => {
    await page.goto("/courses/corporate-analytics-training", { waitUntil: "networkidle" });
    await expect(page).toHaveURL(/\/corporate-training$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Analytics training built around how your team works");
    await expect(page.locator("#enquiry-area")).toHaveValue("corporate-training");
    await expect(page.getByRole("link", { name: "See professional courses" })).toHaveAttribute("href", "/courses");
  });
});

test.describe("department explorer", () => {
  test.beforeEach(async ({ context, baseURL }) => setLocale(context, baseURL!, "en"));

  test("tabs switch the dashboard, the content and the URL", async ({ page }) => {
    await page.goto("/consulting", { waitUntil: "networkidle" });
    const tabs = page.getByRole("tablist", { name: "Business functions" });
    await tabs.scrollIntoViewIfNeeded();
    await expect(tabs.getByRole("tab")).toHaveCount(7);
    const panel = page.locator("#fn-panel");
    const kpis = panel.locator(".dash-kpis");
    await expect(panel.getByText("Illustrative data")).toBeVisible();

    await tabs.getByRole("tab", { name: "Finance" }).click();
    await expect(tabs.getByRole("tab", { name: "Finance" })).toHaveAttribute("aria-selected", "true");
    await expect(kpis).toContainText("Budget variance");
    await expect(panel.getByRole("heading", { level: 3 })).toContainText("Are we on budget");
    await expect(page).toHaveURL(/team=finance/);

    await tabs.getByRole("tab", { name: "Supply Chain" }).click();
    await expect(kpis).toContainText("Forecast accuracy");
    await expect(panel.getByRole("link", { name: "Supply Chain and Operational Analytics" })).toHaveAttribute("href", "/consulting#supply-chain-operations");

    // Keyboard: arrows move and select, End jumps to the last tab.
    await tabs.getByRole("tab", { name: "Supply Chain" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(tabs.getByRole("tab", { name: "Operations" })).toBeFocused();
    await expect(tabs.getByRole("tab", { name: "Operations" })).toHaveAttribute("aria-selected", "true");
    await expect(kpis).toContainText("Cost per order");
    await page.keyboard.press("End");
    await expect(tabs.getByRole("tab", { name: "Corporate Training" })).toHaveAttribute("aria-selected", "true");
    await expect(kpis).toContainText("Assessment score");
    await page.keyboard.press("Home");
    await expect(tabs.getByRole("tab", { name: "Executive Management" })).toBeFocused();
  });

  test("switching department never shows the previous measure in transit", async ({ page }) => {
    await page.goto("/consulting?team=finance#solutions", { waitUntil: "networkidle" });
    // Click and sample every frame for longer than the tween: a currency total must never
    // glide into the forecast accuracy figure (it once showed "129.4%").
    const values = await page.evaluate(async () => {
      const tab = [...document.querySelectorAll<HTMLElement>("[role=tab]")].find((t) => t.textContent?.trim() === "Supply Chain")!;
      tab.click();
      const seen: number[] = [];
      const start = performance.now();
      while (performance.now() - start < 900) {
        const text = document.querySelector("#fn-panel .dash-kpis .subgrid-card")?.textContent ?? "";
        const m = text.match(/(\d[\d,]*\.?\d*)%/);
        if (text.includes("Forecast accuracy") && m) seen.push(parseFloat(m[1].replace(/,/g, "")));
        await new Promise((r) => requestAnimationFrame(r));
      }
      return seen;
    });
    expect(values.length).toBeGreaterThan(0);
    expect(Math.max(...values)).toBeLessThanOrEqual(100);
  });

  test("a shared link opens the chosen department", async ({ page }) => {
    await page.goto("/consulting?team=bi#solutions", { waitUntil: "networkidle" });
    await expect(page.getByRole("tab", { name: "Business Intelligence" })).toHaveAttribute("aria-selected", "true");
    await expect(page.locator("#fn-panel .dash-kpis")).toContainText("Refresh success");
  });

  test("dashboard filters still work inside the explorer", async ({ page }) => {
    await page.goto("/consulting?team=sales#solutions", { waitUntil: "networkidle" });
    const dash = page.locator("#fn-panel section.dash");
    const kpis = dash.locator(".dash-kpis");
    const before = await kpis.innerText();
    await dash.getByRole("radio", { name: "3M" }).click();
    await expect.poll(() => kpis.innerText()).not.toBe(before);
    const mid = await kpis.innerText();
    await dash.locator("select").selectOption({ index: 1 });
    await expect.poll(() => kpis.innerText()).not.toBe(mid);
  });

  test("a service's call to action preselects it in the enquiry form", async ({ page }) => {
    await page.goto("/consulting", { waitUntil: "networkidle" });
    const link = page.locator("#reporting-automation").getByRole("link", { name: "Discuss this service" });
    await link.scrollIntoViewIfNeeded();
    await link.click();
    await expect(page).toHaveURL(/area=reporting-automation#enquiry$/);
    await expect(page.locator("#enquiry-area")).toHaveValue("reporting-automation");
    // Lands on the enquiry section (on phones its intro sits above the form).
    await expect(page.locator("#enquiry-title")).toBeInViewport();
  });
});
