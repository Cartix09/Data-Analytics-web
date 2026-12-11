import { expect, test } from "@playwright/test";
import { PAGES } from "./helpers";

/** Every public page carries a canonical URL and a social card image that loads. */
test("canonical and social image on every page", async ({ page, request }, testInfo) => {
  test.skip(testInfo.project.name !== "chromium-1440x900", "metadata is the same in every browser");
  for (const pg of PAGES.filter((p) => p !== "/learn" && p !== "/login")) {
    await page.goto(pg);
    const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
    expect(new URL(canonical!).pathname.replace(/\/$/, "") || "/", pg).toBe(pg);
    for (const sel of ['meta[property="og:image"]', 'meta[name="twitter:image"]']) {
      const content = await page.locator(sel).first().getAttribute("content");
      expect(content, `${pg} ${sel}`).toMatch(/\/opengraph-image(\?.*)?$/);
    }
  }
  const img = await request.get("/opengraph-image");
  expect(img.status()).toBe(200);
  expect(img.headers()["content-type"]).toBe("image/png");
});
