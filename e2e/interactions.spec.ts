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
