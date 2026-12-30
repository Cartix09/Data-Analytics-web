import { expect, test, type Page } from "@playwright/test";
import { az } from "../content/bootcamp/az";
import { en } from "../content/bootcamp/en";
import { BOOTCAMP_SETTINGS } from "../content/bootcamp/settings";
import { buildMessage, offerState } from "../lib/bootcamp/offer";
import { collectErrors, setLocale } from "./helpers";

/**
 * The /bootcamp campaign page. Runs against a development server or a
 * production build started with BOOTCAMP_PREVIEW=1 (the campaign is a draft
 * until Alish confirms the offer). WhatsApp and Instagram are never
 * contacted: their addresses are answered locally.
 */

/** Interaction flows: desktop Chrome, desktop Safari, iPad and iPhone. */
const FLOW = new Set(["chromium-1440x900", "webkit-1440x900", "webkit-768x1024", "webkit-390x844"]);
const WA = `https://wa.me/48502909557?text=${encodeURIComponent(az.messages.join)}`;

async function stubMessengers(page: Page) {
  await page.context().route(/^https:\/\/(wa\.me|ig\.me|www\.instagram\.com)\//, (r) => r.fulfill({ status: 200, contentType: "text/html", body: "<title>stub</title>" }));
}

type SentEvent = { e: string; d?: string; s?: string; m?: string; c?: string };

/**
 * Campaign events the page sends. Neither engine shows a beacon's body to the
 * test, so the page keeps a copy of each one; the real beacon still goes out.
 */
async function events(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __bcEvents: string[] };
    w.__bcEvents = [];
    const send = navigator.sendBeacon?.bind(navigator);
    if (!send) return;
    navigator.sendBeacon = (url, data) => {
      if (String(url).endsWith("/api/bootcamp/event") && data instanceof Blob) void data.text().then((t) => w.__bcEvents.push(t));
      return send(url, data);
    };
  });
  return async (): Promise<SentEvent[]> =>
    (await page.evaluate(() => (window as unknown as { __bcEvents?: string[] }).__bcEvents ?? [])).map((t) => JSON.parse(t) as SentEvent);
}

test.describe("bootcamp campaign", () => {
  test("opens in Azerbaijani whatever the site language, with no overflow or console errors", async ({ page, context, baseURL }) => {
    await setLocale(context, baseURL!, "en");
    const errors = collectErrors(page);
    await page.goto("/bootcamp");
    await expect(page.locator("html")).toHaveAttribute("lang", "az");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Satışlar düşüb.");
    await expect(page).toHaveTitle(az.meta.title);
    // Walk the page so lazy blocks render, then check width and errors.
    for (let y = 0; y < 40; y++) {
      const end = await page.evaluate(() => {
        window.scrollBy(0, Math.round(window.innerHeight * 0.8));
        return window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      });
      await page.waitForTimeout(120);
      if (end) break;
    }
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    // Every call to action is a comfortable tap target.
    const small = await page.locator("[data-cta]").evaluateAll((els) => els.filter((el) => el.getBoundingClientRect().height < 44).length);
    expect(small).toBe(0);
    expect(errors).toEqual([]);
  });

  test("English is a complete translation", async ({ page }, info) => {
    test.skip(!FLOW.has(info.project.name));
    await page.goto("/bootcamp/en");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Sales are down.");
    await expect(page.getByText(en.hero.trust)).toBeVisible();
    const text = await page.locator("main").innerText();
    // No Azerbaijani letters left in the English page.
    expect(text).not.toMatch(/[əğışƏĞİŞ]/);
    await page.getByRole("link", { name: en.header.switchLabel }).click();
    await expect(page).toHaveURL(/\/bootcamp$/);
  });

  test("the hero question: ten charts, then four questions down to two stores", async ({ page }, info) => {
    test.skip(!FLOW.has(info.project.name));
    await page.goto("/bootcamp");
    const board = page.getByTestId("bc-board");
    await expect(board.getByText(az.board.chartsStrong)).toBeVisible();
    await board.getByRole("button", { name: az.board.optQuestions }).click();
    await expect(board.getByText(az.board.steps[0].a)).toBeVisible();
    await board.getByRole("button", { name: `3. ${az.board.steps[2].q}` }).click();
    await expect(board.getByText(az.board.steps[2].a)).toBeVisible();
    await board.getByRole("button", { name: `4. ${az.board.steps[3].q}` }).click();
    await expect(board.getByText(az.board.answerStrong)).toBeVisible();
    await expect(board.getByText(az.board.note)).toBeVisible();
    await expect(board.getByRole("img", { name: new RegExp(az.board.chartLabel) })).toBeAttached();
  });

  test("checklist feedback, without any personal details", async ({ page }, info) => {
    test.skip(!FLOW.has(info.project.name));
    await page.goto("/bootcamp");
    const items = page.locator(".bc-check");
    await expect(items).toHaveCount(5);
    await items.nth(0).click();
    await expect(page.getByText(az.checklist.few)).toBeVisible();
    await items.nth(1).click();
    await items.nth(2).click();
    await expect(page.getByText(az.checklist.many)).toBeVisible();
  });

  test("quiz: feedback after every answer, score and the right call to action", async ({ page }, info) => {
    test.skip(!FLOW.has(info.project.name));
    const sent = await events(page);
    await page.goto("/bootcamp");
    const quiz = page.getByTestId("bc-quiz");
    // Right, wrong, right: 2 / 3.
    const picks = [az.quiz.questions[0].correct, (az.quiz.questions[1].correct + 1) % 3, az.quiz.questions[2].correct];
    for (let i = 0; i < 3; i++) {
      await quiz.locator(".bc-opt").nth(picks[i]).click();
      await expect(quiz.getByText(i === 1 ? az.quiz.wrong : az.quiz.right)).toBeVisible();
      await expect(quiz.getByText(az.quiz.questions[i].why)).toBeVisible();
      await quiz.getByRole("button", { name: i < 2 ? az.quiz.next : az.quiz.seeResult }).click();
    }
    await expect(quiz.getByText("2 / 3")).toBeVisible();
    await expect(quiz.getByRole("heading", { name: az.quiz.titles.two })).toBeVisible();
    // Not perfect: free Module 0 comes first.
    await expect(quiz.locator("[data-cta]").first()).toHaveText(az.quiz.ctaFree);
    await expect.poll(async () => (await sent()).some((e) => e.e === "quiz_complete" && e.d === "2")).toBe(true);
    // All right: joining comes first.
    await quiz.getByRole("button", { name: az.quiz.restart }).click();
    for (let i = 0; i < 3; i++) {
      await quiz.locator(".bc-opt").nth(az.quiz.questions[i].correct).click();
      await quiz.getByRole("button", { name: i < 2 ? az.quiz.next : az.quiz.seeResult }).click();
    }
    await expect(quiz.getByRole("heading", { name: az.quiz.titles.all })).toBeVisible();
    await expect(quiz.locator("[data-cta]").first()).toHaveText(az.quiz.ctaJoin);
  });

  test("seven modules, Module 0 free and open, the rest expand", async ({ page }, info) => {
    test.skip(!FLOW.has(info.project.name));
    await page.goto("/bootcamp");
    const rows = page.locator(".bc-route > li");
    await expect(rows).toHaveCount(7);
    const zero = page.locator("#bc-mod-0-btn");
    await expect(zero).toHaveAttribute("aria-expanded", "true");
    await expect(zero).toContainText(az.programme.free);
    const sql = page.locator("#bc-mod-3-btn");
    await expect(sql).toHaveAttribute("aria-expanded", "false");
    await sql.click();
    await expect(sql).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByText(az.programme.modules[3].text)).toBeVisible();
    await sql.click();
    await expect(sql).toHaveAttribute("aria-expanded", "false");
  });

  test("registration sheet: WhatsApp and Instagram for joining, Module 0 and single modules", async ({ page }, info) => {
    test.skip(!FLOW.has(info.project.name));
    await stubMessengers(page);
    const sent = await events(page);
    await page.goto("/bootcamp?utm_source=instagram&utm_medium=bio&utm_campaign=new_year_2027");
    // UTM parameters are kept for the session and removed from the address.
    await expect(page).toHaveURL(/\/bootcamp$/);
    await expect.poll(async () => (await sent()).find((e) => e.e === "view")?.s).toBe("instagram");

    await page.locator('[data-cta="hero"]').first().click();
    const sheet = page.getByRole("dialog");
    await expect(sheet.getByRole("heading", { name: az.sheet.titles.join })).toBeVisible();
    await expect(sheet.getByTestId("bc-whatsapp")).toHaveAttribute("href", WA);
    await expect(sheet.getByTestId("bc-instagram")).toHaveAttribute("href", "https://ig.me/m/alishniftaliyev");

    // The WhatsApp button opens WhatsApp with the message typed in (answered locally here).
    const [wa] = await Promise.all([page.context().waitForEvent("page"), sheet.getByTestId("bc-whatsapp").click()]);
    expect(wa.url()).toBe(WA);
    await wa.close();
    const [ig] = await Promise.all([page.context().waitForEvent("page"), sheet.getByTestId("bc-instagram").click()]);
    expect(ig.url()).toBe("https://ig.me/m/alishniftaliyev");
    await ig.close();

    await sheet.getByRole("button", { name: az.sheet.tabs.free }).click();
    await expect(sheet.getByTestId("bc-whatsapp")).toHaveAttribute("href", `https://wa.me/48502909557?text=${encodeURIComponent(az.messages.free)}`);

    await sheet.getByRole("button", { name: az.sheet.tabs.modules }).click();
    await expect(sheet.getByTestId("bc-whatsapp")).toHaveAttribute("aria-disabled", "true");
    await sheet.getByLabel("3. SQL").check();
    await sheet.getByLabel("4. Power BI").check();
    await expect(sheet.getByTestId("bc-message")).toContainText("Modul 3 (SQL), Modul 4 (Power BI)");
    await expect(sheet.getByTestId("bc-whatsapp")).not.toHaveAttribute("aria-disabled", "true");

    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
    await expect
      .poll(async () => {
        const all = await sent();
        return ["cta_click", "whatsapp_click", "instagram_click"].every((e) => all.some((x) => x.e === e && x.s === "instagram" && x.c === "new_year_2027"));
      })
      .toBe(true);
  });

  test("application form: checks the fields and confirms without granting access", async ({ page }, info) => {
    test.skip(!FLOW.has(info.project.name));
    const sent = await events(page);
    await page.goto("/bootcamp");
    await page.locator('[data-cta="ps"]').click();
    const sheet = page.getByRole("dialog");
    const formLink = sheet.getByRole("button", { name: az.sheet.form });
    test.skip(!(await formLink.count()), "The form is only offered where submissions can be delivered.");
    await formLink.click();
    await sheet.getByRole("button", { name: az.form.submit }).click();
    await expect(sheet.getByText(az.form.errors.name)).toBeVisible();
    await expect(sheet.getByText(az.form.errors.email)).toBeVisible();
    await sheet.getByLabel(az.form.name).fill("Test Tələbə");
    await sheet.getByLabel(az.form.email).fill("bootcamp.test@example.test");
    await sheet.getByLabel(new RegExp(az.form.phone)).fill("+994 50 000 00 00");
    const [res] = await Promise.all([page.waitForResponse("**/api/bootcamp/apply"), sheet.getByRole("button", { name: az.form.submit }).click()]);
    const body = await res.json();
    expect(body.ok).toBe(true);
    await expect(sheet.getByText(az.form.successTitle)).toBeVisible();
    await expect(sheet.getByText(az.form.successBody)).toBeVisible();
    await expect
      .poll(async () => {
        const all = await sent();
        return all.some((e) => e.e === "application_submit" && e.d === "free") && all.some((e) => e.e === "free_request" && e.d === "form");
      })
      .toBe(true);
  });

  test("phones: the sticky button appears after the hero and steps aside at the offer", async ({ page }, info) => {
    test.skip(!/-(390|428|375)x/.test(info.project.name));
    await page.goto("/bootcamp");
    const bar = page.getByTestId("bc-sticky");
    await expect(bar).toHaveAttribute("data-on", "false");
    await page.locator("#bc-hero-cta").evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().bottom + window.scrollY + 200));
    await expect(bar).toHaveAttribute("data-on", "true");
    await page.getByTestId("bc-offer").scrollIntoViewIfNeeded();
    await expect(bar).toHaveAttribute("data-on", "false");
  });
});

test.describe("Instagram in-app browser", () => {
  test.use({
    viewport: { width: 390, height: 664 },
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22C152 Instagram 361.0.0.35.82 (iPhone14,5; iOS 18_2; en_US; en; scale=3.00; 1170x2532; 667802149)",
  });

  test("works in a short viewport with the Instagram user agent", async ({ page }, info) => {
    test.skip(info.project.name !== "webkit-390x844");
    await stubMessengers(page);
    const errors = collectErrors(page);
    await page.goto("/bootcamp?utm_source=instagram&utm_medium=story");
    await expect(page.locator('[data-cta="hero"]').first()).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    await page.locator('[data-cta="hero"]').first().click();
    const sheet = page.getByRole("dialog");
    await expect(sheet.getByTestId("bc-whatsapp")).toBeInViewport();
    // The sheet fits the short screen and scrolls inside itself.
    const box = await sheet.boundingBox();
    expect(box!.height).toBeLessThanOrEqual(664);
    expect(errors).toEqual([]);
  });
});

test.describe("main site unchanged", () => {
  test("home, consulting and courses keep the site header and language", async ({ page }, info) => {
    test.skip(!FLOW.has(info.project.name));
    for (const path of ["/", "/consulting", "/courses"]) {
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
      await expect(page.locator(".bc")).toHaveCount(0);
      await expect(page.locator("header").first()).toBeVisible();
    }
  });
});

test.describe("offer rules", () => {
  test.skip(({ browserName, viewport }) => browserName !== "chromium" || viewport?.width !== 1440, "Pure logic: once is enough.");
  const base = { ...BOOTCAMP_SETTINGS, status: "live" as const };
  const at = (iso: string) => new Date(iso);

  test("early price and bonus until the early end date, in Baku time", () => {
    const s = { ...base, early: { ...base.early, endsOn: "2027-01-31" } };
    const before = offerState(s, at("2027-01-31T19:59:00Z")); // 23:59 in Baku
    expect(before).toMatchObject({ early: true, price: 200, bonus: true, phase: "open" });
    const after = offerState(s, at("2027-01-31T20:00:01Z")); // 1 February in Baku
    expect(after).toMatchObject({ early: false, price: 300, bonus: false });
  });

  test("the early price ends when the counted places are taken, and a count shows only when asked", () => {
    expect(offerState(base).seatsLeft).toBeUndefined();
    const shown = offerState({ ...base, availability: { show: true, taken: 7 } });
    expect(shown).toMatchObject({ early: true, seatsLeft: 13 });
    const full = offerState({ ...base, availability: { show: true, taken: 20 } });
    expect(full).toMatchObject({ early: false, price: 300, bonus: false, seatsLeft: undefined });
  });

  test("no discount that is not a discount; closed and upcoming phases", () => {
    expect(offerState({ ...base, early: { ...base.early, price: 300 } }).early).toBe(false);
    expect(offerState({ ...base, bonusEnabled: false }).bonus).toBe(false);
    expect(offerState({ ...base, status: "closed" })).toMatchObject({ phase: "closed", early: false });
    expect(offerState({ ...base, endsOn: "2027-02-28" }, at("2027-03-01T00:00:00Z")).phase).toBe("closed");
    expect(offerState({ ...base, startsOn: "2027-01-05" }, at("2027-01-04T12:00:00Z")).phase).toBe("upcoming");
  });

  test("pre-filled messages for joining, Module 0 and chosen modules", () => {
    const c = { messages: az.messages, meta: az.meta, modules: az.programme.modules };
    expect(buildMessage(c, "join", [])).toBe(az.messages.join);
    expect(buildMessage(c, "free", [])).toBe(az.messages.free);
    expect(buildMessage(c, "modules", [4, 3])).toContain("Modul 3 (SQL), Modul 4 (Power BI)");
    expect(buildMessage(c, "join", [], "instagram / story")).toMatch(/\n\n.*instagram \/ story$/);
    const e = { messages: en.messages, meta: en.meta, modules: en.programme.modules };
    expect(buildMessage(e, "modules", [1])).toContain("Module 1 (Excel)");
  });
});
