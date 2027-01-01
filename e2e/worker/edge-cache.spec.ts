import { test, expect, type APIRequestContext, type APIResponse } from "@playwright/test";
import { adminSignIn, newContext, toast, trackToasts } from "./support";

/**
 * The edge cache in front of Next.js (worker/edge-cache.ts): public pages are
 * served from Cloudflare's cache, one copy per language; signed-in visitors,
 * staff previews and the private areas never are; a publish in the admin
 * panel shows on the next view. `x-anl-cache` says what the cache did.
 */
const OWNER = "owner@example.test";

const get = (request: APIRequestContext, path: string, headers: Record<string, string> = {}) => request.get(path, { headers, maxRedirects: 0 });
const lang = async (res: APIResponse) => /<html[^>]*\slang="([a-z]+)"/.exec(await res.text())?.[1];

/** Requests until the copy is served from the cache (it is stored just after the first answer). */
async function untilHit(request: APIRequestContext, path: string, headers: Record<string, string> = {}): Promise<APIResponse> {
  let last: APIResponse | undefined;
  await expect
    .poll(async () => {
      last = await get(request, path, headers);
      return last.headers()["x-anl-cache"];
    }, { timeout: 20_000, intervals: [100, 250, 500, 1000] })
    .toBe("HIT");
  return last!;
}

test.describe.serial("edge cache for public pages", () => {
  test("public pages are served from the cache, never in the wrong language", async ({ request }) => {
    for (const path of ["/about", "/courses", "/"]) {
      const az = await untilHit(request, path, { cookie: "anlytics_locale=az" });
      expect(await lang(az)).toBe("az");
      // The Azerbaijani copy is cached; English visitors still get English.
      const en = await get(request, path, { cookie: "anlytics_locale=en" });
      expect(await lang(en)).toBe("en");
      const enHit = await untilHit(request, path, { cookie: "anlytics_locale=en" });
      expect(await lang(enHit)).toBe("en");
      // No cookie, or an unknown value, is English (lib/i18n.ts getLocale).
      expect(await lang(await untilHit(request, path))).toBe("en");
      expect(await lang(await get(request, path, { cookie: "anlytics_locale=xx" }))).toBe("en");
      expect(await lang(await untilHit(request, path, { cookie: "anlytics_locale=az" }))).toBe("az");
      // The browser gets the page's own headers: never told to keep it.
      expect(enHit.headers()["cache-control"] ?? "").not.toContain("public");
      expect(enHit.headers()["set-cookie"]).toBeUndefined();
    }
    // A cached page points at scripts of the running build.
    const html = await (await untilHit(request, "/")).text();
    const script = /<script[^>]+src="(\/_next\/static\/[^"]+\.js)"/.exec(html)?.[1];
    expect(script).toBeTruthy();
    expect((await request.get(script!)).status()).toBe(200);
  });

  test("link prefetches are cached per language", async ({ request }) => {
    const rsc = { rsc: "1" };
    const az = await untilHit(request, "/?_rsc=e2eaz", { ...rsc, cookie: "anlytics_locale=az" });
    const en = await untilHit(request, "/?_rsc=e2eaz", { ...rsc, cookie: "anlytics_locale=en" });
    expect(az.headers()["content-type"]).toContain("text/x-component");
    const [azText, enText] = [await az.text(), await en.text()];
    expect(azText).toContain("Haqqımızda");
    expect(enText).toContain("About");
    expect(enText).not.toContain("Haqqımızda");
    // Navigation state headers give their own copy.
    const prefetch = await get(request, "/about?_rsc=e2epf", { ...rsc, "next-router-prefetch": "1", cookie: "anlytics_locale=az" });
    expect(prefetch.status()).toBe(200);
    expect(["MISS", "HIT"]).toContain(prefetch.headers()["x-anl-cache"]);
  });

  test("signed-in visitors, staff previews and private areas are never cached", async ({ request }) => {
    await untilHit(request, "/about");
    for (const cookie of ["anl_session=not-a-real-session", "__Host-anl_session=not-a-real-session", "anl_preview=1", "anlytics_locale=az; anl_session=x"]) {
      const res = await get(request, "/about", { cookie });
      expect(res.status(), cookie).toBe(200);
      expect(res.headers()["x-anl-cache"], cookie).toBeUndefined();
    }
    for (const path of ["/learn", "/admin/login", "/admin", "/api/learn/video/e2e-lesson", "/api/learn/file/e2e-file", "/api/learn/progress"]) {
      for (let i = 0; i < 2; i++) {
        const res = await get(request, path);
        expect(res.headers()["x-anl-cache"], path).toBeUndefined();
      }
    }
    const learn = await get(request, "/learn");
    expect(learn.headers()["cache-control"]).toContain("no-store");
    // Forms and other writes go straight to the app.
    const post = await request.post("/api/enquiry", { data: {}, failOnStatusCode: false });
    expect(post.headers()["x-anl-cache"]).toBeUndefined();
    // Unknown query parameters render uncached; ad parameters share the page's copy.
    expect((await get(request, "/about?e2e=1")).headers()["x-anl-cache"]).toBeUndefined();
    expect((await get(request, "/about?utm_source=e2e&fbclid=abc")).headers()["x-anl-cache"]).toBe("HIT");
    // Missing pages are never stored.
    for (let i = 0; i < 2; i++) {
      const missing = await get(request, "/courses/e2e-no-such-course");
      expect(missing.status()).toBe(404);
      expect(missing.headers()["x-anl-cache"]).toBe("SKIP");
    }
    // Language links set a cookie and redirect: not cached. (Last: the cookie it sets stays in this request context.)
    const langLink = await get(request, "/about?lang=az");
    expect(langLink.status()).toBe(307);
    expect(langLink.headers()["x-anl-cache"]).toBeUndefined();
  });

  test("publishing in the admin panel shows on the next view, in both languages", async ({ browser, request }, info) => {
    const tag = `${info.project.name.replace(/[^a-z0-9]/g, "").slice(0, 12)}${Date.now().toString(36)}`;
    for (const cookie of ["anlytics_locale=en", "anlytics_locale=az"]) {
      await untilHit(request, "/", { cookie });
      await untilHit(request, "/?_rsc=e2epub", { rsc: "1", cookie });
    }

    const ctx = await newContext(browser, info);
    const admin = await ctx.newPage();
    await trackToasts(admin);
    admin.on("dialog", (d) => d.accept());
    await adminSignIn(admin, OWNER);
    await admin.goto("/admin/website/home");
    await admin.fill("#h1-en", `Edge cache headline ${tag}`);
    await admin.fill("#h1-az", `Keş başlığı ${tag}`);
    await admin.getByRole("button", { name: "Publish", exact: true }).click();
    await toast(admin, /Published/);
    await ctx.close();

    const en = await get(request, "/", { cookie: "anlytics_locale=en" });
    expect(en.headers()["x-anl-cache"]).toBe("MISS");
    const enHtml = await en.text();
    expect(enHtml).toContain(`Edge cache headline ${tag}`);
    expect(enHtml).not.toContain(`Keş başlığı ${tag}`);
    const az = await get(request, "/", { cookie: "anlytics_locale=az" });
    expect(await az.text()).toContain(`Keş başlığı ${tag}`);
    expect(await (await get(request, "/?_rsc=e2epub", { rsc: "1", cookie: "anlytics_locale=en" })).text()).toContain(`Edge cache headline ${tag}`);
    // And the new copy is what the cache serves from now on.
    expect(await (await untilHit(request, "/", { cookie: "anlytics_locale=en" })).text()).toContain(`Edge cache headline ${tag}`);
  });

  test("a page served from the cache starts and navigates normally, ad parameters included", async ({ browser, request }, info) => {
    await untilHit(request, "/consulting", { cookie: "anlytics_locale=az" });
    const ctx = await newContext(browser, info);
    await ctx.addCookies([{ name: "anlytics_locale", value: "az", url: info.project.use.baseURL! }]);
    const page = await ctx.newPage();
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    const res = await page.goto("/consulting?utm_source=e2e&fbclid=e2e");
    expect(res?.headers()["x-anl-cache"]).toBe("HIT");
    await expect(page.locator("html")).toHaveAttribute("lang", "az");
    await page.waitForLoadState("networkidle");
    expect(page.url()).toContain("utm_source=e2e");
    // Client navigation (the link is prefetched, possibly from the cache), from the footer on every device.
    const about = page.getByRole("contentinfo").locator('a[href="/about"]').first();
    await about.scrollIntoViewIfNeeded();
    await about.click();
    await expect(page).toHaveURL(/\/about$/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "az");
    expect(errors).toEqual([]);
    await ctx.close();
  });
});
