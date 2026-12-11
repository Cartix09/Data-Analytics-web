import { expect, test } from "@playwright/test";
import { PAGES, auditPage, collectErrors, scrollThrough, setLocale } from "./helpers";

/**
 * Every page, in both languages, at every viewport in both engines:
 * no horizontal overflow, no hidden reveal blocks, no dashes, aligned card
 * rows, no clipped text, correct <html lang>, no console errors.
 */
for (const locale of ["en", "az"] as const) {
  for (const path of PAGES) {
    test(`${locale} ${path}`, async ({ page, context, baseURL }, info) => {
      await setLocale(context, baseURL!, locale);
      const errors = collectErrors(page);
      const res = await page.goto(path, { waitUntil: "load" });
      expect(res?.status(), "HTTP status").toBe(200);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(page.locator("h1")).toHaveCount(1);

      await scrollThrough(page);
      const audit = await page.evaluate(auditPage, locale);
      expect.soft(audit.offscreen, "elements outside the viewport").toEqual([]);
      expect.soft(audit.pending, "reveal blocks left hidden").toBe(0);
      expect.soft(audit.dashes, "em or en dashes in copy").toEqual([]);
      expect.soft(audit.misaligned, "card rows out of line").toEqual([]);
      expect.soft(audit.clipped, "clipped text").toEqual([]);
      if (locale === "az") expect.soft(audit.english, "English left on AZ page").toEqual([]);
      expect.soft(errors, "console errors").toEqual([]);

      if (info.project.name.endsWith("1440x900") || info.project.name.endsWith("390x844")) {
        const slug = path === "/" ? "home" : path.slice(1).replace(/\//g, "_");
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior }));
        await page.waitForTimeout(300);
        await page.screenshot({ path: `test-results/shots/${info.project.name}/${locale}-${slug}.png`, fullPage: true });
      }
    });
  }
}

test("unknown route renders the localized 404", async ({ page }) => {
  const res = await page.goto("/this-page-does-not-exist");
  expect(res?.status()).toBe(404);
  await expect(page.locator("h1")).toHaveCount(1);
});

test("layout does not shift after load", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "Layout Instability API is Chromium-only");
  await page.goto("/", { waitUntil: "load" });
  await page.waitForTimeout(1500);
  const cls = await page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        let total = 0;
        new PerformanceObserver((list) => {
          for (const e of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!e.hadRecentInput) total += e.value;
        }).observe({ type: "layout-shift", buffered: true });
        setTimeout(() => resolve(total), 400);
      })
  );
  expect(cls).toBeLessThan(0.02);
});
