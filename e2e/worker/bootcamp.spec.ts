import { test, expect, type BrowserContext, type Page } from "@playwright/test";
import { adminSignIn, confirmAction, linkFor, mails, newContext, PNG, q, shot, sql, toast, trackToasts } from "./support";

/**
 * The New Year bootcamp campaign, managed only through the admin panel, with
 * synthetic data: status, offer, texts in both languages, modules from the
 * bootcamp course, the instructor photo and testimonials, applications kept
 * apart from B2B enquiries, anonymous analytics and manual enrolment.
 *
 * The campaign is one per site, so the whole workflow runs once (desktop
 * Chromium). Every other device project checks that the bootcamp admin pages
 * fit its screen.
 */

const OWNER = "owner@example.test";
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const FULL = "chromium-desktop";

test.describe.serial("Bootcamp campaign from the admin panel", () => {
  test.describe.configure({ timeout: 360_000 });
  test.slow(({ browserName, isMobile }) => browserName === "webkit" && isMobile, "WebKit mobile emulation is slow");
  let tag = "";
  let adminCtx: BrowserContext;
  let admin: Page;
  let pubCtx: BrowserContext;
  let pub: Page;
  let courseId = "";
  let applicant = "";

  test.beforeAll(async ({ browser }, info) => {
    tag = `${info.project.name.replace(/[^a-z]/g, "").slice(0, 6)}${Date.now().toString(36).slice(-4)}`;
    adminCtx = await newContext(browser, info);
    admin = await adminCtx.newPage();
    await trackToasts(admin);
    await adminSignIn(admin, OWNER);
    pubCtx = await newContext(browser, info);
    pub = await pubCtx.newPage();
  });

  test.afterAll(async () => {
    await adminCtx?.close();
    await pubCtx?.close();
  });

  test("the bootcamp admin pages fit this screen", async ({}, info) => {
    for (const [path, heading] of [
      ["/admin/bootcamp", "Bootcamp 2027"],
      ["/admin/bootcamp/offer", "Offer and prices"],
      ["/admin/bootcamp/content", "Page text"],
      ["/admin/bootcamp/content/bootcampHero", "First screen"],
      ["/admin/bootcamp/modules", "Modules"],
      ["/admin/bootcamp/applications", "Applications"],
      ["/admin/bootcamp/students", "Students"],
      ["/admin/bootcamp/analytics", "Analytics"],
    ] as const) {
      const res = await admin.goto(path);
      expect(res?.status(), path).toBe(200);
      await expect(admin.getByRole("heading", { level: 1, name: heading })).toBeVisible();
      const overflow = await admin.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `${path} scrolls sideways`).toBeLessThanOrEqual(1);
    }
    await admin.goto("/admin/bootcamp");
    await shot(admin, info, "bc-01-overview");
  });

  test("hidden by default: visitors get 404, staff see the draft through preview", async ({}, info) => {
    test.skip(info.project.name !== FULL, "The campaign workflow runs once");
    expect((await pub.goto("/bootcamp"))?.status()).toBe(404);
    expect((await pub.goto("/bootcamp/en"))?.status()).toBe(404);
    await admin.goto("/admin/bootcamp");
    await expect(admin.getByTestId("bc-admin-status")).toContainText("Hidden");
    await admin.goto("/admin/preview?path=/bootcamp");
    await expect(admin).toHaveURL(/\/bootcamp$/);
    await expect(admin.getByTestId("bc-offer")).toBeVisible();
    await admin.waitForLoadState("networkidle");
    // A staff preview is never counted as a visit.
    expect(await sql(`SELECT COUNT(*) AS n FROM campaign_events`)).toEqual([{ n: 0 }]);
  });

  test("one click sets up the bootcamp course: seven modules, Module 0 free, not on the courses page", async ({}, info) => {
    test.skip(info.project.name !== FULL, "The campaign workflow runs once");
    await admin.goto("/admin/bootcamp/modules");
    await admin.getByRole("button", { name: "Set up the bootcamp course" }).click();
    await toast(admin, /Bootcamp course set up with 7 modules/);
    const [c] = await sql(`SELECT id, status, listed FROM courses WHERE slug = 'data-analytics-bootcamp'`);
    expect(c).toMatchObject({ status: "published", listed: 0 });
    courseId = String(c.id);
    const mods = await sql(`SELECT status, json_extract(content, '$.campaign.free') AS free FROM course_modules WHERE course_id = ${q(courseId)} ORDER BY position`);
    expect(mods).toHaveLength(7);
    expect(mods.map((m) => m.free)).toEqual([1, 0, 0, 0, 0, 0, 0]);
    await expect(admin.getByText("On /bootcamp as Module 0")).toBeVisible();
    await shot(admin, info, "bc-02-modules");
    // The site's courses page stays a B2B page.
    await pub.goto("/courses");
    await expect(pub.locator("body")).not.toContainText("Data Analytics Bootcamp");
  });

  test("prices, discount, places and texts are edited in both languages and published", async ({}, info) => {
    test.skip(info.project.name !== FULL, "The campaign workflow runs once");
    // A discount higher than the price is refused, in words.
    await admin.goto("/admin/bootcamp/offer");
    await admin.fill("#price-regularPrice", "350");
    await admin.fill("#early-price", "400");
    await admin.getByRole("button", { name: "Publish", exact: true }).click();
    await expect(admin.getByText("lower than the regular price", { exact: false }).first()).toBeVisible();
    await admin.fill("#early-price", "250");
    await admin.fill("#early-seats", "12");
    await admin.getByLabel("Show how many early places are left").check();
    await admin.getByRole("button", { name: "Publish", exact: true }).click();
    await toast(admin, /Published/);
    await shot(admin, info, "bc-03-offer");

    await admin.goto("/admin/bootcamp/content/bootcampHero");
    await admin.fill("#hero-kicker-en", `Start 2027 with data ${tag}`);
    await admin.fill("#hero-kicker-az", `2027-ni data ilə başla ${tag}`);
    await admin.getByRole("button", { name: "Publish", exact: true }).click();
    await toast(admin, /Published/);

    // Long dashes are refused here too.
    await admin.fill("#hero-kicker-en", `Start 2027 — ${tag}`);
    await admin.getByRole("button", { name: "Publish", exact: true }).click();
    await expect(admin.getByRole("alert").filter({ hasText: "long dash" }).first()).toBeVisible();
  });

  test("going live shows the published changes to visitors in both languages", async ({}, info) => {
    test.skip(info.project.name !== FULL, "The campaign workflow runs once");
    await admin.goto("/admin/bootcamp");
    await confirmAction(admin, "Go live", "Go live");
    await toast(admin, "The campaign is live: anyone can open /bootcamp.");
    await expect(admin.getByTestId("bc-admin-status")).toContainText("Live");

    expect((await pub.goto("/bootcamp"))?.status()).toBe(200);
    await expect(pub.getByText(`2027-ni data ilə başla ${tag}`).first()).toBeVisible();
    await expect(pub.getByTestId("bc-offer")).toContainText("250");
    await expect(pub.getByTestId("bc-offer")).toContainText("350");
    await expect(pub.getByTestId("bc-offer")).toContainText("12");
    await pub.goto("/bootcamp/en");
    await expect(pub.getByText(`Start 2027 with data ${tag}`).first()).toBeVisible();
    expect(await pub.evaluate(() => /[\u2013\u2014]/.test(document.body.innerText))).toBe(false);
    await shot(pub, info, "bc-04-public-live");
  });

  test("modules are added, hidden from the page and archived", async ({}, info) => {
    test.skip(info.project.name !== FULL, "The campaign workflow runs once");
    const title = `Dashboards for managers ${tag}`;
    const route = pub.locator("ol.bc-route > li");
    await admin.goto("/admin/bootcamp/modules");
    await admin.getByRole("button", { name: "Add module" }).first().click();
    const dialog = admin.locator("dialog[open]");
    await dialog.locator("#title-en").fill(title);
    // Both languages are needed for the bootcamp: nothing is added without the Azerbaijani title.
    await dialog.getByRole("button", { name: "Add module" }).click();
    await expect(dialog.getByText("Required.").first()).toBeVisible();
    expect(await sql(`SELECT COUNT(*) AS n FROM course_modules WHERE course_id = ${q(courseId)}`)).toEqual([{ n: 7 }]);
    await dialog.locator("#title-az").fill(`Rəhbərlər üçün dashboardlar ${tag}`);
    await dialog.getByRole("button", { name: "Add module" }).click();
    await toast(admin, /Module added/);
    await expect(admin.getByText("On /bootcamp as Module 7")).toBeVisible();
    await pub.goto("/bootcamp/en");
    await expect(route).toHaveCount(8);
    await expect(route.last()).toContainText(title);

    // Hide it from the page without touching the course.
    const section = admin.locator("section").filter({ has: admin.getByRole("heading", { name: title, exact: true }) }).last();
    await section.getByRole("button", { name: "Edit module" }).click();
    await admin.locator("dialog[open]").getByLabel("Show this module on the bootcamp page").uncheck();
    await admin.locator("dialog[open]").getByRole("button", { name: "Save module" }).click();
    await toast(admin, "Module saved.");
    await expect(section.getByText("Not on /bootcamp")).toBeVisible();
    await pub.goto("/bootcamp/en");
    await expect(route).toHaveCount(7);
    await expect(pub.locator("ol.bc-route")).not.toContainText(title);

    // Archive a real one: it leaves the page, and restoring brings it back.
    const [m6] = await sql(`SELECT json_extract(content, '$.title.en') AS t FROM course_modules WHERE course_id = ${q(courseId)} ORDER BY position LIMIT 1 OFFSET 6`);
    await admin.getByLabel(`Status of ${m6.t}`, { exact: true }).selectOption("archived");
    await toast(admin, /Module archived/);
    await pub.goto("/bootcamp/en");
    await expect(route).toHaveCount(6);
    await admin.getByLabel(`Status of ${m6.t}`, { exact: true }).selectOption("draft");
    await toast(admin, /Module unpublished/);
    await pub.goto("/bootcamp/en");
    await expect(route).toHaveCount(7);
    await expect(route.last()).toContainText(String(m6.t));
  });

  test("the instructor photo and real, approved testimonials are managed here", async ({}, info) => {
    test.skip(info.project.name !== FULL, "The campaign workflow runs once");
    await admin.goto("/admin/bootcamp/content/bootcampInstructor");
    await admin.getByRole("button", { name: "Choose image" }).first().click();
    const picker = admin.locator("dialog[open]");
    await picker.locator("input[type=file]").setInputFiles({ name: `alish-${tag}.png`, mimeType: "image/png", buffer: PNG });
    await expect(picker.getByText("Uploaded", { exact: true })).toBeVisible();
    await picker.getByRole("button", { name: `alish-${tag}.png`, exact: true }).click();
    await expect(admin.locator("dialog[open]")).toHaveCount(0);
    await admin.getByRole("button", { name: "Publish", exact: true }).click();
    await toast(admin, /Published/);

    await admin.goto("/admin/bootcamp/content/bootcampTestimonials");
    for (const [name, approved] of [
      [`Approved Student ${tag}`, true],
      [`Unapproved Student ${tag}`, false],
    ] as const) {
      await admin.getByRole("button", { name: "Add testimonial" }).click();
      const i = approved ? 0 : 1;
      await admin.locator(`#people-${i}-quote`).fill(`Synthetic test review by ${name}.`);
      await admin.locator(`#people-${i}-name`).fill(name);
      if (approved) await admin.getByLabel("The student agreed in writing to publish this").last().check();
    }
    await admin.getByRole("button", { name: "Publish", exact: true }).click();
    await toast(admin, /Published/);

    await pub.goto("/bootcamp/en");
    await expect(pub.getByTestId("bc-instructor-photo")).toBeVisible();
    await expect(pub.getByTestId("bc-testimonial")).toHaveCount(1);
    await expect(pub.getByTestId("bc-testimonial")).toContainText(`Approved Student ${tag}`);
    await expect(pub.locator("body")).not.toContainText(`Unapproved Student ${tag}`);
  });

  test("visits and clicks are counted anonymously, and an application lands apart from B2B enquiries", async ({}, info) => {
    test.skip(info.project.name !== FULL, "The campaign workflow runs once");
    applicant = `bootcamp-${tag}@example.test`;
    await pub.goto("/bootcamp/en?utm_source=e2e&utm_medium=test&utm_campaign=ny");
    await expect.poll(async () => (await sql(`SELECT COALESCE(SUM(count), 0) AS n FROM campaign_events WHERE event = 'view' AND source = 'e2e'`))[0].n).toBe(1);
    await pub.getByRole("button", { name: "Reserve my place" }).first().click();
    await expect.poll(async () => (await sql(`SELECT COALESCE(SUM(count), 0) AS n FROM campaign_events WHERE event = 'cta_click' AND source = 'e2e'`))[0].n).toBe(1);
    // Nothing that identifies the visitor is stored.
    const cols = (await sql(`SELECT name FROM pragma_table_info('campaign_events')`)).map((r) => r.name);
    expect(cols).not.toContain("ip");
    expect(cols).not.toContain("user_agent");

    const res = await pub.request.post("/api/bootcamp/apply", {
      data: { intent: "join", name: `Bootcamp Applicant ${tag}`, email: applicant, phone: "+994 50 000 00 00", locale: "en", attribution: { source: "e2e", medium: "test", campaign: "ny" } },
    });
    expect(res.status()).toBe(200);
    const [row] = await sql(`SELECT e.kind, a.course_id, json_extract(a.campaign, '$.intent') AS intent, json_extract(a.campaign, '$.price') AS price FROM enquiries e JOIN course_applications a ON a.enquiry_id = e.id WHERE e.email = ${q(applicant)}`);
    expect(row).toMatchObject({ kind: "application", course_id: courseId, intent: "join" });
    expect(String(row.price)).toContain("250");
    // Applying never gives access.
    expect(await sql(`SELECT id FROM users WHERE email = ${q(applicant)}`)).toEqual([]);

    await admin.goto("/admin/bootcamp/applications");
    await expect(admin.getByTestId("bc-admin-applications")).toContainText(`Bootcamp Applicant ${tag}`);
    await expect(admin.getByTestId("bc-admin-applications")).toContainText("e2e / test / ny");
    await shot(admin, info, "bc-05-applications");
    await admin.goto("/admin/enquiries");
    await expect(admin.locator("main")).not.toContainText(`Bootcamp Applicant ${tag}`);
    await admin.goto("/admin/applications?stage=all");
    await expect(admin.locator("main")).not.toContainText(`Bootcamp Applicant ${tag}`);

    const views = Number((await sql(`SELECT SUM(count) AS n FROM campaign_events WHERE event = 'view'`))[0].n);
    expect(views).toBeGreaterThan(1);
    await admin.goto("/admin/bootcamp/analytics?range=7");
    const tile = (label: string) => admin.locator(`[data-metric="${label}"] p`).nth(1);
    await expect(tile("Visits")).toHaveText(String(views));
    await expect(tile("Join and free-module buttons")).toHaveText("1");
    await expect(tile("Applications received")).toHaveText("1");
    await expect(admin.getByTestId("bc-analytics-sources")).toContainText("e2e / test / ny");
    await shot(admin, info, "bc-06-analytics");
  });

  test("converting the application with a payment gives full access, and the places left go down", async ({}, info) => {
    test.skip(info.project.name !== FULL, "The campaign workflow runs once");
    const [app] = await sql(`SELECT id FROM enquiries WHERE email = ${q(applicant)}`);
    await admin.goto(`/admin/applications/${app.id}`);
    await expect(admin.getByText("Join the whole bootcamp").first()).toBeVisible();
    await expect(admin.locator("#convert-course")).toHaveValue(courseId);
    await admin.getByLabel("Record the payment").check();
    await expect(admin.locator("input[name=amount]")).toHaveValue("250");
    const before = (await mails()).length;
    await admin.getByRole("button", { name: "Create student and enroll" }).click();
    await toast(admin, "Enrolled and invitation sent.");
    await linkFor(applicant, "learn", before);
    const [e] = await sql(`SELECT e.full_access, e.payment_status, e.status FROM enrollments e JOIN users u ON u.id = e.user_id WHERE u.email = ${q(applicant)} AND e.course_id = ${q(courseId)}`);
    expect(e).toMatchObject({ full_access: 1, payment_status: "paid", status: "active" });
    expect(await sql(`SELECT p.amount_minor, p.currency, p.status FROM payments p JOIN users u ON u.id = p.user_id WHERE u.email = ${q(applicant)}`)).toEqual([{ amount_minor: 25000, currency: "AZN", status: "received" }]);

    await pub.goto("/bootcamp/en");
    await expect(pub.getByTestId("bc-offer")).toContainText("11");
  });

  test("a paying student is enrolled by hand in chosen modules, which does not take a bootcamp place", async ({}, info) => {
    test.skip(info.project.name !== FULL, "The campaign workflow runs once");
    const email = `modules-${tag}@example.test`;
    await admin.goto("/admin/bootcamp/students");
    await admin.fill("#enrol-name", `Module Buyer ${tag}`);
    await admin.fill("#enrol-email", email);
    await admin.getByRole("radio", { name: /Chosen modules/ }).check();
    const mods = await sql(`SELECT id, json_extract(content, '$.title.en') AS t FROM course_modules WHERE course_id = ${q(courseId)} AND status <> 'archived' ORDER BY position LIMIT 2 OFFSET 1`);
    for (const m of mods) await admin.getByRole("checkbox", { name: new RegExp(`^${esc(String(m.t))}`) }).check();
    await admin.fill("input[name=amount]", "60");
    await admin.getByLabel("Email a sign-in invitation").uncheck();
    await admin.getByRole("button", { name: "Enrol the student" }).click();
    await expect(admin.getByText("Enrolled.", { exact: true })).toBeVisible();
    const [e] = await sql(`SELECT e.id, e.full_access, e.payment_status FROM enrollments e JOIN users u ON u.id = e.user_id WHERE u.email = ${q(email)}`);
    expect(e).toMatchObject({ full_access: 0, payment_status: "paid" });
    expect((await sql(`SELECT module_id FROM enrollment_modules WHERE enrollment_id = ${q(String(e.id))} ORDER BY module_id`)).map((r) => r.module_id).sort()).toEqual(mods.map((m) => m.id).sort());
    await admin.goto("/admin/bootcamp/students");
    await expect(admin.getByTestId("bc-admin-students")).toContainText(`Module Buyer ${tag}`);
    await shot(admin, info, "bc-07-students");
    // Still 11 of 12 early places left.
    await pub.goto("/bootcamp/en");
    await expect(pub.getByTestId("bc-offer")).toContainText("11");
  });

  test("closing registration and hiding the page are one click each", async ({}, info) => {
    test.skip(info.project.name !== FULL, "The campaign workflow runs once");
    await admin.goto("/admin/bootcamp");
    await confirmAction(admin, "Close registration", "Close registration");
    await toast(admin, /Registration is closed/);
    expect((await pub.goto("/bootcamp/en"))?.status()).toBe(200);
    await expect(pub.getByTestId("bc-offer")).not.toContainText("250");
    const res = await pub.request.post("/api/bootcamp/apply", { data: { intent: "join", name: `Late ${tag}`, email: `late-${tag}@example.test`, locale: "en" } });
    expect(res.status()).toBe(410);

    await admin.goto("/admin/bootcamp");
    await confirmAction(admin, "Hide the page", "Hide it");
    await toast(admin, /The campaign is hidden/);
    expect((await pub.goto("/bootcamp"))?.status()).toBe(404);
    // Hidden again: visits are not counted.
    const views = (await sql(`SELECT COALESCE(SUM(count), 0) AS n FROM campaign_events WHERE event = 'view'`))[0].n;
    await admin.goto("/admin/preview?path=/bootcamp/en");
    await expect(admin.getByTestId("bc-offer")).toBeVisible();
    await admin.waitForLoadState("networkidle");
    expect((await sql(`SELECT COALESCE(SUM(count), 0) AS n FROM campaign_events WHERE event = 'view'`))[0].n).toBe(views);
  });
});
