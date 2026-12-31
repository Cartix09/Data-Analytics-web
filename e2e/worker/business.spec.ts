import { test, expect, request as pwRequest, type BrowserContext, type Page } from "@playwright/test";
import { adminSignIn, confirmAction, linkFor, mails, newContext, q, shot, sql, toast, trackToasts } from "./support";

/**
 * Client feedback features end to end, per device project, with synthetic
 * data only: WhatsApp contact, the booking fallback, course applications
 * and their conversion into students, Google Drive lessons and the sharing
 * of Drive videos (manual, then through a local stand-in for the Drive API).
 *
 * Nothing reaches Google: Drive and YouTube requests from the browser are
 * answered locally, and the server talks to e2e/mock-services.mjs. These
 * tests show the website's side of the integration only; they do not prove
 * that a real Google account accepts it.
 */

const OWNER = "owner@example.test";
const MOCK = process.env.E2E_MAIL_URL ?? "http://127.0.0.1:4010";
const WA = "https://wa.me/48502909557";
const MSG = {
  general: "Hello Alish, I have a question about ANLYTICS.",
  consulting: "Hello Alish, I would like to discuss an analytics consulting project for our company.",
  training: "Hello Alish, I would like to discuss corporate training in data analytics for our team.",
  course: (c: string) => `Hello Alish, I am interested in the ${c} course and would like to learn more about the programme.`,
  courseAz: (c: string) => `Salam, Alish. ${c} kursu ilə maraqlanıram və proqram haqqında daha ətraflı məlumat almaq istərdim.`,
  trainingAz: "Salam, Alish. Komandamız üçün data analitikası üzrə korporativ təlimi müzakirə etmək istərdim.",
  portal: (c: string) => `Hello Alish, I am a student on the ${c} course and have a question.`,
};
const PUBLIC_PAGES = ["/", "/courses", "/consulting", "/corporate-training", "/contact", "/about", "/learn"];
const VIDEO_HOSTS = /(^|\.)(drive\.google\.com|docs\.google\.com|youtube\.com|youtube-nocookie\.com|googlevideo\.com|ytimg\.com)$/;

/** Every WhatsApp link on the page, as { number, text }. */
async function waLinks(page: Page) {
  const hrefs = await page.locator('a[href^="https://wa.me/"]').evaluateAll((els) => els.map((e) => e.getAttribute("href") ?? ""));
  return hrefs.map((h) => {
    const u = new URL(h);
    return { number: u.pathname.slice(1), text: u.searchParams.get("text") ?? "", href: h };
  });
}

/** Answers Drive and YouTube locally, so a test never sends a request to Google. */
async function stubVideoHosts(ctx: BrowserContext) {
  await ctx.route(/https:\/\/([a-z0-9-]+\.)*(google\.com|youtube\.com|youtube-nocookie\.com|googlevideo\.com|ytimg\.com|gstatic\.com|googleapis\.com)\//, (r) =>
    r.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><title>stub</title><p>Local stand-in for the video provider.</p>" })
  );
}

const google = async () => (await (await fetch(`${MOCK}/__google`)).json()) as { calls: { method: string; fileId: string; email: string | null; query: string }[] };

test.describe.serial("ANLYTICS client feedback features", () => {
  // Each test walks a whole workflow across three browser windows; desktop WebKit needs well over the default 2 minutes.
  test.describe.configure({ timeout: 360_000 });
  // WebKit's iPhone and iPad emulation runs several times slower again (tests pass, near the limit).
  test.slow(({ browserName, isMobile }) => browserName === "webkit" && isMobile, "WebKit mobile emulation is slow");
  let tag = "";
  let adminCtx: BrowserContext;
  let admin: Page;
  let pubCtx: BrowserContext;
  let pub: Page;
  let studentCtx: BrowserContext;
  let student: Page;
  let courseId = "";
  let courseSlug = "";
  let courseTitle = "";
  let courseTitleAz = "";
  let modules: { id: string; slug: string; title: string }[] = [];
  const lessons: { id: string; slug: string }[] = [];
  let applicant = "";
  let personal = "";
  let second = "";
  let studentId = "";
  let secondId = "";
  let inviteLink = "";
  let fileA = "";
  let fileB = "";
  const moduleTitle = (i: number) => `Drive module ${i} ${tag}`;

  test.beforeAll(async ({ browser }, info) => {
    tag = info.project.name.replace(/[^a-z0-9]/g, "").slice(0, 16);
    // Synthetic Drive file ids. The stand-in answers 404 for NOTPICKED ids, like a file the website was never given.
    fileA = `NOTPICKED${tag}`.padEnd(33, "x");
    fileB = `DRIVEFILE${tag}`.padEnd(33, "y");
    applicant = `applicant-${tag}@example.test`;
    personal = `personal-${tag}@example.test`;
    second = `second-${tag}@example.test`;
    await sql("DELETE FROM rate_limits");
    adminCtx = await newContext(browser, info);
    admin = await adminCtx.newPage();
    await trackToasts(admin);
    admin.on("dialog", (d) => d.accept());
    pubCtx = await newContext(browser, info);
    pub = await pubCtx.newPage();
    studentCtx = await newContext(browser, info);
    student = await studentCtx.newPage();
    for (const c of [adminCtx, pubCtx, studentCtx]) await stubVideoHosts(c);
  });

  test.afterAll(async () => {
    await adminCtx?.close();
    await pubCtx?.close();
    await studentCtx?.close();
  });

  async function addLesson(moduleIndex: number, title: string) {
    await admin.goto(`/admin/courses/${courseId}?tab=curriculum`);
    const section = admin.locator("section").filter({ has: admin.getByRole("heading", { name: moduleTitle(moduleIndex), exact: true }) }).last();
    await section.getByRole("button", { name: "Add lesson" }).click();
    await section.locator("input[name=title]").fill(title);
    await section.locator("select[name=type]").selectOption("video");
    await section.getByRole("button", { name: "Add and edit" }).click();
    await admin.waitForURL(/\/lessons\/[^/]+$/);
  }

  async function settings() {
    await admin.goto("/admin/website/settings");
    await expect(admin.locator("#whatsapp-number")).toBeVisible();
  }
  async function publishSettings() {
    await admin.getByRole("button", { name: "Publish", exact: true }).click();
    await toast(admin, /Published/);
  }

  test("the owner signs in", async () => {
    await adminSignIn(admin, OWNER);
  });

  test("a course taking applications, with Google Drive lessons checked in the editor", async ({}, info) => {
    courseTitle = `Drive Course ${tag}`;
    courseTitleAz = `Drive Kursu ${tag}`;
    await admin.goto("/admin/courses");
    await admin.fill("#title_en", courseTitle);
    await admin.getByRole("button", { name: "Create draft" }).click();
    await admin.waitForURL(/\/admin\/courses\/[0-9a-f-]{36}/);
    courseId = new URL(admin.url()).pathname.split("/").pop()!;
    await admin.fill("#content-title-az", courseTitleAz);
    await admin.fill("#content-outcome-en", "A synthetic course for the client feedback tests.");
    await admin.fill("#content-outcome-az", "Müştəri rəyi testləri üçün sınaq kursu.");
    await admin.getByRole("checkbox", { name: /Taking applications/ }).check();
    await admin.getByRole("button", { name: "Save course" }).click();
    await toast(admin, "Saved.");
    courseSlug = await admin.inputValue("#settings-slug");

    await admin.goto(`/admin/courses/${courseId}?tab=curriculum`);
    for (let i = 1; i <= 2; i++) {
      await admin.getByRole("button", { name: "Add module" }).first().click();
      const dialog = admin.locator("dialog[open]");
      await dialog.locator("#title-en").fill(moduleTitle(i));
      await dialog.getByRole("button", { name: "Add module" }).click();
      await toast(admin, "Module added");
      await admin.getByLabel(`Status of ${moduleTitle(i)}`).selectOption("published");
      await toast(admin, "Module published");
    }
    modules = (await sql(`SELECT id, slug, json_extract(content, '$.title.en') AS title FROM course_modules WHERE course_id = ${q(courseId)} ORDER BY position`)).map((r) => ({ id: String(r.id), slug: String(r.slug), title: String(r.title) }));
    expect(modules).toHaveLength(2);

    // Module 1: a Drive video. Wrong links are explained before anything is saved.
    await addLesson(1, `Drive lesson 1 ${tag}`);
    await expect(admin.getByRole("radio", { name: /Google Drive/ })).toBeChecked();
    const help = admin.locator("#drive-help");
    const save = admin.getByRole("button", { name: "Save video" });
    for (const [link, says] of [
      ["https://drive.google.com/drive/folders/1AbCdEfGhIjKlMnOpQrStUvWxYz0", "link to a folder"],
      ["https://docs.google.com/document/d/1AbCdEfGhIjKlMnOpQrStUvWxYz0123/edit", "Google Docs"],
      ["https://example.com/video.mp4", "not a Google Drive link"],
      ["https://drive.google.com/file/d/short/view", "looks incomplete"],
    ] as const) {
      await admin.fill("#drive-link", link);
      await expect(help).toContainText(says);
      await expect(save).toBeDisabled();
    }
    // Publishing without a video is refused.
    await admin.getByRole("button", { name: "Publish lesson" }).click();
    await toast(admin, "Choose the video in the Video panel");
    await admin.fill("#drive-link", `https://drive.google.com/file/d/${fileA}/view?usp=sharing`);
    await expect(help).toHaveText(`File id: ${fileA}`);
    await expect(admin.getByRole("link", { name: "Open in Drive" })).toHaveAttribute("href", `https://drive.google.com/file/d/${fileA}/view`);
    // The preview loads only on request (answered locally here).
    await expect(admin.locator("iframe")).toHaveCount(0);
    await admin.getByRole("button", { name: "Preview" }).click();
    await expect(admin.locator("iframe")).toHaveAttribute("src", `https://drive.google.com/file/d/${fileA}/preview`);
    await save.click();
    await toast(admin, "Video saved (Google Drive).");
    await admin.getByRole("button", { name: "Publish lesson" }).click();
    await toast(admin, "Lesson published.");
    await shot(admin, info, "b01-lesson-drive");

    // Module 2: YouTube is offered with a privacy warning; the lesson then uses a Drive file id pasted on its own.
    await addLesson(2, `Drive lesson 2 ${tag}`);
    await admin.getByRole("radio", { name: /YouTube/ }).check();
    await expect(admin.getByText("YouTube is not private.")).toBeVisible();
    await admin.fill("#yt-link", "https://www.youtube.com/playlist?list=PL0123456789abcdef");
    await expect(admin.getByRole("alert").filter({ hasText: /playlist/i })).toBeVisible();
    await admin.getByRole("radio", { name: /Google Drive/ }).check();
    await admin.fill("#drive-link", fileB);
    await save.click();
    await toast(admin, "Video saved (Google Drive).");
    await admin.getByRole("button", { name: "Publish lesson" }).click();
    await toast(admin, "Lesson published.");

    for (const m of modules) {
      const [l] = await sql(`SELECT id, slug, status, video_provider, video_ref FROM lessons WHERE module_id = ${q(m.id)}`);
      expect(l).toMatchObject({ status: "published", video_provider: "gdrive" });
      lessons.push({ id: String(l.id), slug: String(l.slug) });
    }
    expect((await sql(`SELECT video_ref FROM lessons WHERE id = ${q(lessons[0].id)}`))[0].video_ref).toBe(fileA);
    expect((await sql(`SELECT video_ref FROM lessons WHERE id = ${q(lessons[1].id)}`))[0].video_ref).toBe(fileB);

    await admin.goto(`/admin/courses/${courseId}`);
    await confirmAction(admin, "Publish", "Publish");
    await toast(admin, "Published.");
  });

  test("WhatsApp buttons carry the message for the page, in both languages", async ({}, info) => {
    await pub.goto(`/courses/${courseSlug}`);
    const hero = pub.getByRole("link", { name: "Ask about this course" }).first();
    await expect(hero).toHaveAttribute("target", "_blank");
    const heroHref = new URL((await hero.getAttribute("href"))!);
    expect(`${heroHref.origin}${heroHref.pathname}`).toBe(WA);
    expect(heroHref.searchParams.get("text")).toBe(MSG.course(courseTitle));
    // The footer link is the general one, on every page.
    expect((await waLinks(pub)).map((l) => l.text)).toContain(MSG.general);
    await expect(pub.getByRole("contentinfo").getByText("+48 502 909 557")).toBeVisible();
    await shot(pub, info, "b02-course-whatsapp");

    await pub.goto("/consulting");
    expect((await waLinks(pub)).map((l) => l.text)).toContain(MSG.consulting);
    await pub.goto("/corporate-training");
    expect((await waLinks(pub)).map((l) => l.text)).toContain(MSG.training);
    // A page only carries its own messages (not every course's).
    expect((await waLinks(pub)).every((l) => [MSG.training, MSG.general].includes(l.text))).toBe(true);
    await pub.goto("/contact");
    expect((await waLinks(pub)).length).toBeGreaterThan(0);

    const az = await newContext(pub.context().browser()!, info);
    await az.addCookies([{ name: "anlytics_locale", value: "az", url: info.project.use.baseURL! }]);
    const p = await az.newPage();
    await p.goto(`/courses/${courseSlug}`);
    expect((await waLinks(p)).map((l) => l.text)).toContain(MSG.courseAz(courseTitleAz));
    await p.goto("/corporate-training");
    expect((await waLinks(p)).map((l) => l.text)).toContain(MSG.trainingAz);
    await az.close();

    // Mobile menu.
    if (info.project.use.isMobile) {
      await pub.goto("/consulting");
      await pub.getByRole("button", { name: "Open menu" }).click();
      const link = pub.locator("#mobile-menu a[href^='https://wa.me/']");
      await expect(link).toBeVisible();
      await shot(pub, info, "b03-mobile-menu-whatsapp");
      await pub.keyboard.press("Escape");
    }
  });

  test("the floating WhatsApp button appears after scrolling and steps aside for forms and the footer", async ({}, info) => {
    await pub.goto("/consulting");
    const float = pub.locator("[data-wa-float]");
    await expect(float).toHaveAttribute("aria-hidden", "true");
    await pub.evaluate(() => window.scrollTo(0, Math.min(700, document.body.scrollHeight / 4)));
    await expect(float).not.toHaveAttribute("aria-hidden", "true");
    expect(new URL((await float.getAttribute("href"))!).searchParams.get("text")).toBe(MSG.consulting);
    await shot(pub, info, "b04-float");
    await pub.locator("main form").first().scrollIntoViewIfNeeded();
    await expect(float).toHaveAttribute("aria-hidden", "true");
    await pub.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(float).toHaveAttribute("aria-hidden", "true");
    // Never on the contact page or in the portal.
    for (const path of ["/contact", "/learn"]) {
      await pub.goto(path);
      await pub.evaluate(() => window.scrollTo(0, 800));
      await expect(pub.locator("[data-wa-float]")).toHaveCount(0);
    }
  });

  test("without a calendar link, booking buttons fall back to WhatsApp and the enquiry form", async () => {
    await pub.goto("/contact");
    await expect(pub.locator('a[href*="calendar.app.google"], a[href*="calendar.google.com"]')).toHaveCount(0);
    await expect(pub.getByRole("link", { name: "Speak to Alish" }).first()).toHaveAttribute("href", /^https:\/\/wa\.me\/48502909557\?text=/);
    await expect(pub.locator("main form").first()).toBeVisible();
    await pub.goto("/consulting");
    await expect(pub.locator('a[href*="calendar.app.google"]')).toHaveCount(0);
    await expect(pub.locator("main form").first()).toBeVisible();

    // Only a Google Calendar (or similar) booking page is accepted in the admin panel.
    await settings();
    await admin.fill("#bookingUrl", "https://example.com/book-a-call");
    await admin.getByRole("button", { name: "Publish", exact: true }).click();
    await expect(admin.getByRole("alert").filter({ hasText: "Use the booking page link from Google Calendar" }).first()).toBeVisible();
    await admin.fill("#bookingUrl", "");
  });

  test("the WhatsApp number and switch are managed in the admin panel", async ({}, info) => {
    await settings();
    await admin.fill("#whatsapp-number", "12ab");
    await admin.getByRole("button", { name: "Publish", exact: true }).click();
    await expect(admin.getByRole("alert").filter({ hasText: "international number" }).first()).toBeVisible();
    await admin.fill("#whatsapp-number", "+48 600 100 200");
    await publishSettings();
    await shot(admin, info, "b05-settings-whatsapp");
    await pub.goto("/consulting");
    expect(new Set((await waLinks(pub)).map((l) => l.number))).toEqual(new Set(["48600100200"]));

    await admin.fill("#whatsapp-number", "");
    await admin.getByRole("checkbox", { name: /Turn WhatsApp contact off/ }).check();
    await publishSettings();
    for (const path of ["/consulting", `/courses/${courseSlug}`, "/contact"]) {
      await pub.goto(path);
      expect(await waLinks(pub), path).toHaveLength(0);
    }

    await admin.getByRole("checkbox", { name: /Turn WhatsApp contact off/ }).uncheck();
    await publishSettings();
    await pub.goto("/consulting");
    expect(new Set((await waLinks(pub)).map((l) => l.number))).toEqual(new Set(["48502909557"]));
  });

  test("a course application is stored before success is shown", async ({}, info) => {
    await pub.goto(`/courses/${courseSlug}`);
    await expect(pub.locator("#app-course")).toHaveValue(courseSlug);
    await pub.getByRole("button", { name: "Submit application" }).click();
    await expect(pub.locator("#app-name")).toHaveAttribute("aria-invalid", "true");
    await pub.fill("#app-name", `Applicant ${tag}`);
    await pub.fill("#app-email", applicant);
    await pub.fill("#app-phone", "12");
    await pub.selectOption("#app-experience", "basic");
    await pub.selectOption("#app-format", "live");
    await pub.getByRole("button", { name: "Submit application" }).click();
    await expect(pub.locator("#app-phone")).toHaveAttribute("aria-invalid", "true");
    await pub.fill("#app-phone", "+48 600 000 001");
    await pub.fill("#app-message", "Synthetic application from the automated tests.");
    const before = (await mails()).length;
    await pub.getByRole("button", { name: "Submit application" }).click();
    await expect(pub.getByText("Application received.")).toBeVisible();
    await shot(pub, info, "b06-application-received");

    const rows = await sql(`SELECT e.ref, e.kind, e.status, a.stage, a.course_id, a.phone, a.experience, a.learning_format FROM enquiries e JOIN course_applications a ON a.enquiry_id = e.id WHERE e.email = ${q(applicant)}`);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ kind: "application", status: "new", stage: "new", course_id: courseId, phone: "+48 600 000 001", experience: "basic", learning_format: "live" });
    await expect.poll(async () => (await mails()).slice(before).some((m) => m.subject.includes(String(rows[0].ref)) && m.subject.includes("Course application"))).toBe(true);
  });

  test("a course that is not open yet takes waiting-list sign-ups, in Azerbaijani", async ({}, info) => {
    const az = await newContext(pub.context().browser()!, info);
    await az.addCookies([{ name: "anlytics_locale", value: "az", url: info.project.use.baseURL! }]);
    const p = await az.newPage();
    await p.goto("/contact?intent=apply&course=sql-for-analysts");
    await expect(p.locator("#contact-app-course")).toHaveValue("sql-for-analysts");
    await expect(p.getByText("Bu kursa qeydiyyat hələ açılmayıb.", { exact: false })).toBeVisible();
    await p.fill("#contact-app-name", `Gözləyən ${tag}`);
    await p.fill("#contact-app-email", `waitlist-${tag}@example.test`);
    await p.selectOption("#contact-app-experience", "new");
    await p.selectOption("#contact-app-format", "unsure");
    await p.getByRole("button", { name: "Gözləmə siyahısına yazılın" }).click();
    await expect(p.getByText("Gözləmə siyahısındasınız.")).toBeVisible();
    await shot(p, info, "b07-waitlist-az");
    await az.close();
    const [r] = await sql(`SELECT e.kind, e.locale, a.course_slug FROM enquiries e JOIN course_applications a ON a.enquiry_id = e.id WHERE e.email = ${q(`waitlist-${tag}@example.test`)}`);
    expect(r).toMatchObject({ kind: "waitlist", locale: "az", course_slug: "sql-for-analysts" });
  });

  test("applications have their own list, stages and export, apart from business enquiries", async ({}, info) => {
    await admin.goto(`/admin/applications?q=${encodeURIComponent(applicant)}`);
    await expect(admin.getByRole("link", { name: `Applicant ${tag}` })).toBeVisible();
    await admin.goto(`/admin/applications?course=${courseId}`);
    await expect(admin.getByRole("link", { name: `Applicant ${tag}` })).toBeVisible();
    await expect(admin.getByRole("link", { name: `Gözləyən ${tag}` })).toHaveCount(0);
    await admin.goto(`/admin/enquiries?q=${encodeURIComponent(applicant)}`);
    await expect(admin.getByRole("link", { name: `Applicant ${tag}` })).toHaveCount(0);

    await admin.goto(`/admin/applications?q=${encodeURIComponent(applicant)}`);
    await admin.getByRole("link", { name: `Applicant ${tag}` }).click();
    await admin.waitForURL(/\/admin\/applications\/[^/?]+$/);
    const stage = admin.getByRole("combobox", { name: "Stage" });
    await expect(stage.locator("option[value=enrolled]")).toBeDisabled();
    await stage.selectOption("contacted");
    await toast(admin, "Marked as Contacted.");
    const [r] = await sql(`SELECT e.status, a.stage FROM enquiries e JOIN course_applications a ON a.enquiry_id = e.id WHERE e.email = ${q(applicant)}`);
    expect(r).toMatchObject({ status: "contacted", stage: "contacted" });
    await shot(admin, info, "b08-application-detail");

    const csv = await admin.request.get(`/api/admin/applications/export?course=${courseId}`);
    expect(csv.status()).toBe(200);
    expect(csv.headers()["content-type"]).toContain("text/csv");
    const text = await csv.text();
    expect(text).toContain("WhatsApp or phone");
    expect(text).toContain(applicant);
    expect(text).toContain("Contacted");
    expect(text).not.toContain(`waitlist-${tag}@example.test`);
    const anon = await pwRequest.newContext({ baseURL: info.project.use.baseURL });
    const denied = await anon.get("/api/admin/applications/export", { maxRedirects: 0 });
    expect(denied.status()).not.toBe(200);
    expect(await denied.text()).not.toContain(applicant);
    await anon.dispose();
  });

  test("converting creates one student, and a second application adds access without duplicates", async ({}, info) => {
    const [app] = await sql(`SELECT id FROM enquiries WHERE email = ${q(applicant)}`);
    await admin.goto(`/admin/applications/${app.id}`);
    await expect(admin.locator("#convert-course")).toHaveValue(courseId);
    await admin.getByRole("checkbox", { name: new RegExp(moduleTitle(1)) }).check();
    const before = (await mails()).length;
    await admin.getByRole("button", { name: "Create student and enroll" }).click();
    await toast(admin, "Enrolled and invitation sent.");
    inviteLink = await linkFor(applicant, "learn", before);
    const [u] = await sql(`SELECT id, role, status FROM users WHERE email = ${q(applicant)}`);
    expect(u.role).toBe("student");
    studentId = String(u.id);
    const [a] = await sql(`SELECT a.stage, a.user_id, e.status FROM course_applications a JOIN enquiries e ON e.id = a.enquiry_id WHERE a.enquiry_id = ${q(String(app.id))}`);
    expect(a).toMatchObject({ stage: "enrolled", user_id: studentId, status: "closed" });
    // Manual sharing: a task to share the module 1 video with the sign-in email.
    expect(await sql(`SELECT state FROM drive_grants WHERE user_id = ${q(studentId)}`)).toEqual([{ state: "pending" }]);

    // The same person applies again; converting reuses the account and the enrollment.
    const res = await pub.request.post("/api/applications", { data: { courseSlug, name: `Applicant ${tag}`, email: applicant, experience: "regular", format: "recorded", message: "Second synthetic application.", locale: "en" } });
    expect(res.ok()).toBeTruthy();
    const { ref } = (await res.json()) as { ref: string };
    const [app2] = await sql(`SELECT id FROM enquiries WHERE ref = ${q(ref)}`);
    await admin.goto(`/admin/applications/${app2.id}`);
    await expect(admin.getByText("It will be reused, not duplicated.", { exact: false })).toBeVisible();
    await admin.getByRole("checkbox", { name: new RegExp(moduleTitle(2)) }).check();
    await admin.getByRole("button", { name: "Enroll the existing student" }).click();
    await toast(admin, "Enrolled.");
    await shot(admin, info, "b09-converted");
    expect((await sql(`SELECT COUNT(*) AS n FROM users WHERE email = ${q(applicant)}`))[0].n).toBe(1);
    const enr = await sql(`SELECT id FROM enrollments WHERE user_id = ${q(studentId)} AND course_id = ${q(courseId)}`);
    expect(enr).toHaveLength(1);
    expect((await sql(`SELECT COUNT(*) AS n FROM enrollment_modules WHERE enrollment_id = ${q(String(enr[0].id))}`))[0].n).toBe(2);
    expect((await sql(`SELECT file_id FROM drive_grants WHERE user_id = ${q(studentId)} AND state = 'pending' ORDER BY file_id`)).map((r) => r.file_id).sort()).toEqual([fileB, fileA].sort());
  });

  test("manual sharing is recorded, and the student plays the Drive video on request", async ({}, info) => {
    await admin.goto("/admin/drive");
    const group = admin.locator("li").filter({ has: admin.getByText(applicant, { exact: true }) }).first();
    await expect(group.getByRole("link", { name: /Open in Drive/ }).first()).toBeVisible();
    await shot(admin, info, "b10-video-sharing");
    await group.getByRole("button", { name: "Mark all 2 as shared" }).click();
    await toast(admin, "Recorded 2 files as shared.");
    expect(await sql(`SELECT DISTINCT state, method FROM drive_grants WHERE user_id = ${q(studentId)}`)).toEqual([{ state: "granted", method: "manual" }]);

    await student.goto(inviteLink);
    await student.getByRole("button", { name: /Sign in to the portal/ }).click();
    await expect(student).toHaveURL(/\/learn$/);
    const requests: string[] = [];
    student.on("request", (r) => requests.push(r.url()));
    await student.goto(`/learn/${courseSlug}/${modules[0].slug}/${lessons[0].slug}`);
    await expect(student.getByText("Your video access is being prepared")).toHaveCount(0);
    // Nothing is fetched from Google until the student presses play.
    await expect(student.locator("iframe")).toHaveCount(0);
    expect(requests.filter((u) => VIDEO_HOSTS.test(new URL(u).hostname))).toEqual([]);
    await expect(student.locator("[data-player]")).toHaveCSS("aspect-ratio", "16 / 9");
    await shot(student, info, "b11-lesson-before-play");
    await student.getByRole("button", { name: /Play video/ }).click();
    await expect(student.locator("iframe")).toHaveAttribute("src", `https://drive.google.com/file/d/${fileA}/preview`);
    await expect(student.getByRole("link", { name: "Open in Google Drive" })).toHaveAttribute("href", `https://drive.google.com/file/d/${fileA}/view`);
    const instructor = student.getByRole("link", { name: "Contact the instructor on WhatsApp" });
    expect(new URL((await instructor.getAttribute("href"))!).searchParams.get("text")).toBe(MSG.portal(courseTitle));
    await student.getByText("Video not playing?").click();
    await expect(student.getByText(`Sign in to Google in this browser with ${applicant}.`, { exact: false })).toBeVisible();
    await shot(student, info, "b12-lesson-drive-help");
  });

  test("a student asks for another Google account; the team approves it and sharing follows", async ({}, info) => {
    await student.fill("#google-account", personal);
    await student.getByRole("button", { name: "Request this account" }).click();
    await expect(student.getByText("Thank you. We will share your videos with this account after confirming it.")).toBeVisible();
    expect((await sql(`SELECT google_email_requested AS r FROM users WHERE id = ${q(studentId)}`))[0].r).toBe(personal);

    await admin.goto(`/admin/students/${studentId}`);
    await expect(admin.getByText(`Asked to use ${personal}.`)).toBeVisible();
    await admin.getByRole("button", { name: "Approve", exact: true }).click();
    await toast(admin, "Approved.");
    expect((await sql(`SELECT google_email, google_email_requested FROM users WHERE id = ${q(studentId)}`))[0]).toEqual({ google_email: personal, google_email_requested: null });
    const states = await sql(`SELECT google_email, state FROM drive_grants WHERE user_id = ${q(studentId)} ORDER BY google_email, file_id`);
    expect(states.filter((s) => s.google_email === personal).map((s) => s.state)).toEqual(["pending", "pending"]);
    expect(states.filter((s) => s.google_email === applicant).map((s) => s.state)).toEqual(["revoke_pending", "revoke_pending"]);

    // The portal says the new account is being prepared.
    await student.reload();
    await expect(student.getByText("Your video access is being prepared")).toBeVisible();
    await expect(student.getByText(personal, { exact: false }).first()).toBeVisible();

    await admin.goto("/admin/drive");
    for (let i = 0; i < 2; i++) {
      await admin.locator("li").filter({ has: admin.getByText(applicant, { exact: true }) }).getByRole("button", { name: "Mark as removed" }).first().click();
      await toast(admin, "Recorded as removed.");
    }
    expect(await sql(`SELECT 1 FROM drive_grants WHERE google_email = ${q(applicant)}`)).toEqual([]);
    await admin.locator("li").filter({ has: admin.getByText(personal, { exact: true }) }).getByRole("button", { name: "Mark all 2 as shared" }).click();
    await toast(admin, "Recorded 2 files as shared.");
    await student.reload();
    await expect(student.getByText("Your video access is being prepared")).toHaveCount(0);
    await shot(admin, info, "b13-video-sharing-after");
  });

  test("access another enrollment still needs is never removed", async () => {
    // A second student uses the same Google account for module 1.
    await admin.goto("/admin/students/new", { waitUntil: "domcontentloaded" });
    await admin.fill("#email", second);
    await admin.fill("#name", `Second Student ${tag}`);
    await admin.locator("#course_id").selectOption({ label: courseTitle });
    await admin.getByRole("button", { name: "Add student" }).click();
    await admin.waitForURL(/\/admin\/students\/[0-9a-f-]{36}$/);
    secondId = new URL(admin.url()).pathname.split("/").pop()!;
    await admin.getByRole("checkbox", { name: new RegExp(moduleTitle(1)) }).check();
    await admin.getByRole("button", { name: "Save access" }).click();
    await toast(admin, "Access saved.");
    await admin.locator("input[name=google_email]").fill(personal);
    await admin.getByRole("button", { name: "Save Google account" }).click();
    await toast(admin, "Saved. Sharing tasks were updated");
    // Already shared with that account, so nothing new to do in Drive.
    expect(await sql(`SELECT file_id, state FROM drive_grants WHERE user_id = ${q(secondId)}`)).toEqual([{ file_id: fileA, state: "granted" }]);

    // Revoking the first student's course keeps module 1 shared (still needed), and queues only module 2 for removal.
    await admin.goto(`/admin/students/${studentId}`);
    await confirmAction(admin, "Revoke access", "Revoke access");
    await toast(admin, "Access revoked.");
    const rows = await sql(`SELECT user_id, file_id, state FROM drive_grants WHERE google_email = ${q(personal)} ORDER BY file_id`);
    expect(rows.filter((r) => r.file_id === fileA)).toEqual([{ user_id: secondId, file_id: fileA, state: "granted" }]);
    expect(rows.filter((r) => r.file_id === fileB)).toEqual([{ user_id: studentId, file_id: fileB, state: "revoke_pending" }]);
    expect((await student.goto(`/learn/${courseSlug}/${modules[0].slug}/${lessons[0].slug}`))?.status()).toBe(404);
  });

  test("Drive API stand-in: connecting, sharing and removing, with the safety checks", async ({}, info) => {
    await admin.goto("/admin/drive");
    await admin.getByRole("link", { name: /Connect Google Drive/ }).click();
    await admin.waitForURL(/\/admin\/drive\?google=/);
    await expect(admin.getByText("Connected", { exact: true })).toBeVisible();
    await expect(admin.getByText("alish.drive@example.test")).toBeVisible();
    await shot(admin, info, "b14-drive-connected");
    // The tokens stay on the server, encrypted, and never reach the browser.
    const [meta] = await sql(`SELECT value FROM app_meta WHERE key = 'google_drive_connection'`);
    expect(String(meta.value)).not.toMatch(/mock-refresh|mock-access/);
    expect(await admin.content()).not.toMatch(/mock-refresh|mock-access/);
    // Connecting ran the queue: the removal for module 2 found no access in Drive, so the task is done.
    expect(await sql(`SELECT 1 FROM drive_grants WHERE google_email = ${q(personal)} AND file_id = ${q(fileB)}`)).toEqual([]);

    // Module 2 for the second student: shared through the API as Viewer, without an email from Google.
    const calls = (await google()).calls.length;
    await admin.goto(`/admin/students/${secondId}`);
    await admin.getByRole("checkbox", { name: new RegExp(moduleTitle(2)) }).check();
    await admin.getByRole("button", { name: "Save access" }).click();
    await toast(admin, "Access saved.");
    const [g] = await sql(`SELECT state, method, permission_id FROM drive_grants WHERE user_id = ${q(secondId)} AND file_id = ${q(fileB)}`);
    expect(g).toMatchObject({ state: "granted", method: "api" });
    expect(g.permission_id).toBeTruthy();
    const post = (await google()).calls.slice(calls).find((c) => c.method === "POST" && c.fileId === fileB);
    expect(post).toMatchObject({ email: personal });
    expect(post!.query).toContain("sendNotificationEmail=false");

    // Removing the module removes the Drive access.
    await admin.getByRole("checkbox", { name: new RegExp(moduleTitle(2)) }).uncheck();
    await admin.getByRole("button", { name: "Save access" }).click();
    await toast(admin, "Access saved.");
    expect(await sql(`SELECT 1 FROM drive_grants WHERE user_id = ${q(secondId)} AND file_id = ${q(fileB)}`)).toEqual([]);
    expect((await google()).calls.slice(calls).some((c) => c.method === "DELETE" && c.fileId === fileB)).toBe(true);

    // Shared again, this time the access comes from a shared folder in Drive (simulated).
    await admin.getByRole("checkbox", { name: new RegExp(moduleTitle(2)) }).check();
    await admin.getByRole("button", { name: "Save access" }).click();
    await toast(admin, "Access saved.");
    await fetch(`${MOCK}/__google/inherit`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fileId: fileB, email: personal }) });

    // Revoking: folder access and a file the website cannot open are left for the team, with the reason.
    const deletes = (await google()).calls.filter((c) => c.method === "DELETE").length;
    await confirmAction(admin, "Revoke access", "Revoke access");
    await toast(admin, "Access revoked.");
    const left = await sql(`SELECT file_id, state, error FROM drive_grants WHERE user_id = ${q(secondId)} ORDER BY file_id`);
    expect(left.map((r) => r.state)).toEqual(["revoke_pending", "revoke_pending"]);
    expect(String(left.find((r) => r.file_id === fileB)!.error)).toContain("comes from a shared folder");
    expect(String(left.find((r) => r.file_id === fileA)!.error)).toContain("cannot open this file in Drive");
    expect((await google()).calls.filter((c) => c.method === "DELETE").length).toBe(deletes);

    await admin.goto("/admin/drive");
    await expect(admin.getByText("comes from a shared folder", { exact: false }).first()).toBeVisible();
    await shot(admin, info, "b15-drive-manual-left");
    for (let i = 0; i < 2; i++) {
      await admin.locator("li").filter({ has: admin.getByText(personal, { exact: true }) }).getByRole("button", { name: "Mark as removed" }).first().click();
      await toast(admin, "Recorded as removed.");
    }
    expect(await sql(`SELECT 1 FROM drive_grants WHERE google_email = ${q(personal)}`)).toEqual([]);

    await confirmAction(admin, /Disconnect/, "Disconnect");
    await toast(admin, "Disconnected.");
    expect(await sql(`SELECT 1 FROM app_meta WHERE key = 'google_drive_connection'`)).toEqual([]);
    await expect(admin.getByRole("link", { name: /Connect Google Drive/ })).toBeVisible();
  });

  test("public pages load no video player and request nothing from video hosts", async () => {
    const seen: string[] = [];
    pub.on("request", (r) => seen.push(r.url()));
    for (const path of [...PUBLIC_PAGES, `/courses/${courseSlug}`]) {
      await pub.goto(path, { waitUntil: "networkidle" });
      await expect(pub.locator("iframe, video"), path).toHaveCount(0);
    }
    expect(seen.filter((u) => VIDEO_HOSTS.test(new URL(u).hostname))).toEqual([]);
  });
});
