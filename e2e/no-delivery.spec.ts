import { expect, test } from "@playwright/test";
import { PAGES, setLocale } from "./helpers";

/**
 * A production build with no email or enquiry log configured must not offer
 * forms that cannot deliver, must say so plainly, and must offer a real way
 * to reach Alish. Run against such a build with E2E_EXPECT_NO_DELIVERY=1.
 */
test.skip(process.env.E2E_EXPECT_NO_DELIVERY !== "1", "needs a production build without delivery configured");

// Configuration names, not the providers themselves: the privacy policy must
// name Resend and Cloudflare as processors.
const SETUP_WORDS = /RESEND_[A-Z]|NEXT_PUBLIC|API_KEY|AUTH_SECRET|CONTACT_TO_EMAIL|ENQUIRY_WEBHOOK|\.env\b|environment variable/i;

test("forms are replaced by direct contact, in English and Azerbaijani", async ({ page, context, baseURL }) => {
  for (const [locale, title] of [["en", "Contact us directly"], ["az", "Birbaşa əlaqə saxlayın"]] as const) {
    await context.clearCookies();
    await setLocale(context, baseURL!, locale);
    for (const path of ["/contact", "/consulting", "/corporate-training"]) {
      await page.goto(path);
      const panel = page.locator("[data-direct-contact]");
      await expect(panel, `${locale} ${path}`).toBeVisible();
      await expect(panel).toContainText(title);
      await expect(panel.locator('a[href^="https://www.linkedin.com/"], a[href^="mailto:"]').first()).toBeVisible();
      await expect(page.locator("main form"), `${locale} ${path}: no undeliverable form`).toHaveCount(0);
    }
  }
});

test("no page shows setup instructions or configuration names to visitors", async ({ page }) => {
  for (const path of PAGES) {
    await page.goto(path);
    expect(await page.locator("body").innerText(), path).not.toMatch(SETUP_WORDS);
  }
});

test("the newsletter sign-up is hidden instead of failing", async ({ page }) => {
  await page.goto("/resources");
  await expect(page.locator('input[type="email"]')).toHaveCount(0);
});

test("the API refuses instead of pretending to deliver", async ({ request }) => {
  const res = await request.post("/api/enquiry", {
    headers: { "x-forwarded-for": "203.0.113.9" },
    data: { name: "Test", email: "test@example.test", company: "Example", position: "Owner", area: "unsure", problem: "Checking the not-configured path." },
  });
  expect(res.status()).toBe(503);
  const body = await res.json();
  expect(body.ok).toBe(false);
  expect(JSON.stringify(body)).not.toMatch(SETUP_WORDS);
});
