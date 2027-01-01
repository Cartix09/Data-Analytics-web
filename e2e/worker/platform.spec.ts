import { test, expect, request as pwRequest, type BrowserContext, type Page } from "@playwright/test";
import { adminSignIn, confirmAction, linkFor, mails, mp4, newContext, PDF, PNG, q, shot, sql, studentSignIn, toast, trackToasts } from "./support";

/**
 * The platform end to end, per device project, with synthetic data only:
 * owner sign-in, course building with uploads, publishing, a student with
 * three of five modules, protected media, progress, revocation, sessions,
 * enquiries and EN/AZ editing. Numbers refer to the scenarios in the brief.
 */

const OWNER = "owner@example.test";

test.describe.serial("ANLYTICS platform", () => {
  // WebKit's iPhone and iPad emulation runs several times slower (the upload test nears 2 minutes there).
  test.slow(({ browserName, isMobile }) => browserName === "webkit" && isMobile, "WebKit mobile emulation is slow");
  let tag = "";
  let adminCtx: BrowserContext;
  let admin: Page;
  let studentCtx: BrowserContext;
  let student: Page;
  let adminLink = "";
  let courseId = "";
  let courseSlug = "";
  let courseTitle = "";
  let modules: { id: string; slug: string; title: string }[] = [];
  const lessons: { id: string; slug: string; title: string }[] = [];
  let studentEmail = "";
  let studentId = "";
  let inviteLink = "";
  let resourceId = "";
  const secret = () => `LOCKEDCONTENT${tag.toUpperCase()}`;
  const moduleTitle = (i: number) => `Module ${i} ${tag}`;

  test.beforeAll(async ({ browser }, info) => {
    tag = info.project.name.replace(/[^a-z0-9]/g, "").slice(0, 16);
    // Each device project starts with fresh rate-limit windows (test setup only).
    await sql("DELETE FROM rate_limits");
    adminCtx = await newContext(browser, info);
    admin = await adminCtx.newPage();
    await trackToasts(admin);
    // Accept "leave with unsaved changes?" and other confirmations.
    admin.on("dialog", (d) => d.accept());
    studentCtx = await newContext(browser, info);
    student = await studentCtx.newPage();
  });

  test.afterAll(async () => {
    await adminCtx?.close();
    await studentCtx?.close();
  });

  test("1. the owner signs in with an emailed one-time link", async ({}, info) => {
    adminLink = await adminSignIn(admin, OWNER);
    await expect(admin.getByRole("heading", { level: 1 })).toContainText("Hello");
    await shot(admin, info, "01-admin-overview");
  });

  test("2. invalid sign-in attempts are refused without revealing who has an account", async ({ browser }, info) => {
    const ctx = await browser.newContext({ ...info.project.use, extraHTTPHeaders: { "cf-connecting-ip": `198.51.100.${10 + info.project.name.length}` } });
    const page = await ctx.newPage();
    await page.goto("/admin/verify?token=forged-token-value");
    await expect(page).toHaveURL(/\/admin\/login\?error=invalid/);
    await expect(page.getByText("That sign-in link is not valid.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Continue to the admin panel" })).toHaveCount(0);

    // An unknown address gets the same answer as a real one, and no email.
    const unknown = `nobody-${tag}@example.test`;
    const before = (await mails()).length;
    for (let i = 1; i <= 6; i++) {
      await page.goto("/admin/login");
      await page.fill("#admin-email", unknown);
      await page.getByRole("button", { name: "Email me a sign-in link" }).click();
      if (i <= 5) await expect(page.getByText("Check your inbox.")).toBeVisible();
      else await expect(page.getByText("Too many attempts. Wait a few minutes and try again.")).toBeVisible();
    }
    await page.waitForTimeout(500);
    expect((await mails()).slice(before).filter((m) => JSON.stringify(m.to).includes(unknown))).toHaveLength(0);
    // Rate-limit counters are stored under keyed hashes: no address or IP in the table.
    const keys = (await sql("SELECT key FROM rate_limits")).map((r) => String(r.key)).join(" ");
    expect(keys).not.toContain("@");
    expect(keys).not.toMatch(/198\.51\.100|203\.0\.113/);
    await ctx.close();
  });

  test("4. a course is created as a draft and edited in both languages", async ({}, info) => {
    courseTitle = `E2E Analytics Course ${tag}`;
    await admin.goto("/admin/courses");
    await admin.fill("#title_en", courseTitle);
    await admin.getByRole("button", { name: "Create draft" }).click();
    // The flash parameter is removed from the address once its toast shows.
    await admin.waitForURL(/\/admin\/courses\/[0-9a-f-]{36}/);
    courseId = new URL(admin.url()).pathname.split("/").pop()!;
    await admin.fill("#content-title-az", `E2E Analitika Kursu ${tag}`);
    await admin.fill("#content-outcome-en", "A synthetic course created by the automated tests.");
    await admin.fill("#content-outcome-az", "Avtomatik testlərin yaratdığı sınaq kursu.");
    await admin.getByRole("button", { name: "Save course" }).click();
    await toast(admin, "Saved.");
    courseSlug = await admin.inputValue("#settings-slug");
    expect(courseSlug).toMatch(/^e2e-analytics-course-/);
    await shot(admin, info, "04-course-editor");
  });

  test("5. five modules are added and published", async ({}, info) => {
    await admin.goto(`/admin/courses/${courseId}?tab=curriculum`);
    for (let i = 1; i <= 5; i++) {
      await admin.getByRole("button", { name: "Add module" }).first().click();
      const dialog = admin.locator("dialog[open]");
      await dialog.locator("#title-en").fill(moduleTitle(i));
      await dialog.locator("#summary-en").fill(`Summary of module ${i}.`);
      await dialog.getByRole("button", { name: "Add module" }).click();
      await toast(admin, "Module added");
      await expect(admin.getByRole("heading", { name: moduleTitle(i) })).toBeVisible();
    }
    for (let i = 1; i <= 5; i++) {
      await admin.getByLabel(`Status of ${moduleTitle(i)}`).selectOption("published");
      await toast(admin, "Module published");
    }
    const rows = await sql(`SELECT id, slug, status, json_extract(content, '$.title.en') AS title FROM course_modules WHERE course_id = ${q(courseId)} ORDER BY position`);
    expect(rows.map((r) => r.status)).toEqual(["published", "published", "published", "published", "published"]);
    modules = rows.map((r) => ({ id: String(r.id), slug: String(r.slug), title: String(r.title) }));
    await shot(admin, info, "05-curriculum");
  });

  async function addLesson(moduleIndex: number, title: string, type: "video" | "text" | "download" | "external") {
    await admin.goto(`/admin/courses/${courseId}?tab=curriculum`);
    const section = admin.locator("section").filter({ has: admin.getByRole("heading", { name: moduleTitle(moduleIndex), exact: true }) }).last();
    await section.getByRole("button", { name: "Add lesson" }).click();
    await section.locator("input[name=title]").fill(title);
    await section.locator("select[name=type]").selectOption(type);
    await section.getByRole("button", { name: "Add and edit" }).click();
    await admin.waitForURL(/\/lessons\/[^/]+$/);
  }

  async function writeAndPublish(body: string) {
    await admin.fill("#body-en", body);
    await admin.getByRole("button", { name: "Save lesson" }).click();
    await toast(admin, "Lesson saved.");
    await admin.getByRole("button", { name: "Publish lesson" }).click();
    await toast(admin, "Lesson published.");
  }

  test("6 and 7. lessons of every type, with video and file uploads", async ({}, info) => {
    // Module 1: an uploaded video. Larger on desktop Chromium to exercise multipart (two 10 MiB parts).
    await addLesson(1, `Lesson 1 video ${tag}`, "video");
    // The Video panel opens on Google Drive (the recommended source); choose the private upload.
    await admin.getByRole("radio", { name: /Private upload/ }).check();
    const videoInput = admin.locator('input[type=file][accept=".mp4,.m4v,.mov,.webm"]');
    await videoInput.setInputFiles({ name: `intro-${tag}.mp4`, mimeType: "video/mp4", buffer: mp4(info.project.name === "chromium-desktop" ? 12 * 1024 * 1024 : 256 * 1024) });
    await toast(admin, "Video attached.");
    await admin.fill("#summary-en", "Watch the introduction.");
    await admin.getByRole("button", { name: "Save lesson" }).click();
    await toast(admin, "Lesson saved.");
    await admin.getByRole("button", { name: "Publish lesson" }).click();
    await toast(admin, "Lesson published.");
    await shot(admin, info, "06-lesson-video");

    // Module 2: written lesson.
    await addLesson(2, `Lesson 2 reading ${tag}`, "text");
    await writeAndPublish("## Reading\nThis is a **synthetic** written lesson.\n\n- First point\n- Second point");

    // Module 3: download lesson with a PDF.
    await addLesson(3, `Lesson 3 workbook ${tag}`, "download");
    const materials = admin.locator("section").filter({ has: admin.getByRole("heading", { name: "Materials", exact: true }) }).last();
    await materials.locator("input[type=file]").setInputFiles({ name: `workbook-${tag}.pdf`, mimeType: "application/pdf", buffer: PDF });
    await toast(admin, "File attached.");
    await admin.getByRole("button", { name: "Publish lesson" }).click();
    await toast(admin, "Lesson published.");

    // Module 4: written lesson with a marker that must never reach a student without access.
    await addLesson(4, `Lesson 4 advanced ${tag}`, "text");
    await writeAndPublish(`Advanced material. ${secret()}`);

    // Module 5: video lesson reusing the uploaded video from the library.
    await addLesson(5, `Lesson 5 video ${tag}`, "video");
    await admin.getByRole("radio", { name: /Private upload/ }).check();
    const option = admin.locator("#pick-video option", { hasText: `intro-${tag}.mp4` }).first();
    await admin.locator("#pick-video").selectOption((await option.getAttribute("value"))!);
    await toast(admin, "Video attached.");
    await admin.getByRole("button", { name: "Publish lesson" }).click();
    await toast(admin, "Lesson published.");

    for (const m of modules) {
      const r = await sql(`SELECT id, slug, status, json_extract(content, '$.title.en') AS title FROM lessons WHERE module_id = ${q(m.id)}`);
      expect(r).toHaveLength(1);
      expect(r[0].status).toBe("published");
      lessons.push({ id: String(r[0].id), slug: String(r[0].slug), title: String(r[0].title) });
    }
    const res = await sql(`SELECT r.id, m.size FROM lesson_resources r JOIN media m ON m.id = r.media_id WHERE r.lesson_id = ${q(lessons[2].id)}`);
    expect(res).toHaveLength(1);
    resourceId = String(res[0].id);
    const video = await sql(`SELECT m.size, m.bucket, m.status FROM lessons l JOIN media m ON m.id = l.video_media_id WHERE l.id = ${q(lessons[0].id)}`);
    expect(video[0]).toMatchObject({ bucket: "private", status: "ready" });
  });

  test("7. a website image is uploaded to the media library with a description", async ({}, info) => {
    await admin.goto("/admin/media");
    await admin.locator("input[type=file]").setInputFiles({ name: `e2e-${tag}.png`, mimeType: "image/png", buffer: PNG });
    const tile = admin.getByRole("link", { name: `e2e-${tag}.png, details` });
    await expect(tile).toBeVisible();
    await tile.click();
    await admin.fill("#alt_en", `Synthetic test image ${tag}`);
    await admin.getByRole("button", { name: "Save", exact: true }).click();
    await toast(admin, "Saved.");
    const [m] = await sql(`SELECT storage_key, alt_en FROM media WHERE filename = ${q(`e2e-${tag}.png`)}`);
    expect(m.alt_en).toBe(`Synthetic test image ${tag}`);
    const img = await admin.request.get(`/media/${m.storage_key}`);
    expect(img.status()).toBe(200);
    expect(img.headers()["content-type"]).toBe("image/png");
    await shot(admin, info, "07-media-library");
  });

  test("8 and 9. publishing the course updates the public website without a deploy", async ({ browser }, info) => {
    await admin.goto(`/admin/courses/${courseId}`);
    await confirmAction(admin, "Publish", "Publish");
    await toast(admin, "Published.");

    const pub = await newContext(browser, info);
    const page = await pub.newPage();
    await page.goto("/courses");
    await expect(page.getByText(courseTitle).first()).toBeVisible();
    const res = await page.goto(`/courses/${courseSlug}`);
    expect(res?.status()).toBe(200);
    await expect(page.getByText(moduleTitle(1)).first()).toBeVisible();
    await expect(page.locator("body")).not.toContainText(secret());

    // Website text: edit and publish the homepage headline.
    await admin.goto("/admin/website/home");
    await admin.fill("#h1-en", `Reliable reporting for growing teams ${tag}`);
    await admin.getByRole("button", { name: "Publish", exact: true }).click();
    await toast(admin, /Published/);
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(`Reliable reporting for growing teams ${tag}`);
    await shot(page, info, "09-public-home");
    await pub.close();
  });

  test("21. English and Azerbaijani are edited side by side and served by language", async ({ browser }, info) => {
    await admin.goto("/admin/website/home");
    await expect(admin.getByRole("tab", { name: "Side by side" })).toBeVisible();
    await admin.fill("#h1-az", `Böyüyən komandalar üçün etibarlı hesabatlar ${tag}`);
    await admin.getByRole("button", { name: "Publish", exact: true }).click();
    await toast(admin, /Published/);
    await shot(admin, info, "21-section-editor");

    const pub = await newContext(browser, info);
    await pub.addCookies([{ name: "anlytics_locale", value: "az", url: info.project.use.baseURL! }]);
    const page = await pub.newPage();
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(`Böyüyən komandalar üçün etibarlı hesabatlar ${tag}`);
    await page.goto("/courses");
    await expect(page.getByText(`E2E Analitika Kursu ${tag}`).first()).toBeVisible();
    await pub.close();

    // Long dashes are refused in public copy.
    await admin.fill("#h1-en", `Reliable reporting — ${tag}`);
    await admin.getByRole("button", { name: "Publish", exact: true }).click();
    await expect(admin.getByRole("alert").filter({ hasText: "long dash" }).first()).toBeVisible();
  });

  test("10. a student is created and invited", async ({}, info) => {
    studentEmail = `student-${tag}@example.test`;
    await admin.goto("/admin/students/new", { waitUntil: "domcontentloaded" });
    // Leaving the home editor with the refused edit asks first; accept.
    await admin.fill("#email", studentEmail);
    await admin.fill("#name", `Test Student ${tag}`);
    await admin.locator("#course_id").selectOption({ label: courseTitle });
    const before = (await mails()).length;
    await admin.getByRole("button", { name: "Add student" }).click();
    await admin.waitForURL(/\/admin\/students\/[0-9a-f-]{36}$/);
    studentId = new URL(admin.url()).pathname.split("/").pop()!;
    inviteLink = await linkFor(studentEmail, "learn", before);
    const [u] = await sql(`SELECT role, status FROM users WHERE id = ${q(studentId)}`);
    expect(u).toMatchObject({ role: "student", status: "invited" });
    await shot(admin, info, "10-student");
  });

  test("11. three of five modules are granted", async () => {
    for (let i = 1; i <= 3; i++) await admin.getByRole("checkbox", { name: new RegExp(moduleTitle(i)) }).check();
    await admin.getByRole("button", { name: "Save access" }).click();
    await toast(admin, "Access saved.");
    const grants = await sql(`SELECT COUNT(*) AS n FROM enrollment_modules g JOIN enrollments e ON e.id = g.enrollment_id WHERE e.user_id = ${q(studentId)}`);
    expect(grants[0].n).toBe(3);
  });

  test("12. the student signs in from the invitation and opens the granted modules", async ({}, info) => {
    await student.goto(inviteLink);
    await student.getByRole("button", { name: /Sign in to the portal/ }).click();
    await expect(student).toHaveURL(/\/learn$/);
    await expect(student.getByText(courseTitle).first()).toBeVisible();
    await expect(student.getByText("3 of 5 modules open").first()).toBeVisible();
    await shot(student, info, "12-portal-dashboard");
    await student.goto(`/learn/${courseSlug}/${modules[0].slug}/${lessons[0].slug}`);
    await expect(student.locator("video")).toHaveAttribute("src", new RegExp(`/api/learn/video/${lessons[0].id}`));
    await shot(student, info, "12-lesson-video");
  });

  test("23. a used sign-in link cannot be used again", async ({ browser }, info) => {
    const ctx = await newContext(browser, info);
    const page = await ctx.newPage();
    await page.goto(inviteLink);
    await expect(page).toHaveURL(/\/learn\?error=used/);
    await expect(page.getByRole("button", { name: /Sign in to the portal/ })).toHaveCount(0);
    await page.goto(adminLink);
    await expect(page).toHaveURL(/\/admin\/login\?error=used/);
    await expect(page.getByText("That sign-in link has already been used.")).toBeVisible();
    expect((await ctx.cookies()).filter((c) => c.name.includes("anl_session"))).toHaveLength(0);
    await ctx.close();
  });

  test("3. a student cannot open the admin panel or its APIs", async () => {
    await student.goto("/admin");
    await expect(student).toHaveURL(/\/admin\/login\?error=forbidden/);
    expect((await student.request.get("/api/admin/export")).status()).toBe(403);
    expect((await student.request.get("/api/admin/students/export")).status()).toBe(403);
    expect((await student.request.get(`/api/admin/students/${studentId}/export`)).status()).toBe(403);
    // A student address gets no admin link.
    const before = (await mails()).length;
    const page = await studentCtx.newPage();
    await page.goto("/admin/login");
    await page.fill("#admin-email", studentEmail);
    await page.getByRole("button", { name: "Email me a sign-in link" }).click();
    await expect(page.getByText("Check your inbox.")).toBeVisible();
    await page.waitForTimeout(400);
    expect((await mails()).slice(before).some((m) => /\/admin\/verify/.test(m.text))).toBe(false);
    await page.close();
  });

  test("13. modules without access stay locked and reveal no content", async ({}, info) => {
    await student.goto(`/learn/${courseSlug}`);
    await expect(student.getByText("Locked").first()).toBeVisible();
    // An old module link opens the course page at that module.
    await student.goto(`/learn/${courseSlug}/${modules[3].slug}`);
    await expect(student).toHaveURL(new RegExp(`/learn/${courseSlug}#module-${modules[3].slug}$`));
    await expect(student.getByText("Not included in your enrollment.").first()).toBeVisible();
    expect(await student.content()).not.toContain(secret());
    await shot(student, info, "13-locked-module");
  });

  test("14. direct links to locked lessons and media are refused", async () => {
    await student.goto(`/learn/${courseSlug}/${modules[3].slug}/${lessons[3].slug}`);
    await expect(student.getByText("This lesson is not in your enrollment.")).toBeVisible();
    await expect(student.locator("video")).toHaveCount(0);
    expect(await student.content()).not.toContain(secret());
    expect((await student.request.get(`/learn/${courseSlug}/${modules[3].slug}/no-such-lesson`)).status()).toBe(404);
    expect((await student.request.get(`/api/learn/video/${lessons[4].id}`)).status()).toBe(404);
    expect((await student.request.get(`/learn/${courseSlug}-missing`)).status()).toBe(404);
  });

  test("15. the private video streams in ranges and files download only with access", async () => {
    const r = await student.request.get(`/api/learn/video/${lessons[0].id}`, { headers: { Range: "bytes=0-15" } });
    expect(r.status()).toBe(206);
    expect(r.headers()["content-range"]).toMatch(/^bytes 0-15\/\d+$/);
    expect(r.headers()["cache-control"]).toContain("no-store");
    expect((await r.body()).length).toBe(16);

    const file = await student.request.get(`/api/learn/file/${resourceId}`);
    expect(file.status()).toBe(200);
    expect((await file.body()).subarray(0, 4).toString()).toBe("%PDF");
    expect(file.headers()["content-disposition"]).toContain("attachment");

    const anon = await pwRequest.newContext({ baseURL: process.env.E2E_BASE_URL });
    expect((await anon.get(`/api/learn/video/${lessons[0].id}`)).status()).toBe(404);
    expect((await anon.get(`/api/learn/file/${resourceId}`)).status()).toBe(404);
    const [v] = await sql(`SELECT m.storage_key FROM lessons l JOIN media m ON m.id = l.video_media_id WHERE l.id = ${q(lessons[0].id)}`);
    expect((await anon.get(`/media/${v.storage_key}`)).status()).toBe(404);
    await anon.dispose();
  });

  test("16. granting another module opens it immediately", async () => {
    await admin.goto(`/admin/students/${studentId}`);
    await admin.getByRole("checkbox", { name: new RegExp(moduleTitle(4)) }).check();
    await admin.getByRole("button", { name: "Save access" }).click();
    await toast(admin, "Access saved.");
    await student.goto(`/learn/${courseSlug}/${modules[3].slug}/${lessons[3].slug}`);
    await expect(student.getByText(secret())).toBeVisible();
    await student.goto("/learn");
    await expect(student.getByText("4 of 5 modules open").first()).toBeVisible();
  });

  test("18. progress is saved to the account and shows on another device", async ({ browser }, info) => {
    await student.goto(`/learn/${courseSlug}/${modules[1].slug}/${lessons[1].slug}`);
    await student.getByRole("button", { name: "Mark as complete" }).click();
    await expect(student.getByRole("button", { name: /Completed/ })).toBeVisible();
    const [p] = await sql(`SELECT completed_at FROM lesson_progress WHERE user_id = ${q(studentId)} AND lesson_id = ${q(lessons[1].id)}`);
    expect(p.completed_at).toBeTruthy();

    const other = await newContext(browser, info);
    const page = await other.newPage();
    await studentSignIn(page, studentEmail);
    await page.goto(`/learn/${courseSlug}/${modules[1].slug}/${lessons[1].slug}`);
    await expect(page.getByRole("button", { name: /Completed/ })).toBeVisible();
    await shot(page, info, "18-progress-second-device");
    await other.close();
  });

  test("17. revoking access closes the course at once", async () => {
    await admin.goto(`/admin/students/${studentId}`);
    await confirmAction(admin, "Revoke access", "Revoke access");
    await toast(admin, "Access revoked.");
    const res = await student.goto(`/learn/${courseSlug}`);
    expect(res?.status()).toBe(404);
    expect((await student.request.get(`/api/learn/video/${lessons[0].id}`)).status()).toBe(404);
    expect((await student.request.get(`/api/learn/file/${resourceId}`)).status()).toBe(404);
    const [e] = await sql(`SELECT status FROM enrollments WHERE user_id = ${q(studentId)}`);
    expect(e.status).toBe("revoked");
  });

  test("22. expired and idle sessions are refused", async ({ browser }, info) => {
    await sql(`UPDATE sessions SET expires_at = 1 WHERE user_id = ${q(studentId)}`);
    await student.goto("/learn");
    await expect(student.locator("#learn-email")).toBeVisible();

    // Idle: a session unused for longer than the idle limit (14 days for students).
    const ctx = await newContext(browser, info);
    const page = await ctx.newPage();
    await studentSignIn(page, studentEmail);
    await sql(`UPDATE sessions SET last_seen_at = ${Date.now() - 15 * 86_400_000} WHERE user_id = ${q(studentId)} AND revoked_at IS NULL AND expires_at > 1`);
    await page.goto("/learn");
    await expect(page.locator("#learn-email")).toBeVisible();
    await ctx.close();
  });

  test("19. an enquiry is stored before success, and a retry creates no duplicate", async ({ browser }, info) => {
    const pub = await newContext(browser, info);
    const page = await pub.newPage();
    const name = `Enquirer ${tag}`;
    const email = `enquirer-${tag}@example.test`;
    await page.goto("/contact?intent=other");
    await page.fill("#contact-name", name);
    await page.fill("#contact-email", email);
    await page.fill("#contact-message", "We would like to discuss a reporting project. Synthetic test.");
    const response = page.waitForResponse((r) => r.url().endsWith("/api/contact") && r.request().method() === "POST");
    await page.locator("form", { has: page.locator("#contact-name") }).locator("button[type=submit]").click();
    const r = await response;
    expect(r.status()).toBe(200);
    const { ref } = await r.json();
    const rows = await sql(`SELECT id, status, submission_key FROM enquiries WHERE email = ${q(email)}`);
    expect(rows).toHaveLength(1);
    expect(rows[0].status).toBe("new");

    // The same submission sent again (a network retry) returns the same reference.
    const body = { intent: "other", name, email, message: "Retry of the same submission. Synthetic.", locale: "en", page: "/contact", submissionId: String(rows[0].submission_key).split(":").pop() };
    const again = await page.request.post("/api/contact", { data: body });
    expect((await again.json()).ref).toBe(ref);
    expect(await sql(`SELECT id FROM enquiries WHERE email = ${q(email)}`)).toHaveLength(1);

    // The team notification went out once.
    await expect.poll(async () => (await mails()).filter((m) => JSON.stringify(m.to).includes("team@example.test") && m.subject.includes(name)).length).toBe(1);
    await expect.poll(async () => (await sql(`SELECT notify_status FROM enquiries WHERE email = ${q(email)}`))[0].notify_status).toBe("sent");
    await shot(page, info, "19-enquiry-sent");
    await pub.close();
  });

  test("20. the team works the enquiry and exports it", async ({}, info) => {
    const name = `Enquirer ${tag}`;
    await admin.goto("/admin/enquiries");
    await admin.getByRole("link", { name }).click();
    await admin.waitForURL(/\/admin\/enquiries\/[^/]+$/);
    await admin.getByLabel("Status").selectOption("contacted");
    await toast(admin, "Marked as Contacted.");
    await admin.fill("#note", "Called and agreed a follow-up. Synthetic note.");
    await admin.getByRole("button", { name: "Add note" }).click();
    await toast(admin, "Note added.");
    await expect(admin.getByText("Status changed from New to Contacted")).toBeVisible();
    await shot(admin, info, "20-enquiry-detail");
    const csv = await admin.request.get("/api/admin/enquiries/export?status=all");
    expect(csv.status()).toBe(200);
    expect(csv.headers()["content-type"]).toContain("text/csv");
    const text = await csv.text();
    expect(text).toContain(name);
    expect(text).toContain("Contacted");
  });

  test("the admin areas render for the owner without errors", async ({}, info) => {
    const errors: string[] = [];
    admin.on("pageerror", (e) => errors.push(e.message));
    for (const path of ["/admin", "/admin/website", "/admin/translations", "/admin/media?tab=course", "/admin/enquiries", "/admin/applications", "/admin/drive", "/admin/courses", "/admin/students", "/admin/access", "/admin/payments", "/admin/team", "/admin/activity", "/admin/settings", `/admin/search?q=${tag}`]) {
      const res = await admin.goto(path);
      expect(res?.status(), path).toBe(200);
      expect(res?.headers()["cache-control"], path).toContain("no-store");
    }
    await shot(admin, info, "admin-settings");
    expect(errors).toEqual([]);
  });
});
