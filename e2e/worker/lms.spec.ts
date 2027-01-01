import { readFileSync } from "node:fs";
import { test, expect, request as pwRequest, type APIResponse, type BrowserContext, type Page } from "@playwright/test";
import { adminSignIn, confirmAction, linkFor, mails, newContext, PDF, q, shot, sql, toast, trackToasts } from "./support";

/**
 * The learning platform end to end, per device project, with synthetic data:
 * the owner builds a course with a free module, a paid module, a scheduled
 * module, a video with captions, a quiz, an exercise with a hidden solution
 * and a free preview; a student enrolled in selected modules watches, resumes,
 * answers, downloads; every restriction is probed on the server with guessed
 * addresses and modified requests; Drive videos stream through the website
 * (Google answered by the local stand-in); the owner follows progress, lets
 * access expire and revokes it.
 */

const OWNER = "owner@example.test";
const BASE = process.env.E2E_BASE_URL ?? "http://localhost:8799";
const MOCK = process.env.E2E_MAIL_URL ?? "http://127.0.0.1:4010";
const fixture = (name: string) => readFileSync(`e2e/fixtures/${name}`);
const CSV = Buffer.from("region,revenue\nBaku,540\nBaku,540\nGanja,300\n");
const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
const google = async () => (await (await fetch(`${MOCK}/__google`)).json()) as { calls: { method: string; fileId: string; media?: boolean; range?: string | null }[] };

type Lesson = { id: string; slug: string; module: number };

test.describe.serial("Learning platform", () => {
  // WebKit runs several times slower than Chromium on the test machine; each test builds several lessons.
  test.slow(({ browserName }) => browserName === "webkit", "WebKit is slow");
  let tag = "";
  let webkit = false;
  let adminCtx: BrowserContext;
  let admin: Page;
  let studentCtx: BrowserContext;
  let student: Page;
  let courseId = "";
  let courseSlug = "";
  let courseTitle = "";
  let modules: { id: string; slug: string }[] = [];
  const L: Record<"video" | "quiz" | "exercise" | "preview" | "locked" | "scheduled" | "drive", Lesson> = {} as never;
  let studentEmail = "";
  let studentId = "";
  let inviteLink = "";
  let lockedFile = "";
  let dataFile = "";
  let solutionFile = "";
  let captionUrl = "";
  const secret = () => `RESTRICTED${tag.toUpperCase()}`;
  const moduleTitle = (i: number) => [`Start here ${tag}`, `Cleaning data ${tag}`, `Dashboards ${tag}`, `Capstone ${tag}`][i];
  const lessonUrl = (key: keyof typeof L) => `/learn/${courseSlug}/${modules[L[key].module].slug}/${L[key].slug}`;
  /** A request the way the page sends it (same origin), with the student's session. */
  const send = (path: string, data: unknown, method = "POST", origin = BASE): Promise<APIResponse> => student.request.fetch(path, { method, data, headers: { Origin: origin } });

  test.beforeAll(async ({ browser }, info) => {
    tag = `lms${info.project.name.replace(/[^a-z0-9]/g, "").slice(0, 12)}`;
    webkit = browser.browserType().name() === "webkit";
    await sql("DELETE FROM rate_limits");
    adminCtx = await newContext(browser, info);
    admin = await adminCtx.newPage();
    await trackToasts(admin);
    admin.on("dialog", (d) => d.accept());
    studentCtx = await newContext(browser, info);
    student = await studentCtx.newPage();
  });

  test.afterAll(async () => {
    await adminCtx?.close();
    await studentCtx?.close();
  });

  /** Opens an admin page; a client-side address clean-up still running from the last page can interrupt the first try. */
  async function open(path: string) {
    try {
      await admin.goto(path);
    } catch (e) {
      if (!/interrupted by another navigation/.test(String(e))) throw e;
      await admin.goto(path);
    }
  }

  async function addLesson(moduleIndex: number, title: string, type: string): Promise<Lesson> {
    await open(`/admin/courses/${courseId}?tab=curriculum`);
    const section = admin.locator("section").filter({ has: admin.getByRole("heading", { name: moduleTitle(moduleIndex), exact: true }) }).last();
    await section.getByRole("button", { name: "Add lesson" }).click();
    await section.locator("input[name=title]").fill(title);
    await section.locator("select[name=type]").selectOption(type);
    await section.getByRole("button", { name: "Add and edit" }).click();
    await admin.waitForURL(/\/lessons\/[^/]+$/);
    const id = new URL(admin.url()).pathname.split("/").pop()!;
    const [r] = await sql(`SELECT slug FROM lessons WHERE id = ${q(id)}`);
    return { id, slug: String(r.slug), module: moduleIndex };
  }

  async function saveAndPublish() {
    await admin.getByRole("button", { name: "Save lesson" }).click();
    await toast(admin, "Lesson saved.");
    await admin.getByRole("button", { name: "Publish lesson" }).click();
    await toast(admin, "Lesson published.");
  }

  const materials = () => admin.locator("section").filter({ has: admin.getByRole("heading", { name: "Materials", exact: true }) }).last();

  test("the owner creates a course with a free, a paid and a scheduled module", async ({}, info) => {
    await adminSignIn(admin, OWNER);
    courseTitle = `Learning course ${tag}`;
    await open("/admin/courses");
    await admin.fill("#title_en", courseTitle);
    await admin.getByRole("button", { name: "Create draft" }).click();
    await admin.waitForURL(/\/admin\/courses\/[0-9a-f-]{36}/);
    courseId = new URL(admin.url()).pathname.split("/").pop()!;
    courseSlug = await admin.inputValue("#settings-slug");
    await admin.fill("#content-outcome-en", "A synthetic course for the learning platform tests.");
    await admin.getByRole("button", { name: "Save course" }).click();
    await toast(admin, /^Saved/);

    // The full-course price is information for students; no payment is taken.
    await admin.fill("#course-price", "390");
    await admin.getByRole("button", { name: "Save price" }).click();
    await toast(admin, "Price saved.");

    await open(`/admin/courses/${courseId}?tab=curriculum`);
    for (let i = 0; i < 4; i++) {
      await admin.getByRole("button", { name: "Add module" }).first().click();
      const dialog = admin.locator("dialog[open]");
      // Each new module starts blank, never with the settings of the one added before.
      await expect(dialog.locator("#title-en")).toHaveValue("");
      await expect(dialog.getByRole("checkbox", { name: /Free for every enrolled student/ })).not.toBeChecked();
      await expect(dialog.getByLabel("Price for this module (optional)")).toHaveValue("");
      await dialog.locator("#title-en").fill(moduleTitle(i));
      if (i === 0) await dialog.getByRole("checkbox", { name: /Free for every enrolled student/ }).check();
      if (i === 2) await dialog.getByLabel("Price for this module (optional)").fill("90");
      if (i === 3) await dialog.getByLabel("Opens on (optional)").fill(day(30));
      await dialog.getByRole("button", { name: "Add module" }).click();
      await toast(admin, "Module added");
      await expect(admin.getByRole("heading", { name: moduleTitle(i) })).toBeVisible();
    }
    for (let i = 0; i < 4; i++) {
      await admin.getByLabel(`Status of ${moduleTitle(i)}`).selectOption("published");
      await toast(admin, "Module published");
    }
    const rows = await sql(`SELECT id, slug, free, price_minor, release_on FROM course_modules WHERE course_id = ${q(courseId)} ORDER BY position`);
    expect(rows.map((r) => [r.free, r.price_minor, r.release_on])).toEqual([
      [1, null, null],
      [0, null, null],
      [0, 9000, null],
      [0, null, day(30)],
    ]);
    modules = rows.map((r) => ({ id: String(r.id), slug: String(r.slug) }));
    const [c] = await sql(`SELECT price_minor, currency FROM courses WHERE id = ${q(courseId)}`);
    expect(c).toEqual({ price_minor: 39000, currency: "AZN" });
    await expect(admin.getByText("Free for enrolled students").first()).toBeVisible();
    await expect(admin.getByText(/^Opens \d/).first()).toBeVisible();
    await shot(admin, info, "l01-curriculum-access");
  });

  test("a private video lesson with English captions", async ({}, info) => {
    L.video = await addLesson(0, `Welcome ${tag}`, "video");
    await admin.getByRole("radio", { name: /Private upload/ }).check();
    const [name, type] = webkit ? [`welcome-${tag}.mp4`, "video/mp4"] : [`welcome-${tag}.webm`, "video/webm"];
    await admin.locator('input[type=file][accept=".mp4,.m4v,.mov,.webm"]').setInputFiles({ name, mimeType: type, buffer: fixture(webkit ? "lesson.mp4" : "lesson.webm") });
    await toast(admin, "Video attached.");
    const captions = admin.locator("section").filter({ has: admin.getByRole("heading", { name: "Captions", exact: true }) }).last();
    await captions.locator("input[type=file]").first().setInputFiles({ name: `welcome-${tag}.en.vtt`, mimeType: "text/vtt", buffer: fixture("lesson.en.vtt") });
    await toast(admin, "English captions added.");
    await expect(captions.getByText(`welcome-${tag}.en.vtt`, { exact: true })).toBeVisible();
    await admin.fill("#summary-en", "Start with the course map.");
    await saveAndPublish();
    await shot(admin, info, "l02-video-lesson");
  });

  test("a quiz is built without code and published", async ({}, info) => {
    L.quiz = await addLesson(1, `Check yourself ${tag}`, "quiz");
    const builder = admin.locator("section").filter({ has: admin.getByRole("heading", { name: "Quiz questions", exact: true }) }).last();
    const q1 = builder.locator("ol > li").nth(0);
    await q1.locator('textarea[id$="-prompt-en"]').fill(`Which chart shows a trend over twelve months? ${tag}`);
    await builder.getByLabel("Answer 1 of question 1, English").fill("A line chart");
    await builder.getByLabel("Answer 2 of question 1, English").fill("A pie chart");
    await q1.locator('textarea[id$="-why-en"]').fill(`Lines show change over time. WHY${tag}`);
    await builder.getByRole("button", { name: "Add a number question" }).click();
    const q2 = builder.locator("ol > li").nth(1);
    await q2.locator('textarea[id$="-prompt-en"]').fill("What is 540 + 120?");
    await q2.locator('input[id$="-answer"]').fill("660");
    await expect(builder.getByText("2 questions, ready")).toBeVisible();
    await builder.getByRole("button", { name: "Save quiz" }).click();
    await toast(admin, "Quiz saved.");
    await admin.getByRole("button", { name: "Publish lesson" }).click();
    await toast(admin, "Lesson published.");
    const [row] = await sql(`SELECT type, activity, json_array_length(activity_data, '$.questions') AS n FROM lessons WHERE id = ${q(L.quiz.id)}`);
    expect(row).toEqual({ type: "text", activity: "quiz", n: 2 });
    await shot(admin, info, "l03-quiz-builder");
  });

  test("an exercise with a data file and a solution that stays hidden", async ({}, info) => {
    L.exercise = await addLesson(1, `Clean the sales file ${tag}`, "exercise");
    await admin.fill("#body-en", "Remove the duplicate rows, then count what is left.");
    await admin.getByRole("button", { name: "Save lesson" }).click();
    await toast(admin, "Lesson saved.");
    await admin.fill("#solution-en", `Two rows remain after removing the duplicate. SOLUTION${tag}`);
    await admin.getByRole("button", { name: "Save solution" }).click();
    await toast(admin, "Solution saved.");
    await materials().locator("input[type=file]").setInputFiles({ name: `sales-${tag}.csv`, mimeType: "text/csv", buffer: CSV });
    await toast(admin, "File attached.");
    await materials().locator("input[type=file]").setInputFiles({ name: `solution-${tag}.pdf`, mimeType: "application/pdf", buffer: PDF });
    await toast(admin, "File attached.");
    const rows = await sql(`SELECT r.id, m.filename FROM lesson_resources r JOIN media m ON m.id = r.media_id WHERE r.lesson_id = ${q(L.exercise.id)} ORDER BY r.position`);
    dataFile = String(rows.find((r) => String(r.filename).endsWith(".csv"))!.id);
    solutionFile = String(rows.find((r) => String(r.filename).endsWith(".pdf"))!.id);
    await admin.getByRole("checkbox", { name: /Solution file/ }).nth(1).check();
    await toast(admin, /Marked as a solution file/);
    expect(await sql(`SELECT solution FROM lesson_resources WHERE id IN (${q(dataFile)}, ${q(solutionFile)}) ORDER BY solution`)).toEqual([{ solution: 0 }, { solution: 1 }]);
    await admin.getByRole("button", { name: "Publish lesson" }).click();
    await toast(admin, "Lesson published.");
    await shot(admin, info, "l04-exercise");
  });

  test("a free preview and a locked lesson", async () => {
    L.preview = await addLesson(2, `Dashboard tour ${tag}`, "text");
    await admin.getByRole("checkbox", { name: /Free preview/ }).check();
    await toast(admin, /Free preview on/);
    await admin.fill("#body-en", `A free look at the dashboards module. PREVIEW${tag}`);
    await saveAndPublish();

    L.locked = await addLesson(2, `Dashboard build ${tag}`, "text");
    await materials().locator("input[type=file]").setInputFiles({ name: `workbook-${tag}.pdf`, mimeType: "application/pdf", buffer: PDF });
    await toast(admin, "File attached.");
    await admin.fill("#body-en", `Paid material. ${secret()}`);
    await saveAndPublish();
    lockedFile = String((await sql(`SELECT id FROM lesson_resources WHERE lesson_id = ${q(L.locked.id)}`))[0].id);
  });

  test("a lesson in the scheduled module, then the course is published", async () => {
    L.scheduled = await addLesson(3, `Final report ${tag}`, "video");
    await admin.getByRole("radio", { name: /Private upload/ }).check();
    const option = admin.locator("#pick-video option").filter({ hasText: `welcome-${tag}` });
    await admin.locator("#pick-video").selectOption((await option.first().getAttribute("value"))!);
    await toast(admin, "Video attached.");
    await admin.fill("#body-en", `Capstone brief. ${secret()}`);
    await saveAndPublish();

    await open(`/admin/courses/${courseId}`);
    await confirmAction(admin, "Publish", "Publish");
    await toast(admin, "Published.");
  });

  test("a student is enrolled in selected modules only", async ({}, info) => {
    studentEmail = `learner-${tag}@example.test`;
    await admin.goto("/admin/students/new", { waitUntil: "domcontentloaded" });
    await admin.fill("#email", studentEmail);
    await admin.fill("#name", `Learner ${tag}`);
    await admin.locator("#course_id").selectOption({ label: courseTitle });
    const before = (await mails()).length;
    await admin.getByRole("button", { name: "Add student" }).click();
    await admin.waitForURL(/\/admin\/students\/[0-9a-f-]{36}$/);
    studentId = new URL(admin.url()).pathname.split("/").pop()!;
    inviteLink = await linkFor(studentEmail, "learn", before);
    // Enrolling grants no paid module by itself.
    expect((await sql(`SELECT COUNT(*) AS n FROM enrollment_modules g JOIN enrollments e ON e.id = g.enrollment_id WHERE e.user_id = ${q(studentId)}`))[0].n).toBe(0);
    for (const i of [1, 3]) await admin.getByRole("checkbox", { name: new RegExp(moduleTitle(i)) }).check();
    await admin.getByRole("button", { name: "Save access" }).click();
    await toast(admin, "Access saved.");
    const grants = await sql(`SELECT g.module_id FROM enrollment_modules g JOIN enrollments e ON e.id = g.enrollment_id WHERE e.user_id = ${q(studentId)} ORDER BY g.module_id`);
    expect(grants.map((g) => g.module_id).sort()).toEqual([modules[1].id, modules[3].id].sort());
    await shot(admin, info, "l05-enrollment");
  });

  test("the student signs in and sees the course, its progress and what is locked", async ({}, info) => {
    await student.goto(inviteLink);
    await student.getByRole("button", { name: /Sign in to the portal/ }).click();
    await expect(student).toHaveURL(/\/learn$/);
    await expect(student.getByText(courseTitle).first()).toBeVisible();
    await shot(student, info, "l06-dashboard");
    await student.goto(`/learn/${courseSlug}`);
    await expect(student.getByText("Not included in your enrollment.").first()).toBeVisible();
    await expect(student.getByText(`Dashboard build ${tag}`).first()).toBeVisible();
    // Locked lessons show their titles only.
    expect(await student.content()).not.toContain(secret());
    await shot(student, info, "l06-course");
  });

  test("the video plays from the website, saves the position and resumes", async ({}, info) => {
    await student.goto(lessonUrl("video"));
    const video = student.locator("video[data-lesson-video]");
    await expect(video).toHaveAttribute("src", `/api/learn/video/${L.video.id}`);
    await expect(video).toHaveAttribute("preload", "metadata");
    await expect(student.locator("iframe")).toHaveCount(0);
    captionUrl = (await student.locator("video track").first().getAttribute("src"))!;
    const cap = await student.request.get(captionUrl);
    expect(cap.status()).toBe(200);
    expect(cap.headers()["content-type"]).toContain("text/vtt");
    expect((await cap.text()).startsWith("WEBVTT")).toBe(true);
    await expect(student.getByRole("button", { name: "Captions" })).toBeVisible();

    await student.getByRole("button", { name: "Play", exact: true }).first().click();
    const time = () => video.evaluate((v: HTMLVideoElement) => v.currentTime);
    await expect.poll(time, { timeout: 20_000 }).toBeGreaterThan(0.3);
    // Jump to 0:09 and pause in one step (a slow browser would otherwise keep playing), then wait for that save.
    const saved = student.waitForResponse((r) => r.url().endsWith("/api/learn/progress") && ((JSON.parse(r.request().postData() ?? "{}") as { positionSeconds?: number }).positionSeconds ?? 0) >= 9);
    await video.evaluate((v: HTMLVideoElement) => {
      v.currentTime = 9;
      v.pause();
    });
    expect((await saved).status()).toBe(200);
    const [p] = await sql(`SELECT position_seconds AS at, completed_at FROM lesson_progress WHERE user_id = ${q(studentId)} AND lesson_id = ${q(L.video.id)}`);
    expect(Number(p.at)).toBeGreaterThanOrEqual(9);
    expect(p.completed_at).toBeNull();

    // Another visit resumes where the student stopped.
    await student.reload();
    await expect(student.getByText(/Resuming from 0:(09|1\d)/)).toBeVisible();
    await expect.poll(time).toBeGreaterThanOrEqual(8);
    // The clock shows the resumed position before playing, not 0:00.
    await expect(student.getByRole("region", { name: `Welcome ${tag}` })).toContainText(/0:(09|1\d)\s*\/\s*0:24/);
    await shot(student, info, "l07-resume");

    // Watching to the end completes the lesson and offers the next one.
    await student.getByRole("button", { name: "Play", exact: true }).first().click();
    await video.evaluate((v: HTMLVideoElement) => (v.currentTime = v.duration - 1.5));
    await expect(student.getByText(/Next lesson in \d+ s/)).toBeVisible({ timeout: 15_000 });
    await student.getByRole("button", { name: "Stay here" }).click();
    await expect.poll(async () => (await sql(`SELECT completed_at FROM lesson_progress WHERE user_id = ${q(studentId)} AND lesson_id = ${q(L.video.id)}`))[0].completed_at).toBeTruthy();
  });

  test("the quiz keeps its answers on the server and completes when passed", async ({}, info) => {
    await student.goto(lessonUrl("quiz"));
    const html = await student.content();
    expect(html).not.toContain(`WHY${tag}`);
    expect(html).not.toMatch(/"correct":\s*true/);
    // A modified request cannot complete a quiz without passing it.
    expect((await send("/api/learn/progress", { lessonId: L.quiz.id, completed: true })).status()).toBe(409);

    await student.getByLabel("A pie chart").check();
    await student.getByLabel("Your answer").fill("100");
    await student.getByRole("button", { name: "Check my answers" }).click();
    await expect(student.getByText("0 of 2 correct, 0%")).toBeVisible();
    await expect(student.getByText("Not passed yet. The pass mark is 70%.")).toBeVisible();
    await expect(student.getByText(`WHY${tag}`, { exact: false })).toBeVisible();
    await student.getByRole("button", { name: "Try again" }).click();
    await student.getByLabel("A line chart").check();
    await student.getByLabel("Your answer").fill("660");
    await student.getByRole("button", { name: "Check my answers" }).click();
    await expect(student.getByText("2 of 2 correct, 100%")).toBeVisible();
    await expect(student.getByText("Passed. This lesson is complete.")).toBeVisible();
    await shot(student, info, "l08-quiz-passed");
    const attempts = await sql(`SELECT score, passed FROM quiz_attempts WHERE user_id = ${q(studentId)} AND lesson_id = ${q(L.quiz.id)} ORDER BY created_at`);
    expect(attempts.map((a) => a.passed)).toEqual([0, 1]);
    const [p] = await sql(`SELECT completed_at FROM lesson_progress WHERE user_id = ${q(studentId)} AND lesson_id = ${q(L.quiz.id)}`);
    expect(p.completed_at).toBeTruthy();
  });

  test("the exercise file downloads; the solution and its file open only on request", async ({}, info) => {
    await student.goto(lessonUrl("exercise"));
    expect(await student.content()).not.toContain(`SOLUTION${tag}`);
    await expect(student.locator(`a[href="/api/learn/file/${solutionFile}"]`)).toHaveCount(0);
    expect((await student.request.get(`/api/learn/file/${solutionFile}`)).status()).toBe(404);

    const file = await student.request.get(`/api/learn/file/${dataFile}`);
    expect(file.status()).toBe(200);
    expect(file.headers()["content-disposition"]).toContain("attachment");
    expect(await file.text()).toContain("region,revenue");
    if (!webkit) {
      const [download] = await Promise.all([student.waitForEvent("download"), student.locator(`a[href="/api/learn/file/${dataFile}"]`).first().click()]);
      expect(download.suggestedFilename()).toContain(`sales-${tag}`);
    }

    await student.getByRole("button", { name: "Show the solution" }).click();
    await expect(student.getByText(`SOLUTION${tag}`, { exact: false })).toBeVisible();
    await expect(student.locator(`a[href="/api/learn/file/${solutionFile}"]`).first()).toBeVisible();
    expect((await student.request.get(`/api/learn/file/${solutionFile}`)).status()).toBe(200);
    await shot(student, info, "l09-exercise-solution");
  });

  test("locked, scheduled and guessed content is refused by the server", async () => {
    await student.goto(lessonUrl("locked"));
    await expect(student.getByText("This lesson is not in your enrollment.")).toBeVisible();
    await expect(student.locator("video")).toHaveCount(0);
    expect(await student.content()).not.toContain(secret());

    await student.goto(lessonUrl("scheduled"));
    await expect(student.getByText(/This module opens on/)).toBeVisible();
    await expect(student.locator("video")).toHaveCount(0);
    expect(await student.content()).not.toContain(secret());

    // A free preview opens even though its module is not in the enrollment.
    await student.goto(lessonUrl("preview"));
    await expect(student.getByText(`PREVIEW${tag}`, { exact: false })).toBeVisible();

    // Guessed addresses: an unknown lesson, and a real lesson under the wrong module.
    expect((await student.request.get(`/learn/${courseSlug}/${modules[2].slug}/guessed-lesson`)).status()).toBe(404);
    expect((await student.request.get(`/learn/${courseSlug}/${modules[1].slug}/${L.locked.slug}`)).status()).toBe(404);
    // Media and files of lessons the student cannot open.
    expect((await student.request.get(`/api/learn/video/${L.scheduled.id}`)).status()).toBe(404);
    expect((await student.request.get(`/api/learn/video/${L.locked.id}`)).status()).toBe(404);
    expect((await student.request.get(`/api/learn/file/${lockedFile}`)).status()).toBe(404);

    // Modified requests: locked, scheduled, another course's lesson and an invented id.
    // A published lesson in another published course the student is not enrolled in (test setup).
    const other = { course: `crs_other_${tag}`, module: `mod_other_${tag}`, id: `les_other_${tag}` };
    const now = Date.now();
    await sql(`INSERT OR IGNORE INTO courses (id, slug, status, created_at, updated_at) VALUES (${q(other.course)}, ${q(`other-${tag}`)}, 'published', ${now}, ${now})`);
    await sql(`INSERT OR IGNORE INTO course_modules (id, course_id, slug, position, status, created_at, updated_at) VALUES (${q(other.module)}, ${q(other.course)}, 'one', 1, 'published', ${now}, ${now})`);
    await sql(`INSERT OR IGNORE INTO lessons (id, module_id, slug, position, type, status, created_at, updated_at) VALUES (${q(other.id)}, ${q(other.module)}, 'one', 1, 'text', 'published', ${now}, ${now})`);
    for (const id of [L.locked.id, L.scheduled.id, other.id, "les_invented"]) {
      expect((await send("/api/learn/progress", { lessonId: id, positionSeconds: 30, durationSeconds: 60, watchedSeconds: 30 })).status(), id).toBe(404);
      expect((await send("/api/learn/progress", { lessonId: id, completed: true })).status(), id).toBe(404);
      expect((await send("/api/learn/notes", { lessonId: id, body: "note" }, "PUT")).status(), id).toBe(404);
      expect((await send("/api/learn/quiz", { lessonId: id, answers: {} })).status(), id).toBe(404);
      expect((await send("/api/learn/solution", { lessonId: id })).status(), id).toBe(404);
    }
    // A request from another site is refused before anything else.
    expect((await send("/api/learn/progress", { lessonId: L.video.id, positionSeconds: 1 }, "POST", "https://attacker.example")).status()).toBe(403);
    expect(await sql(`SELECT 1 FROM lesson_progress WHERE user_id = ${q(studentId)} AND lesson_id IN (${q(L.locked.id)}, ${q(L.scheduled.id)}, ${q(other.id)})`)).toEqual([]);
    expect(await sql(`SELECT 1 FROM lesson_notes WHERE user_id = ${q(studentId)} AND lesson_id IN (${q(L.locked.id)}, ${q(L.scheduled.id)})`)).toEqual([]);

    // Without a session nothing is served.
    const anon = await pwRequest.newContext({ baseURL: BASE });
    expect((await anon.get(`/api/learn/video/${L.video.id}`)).status()).toBe(404);
    expect((await anon.get(captionUrl)).status()).toBe(404);
    expect((await anon.get(`/api/learn/file/${dataFile}`)).status()).toBe(404);
    expect((await anon.post("/api/learn/progress", { data: { lessonId: L.video.id, positionSeconds: 1 }, headers: { Origin: BASE } })).status()).toBe(401);
    await anon.dispose();
  });

  test("a Drive video streams through the website, with the file checks and the limit explained", async ({}, info) => {
    const fileId = `${webkit ? "STREAMMP4" : "STREAM"}${tag}`.padEnd(33, "x");
    const quota = `QUOTA${tag}`.padEnd(33, "x");
    const shared = `LINKSHARED${tag}`.padEnd(33, "x");
    await open("/admin/drive");
    await admin.getByRole("link", { name: /Connect Google Drive/ }).click();
    await admin.waitForURL(/\/admin\/drive\?google=/);
    await expect(admin.getByText("Connected", { exact: true })).toBeVisible();

    L.drive = await addLesson(0, `Drive video ${tag}`, "video");
    await admin.getByRole("radio", { name: /Google Drive/ }).check();
    await admin.fill("#drive-link", `https://drive.google.com/file/d/${fileId}/view?usp=sharing`);
    await admin.getByRole("button", { name: "Save video" }).click();
    await toast(admin, /Video saved/);
    await admin.getByRole("radio", { name: /In the website's player/ }).check();
    await toast(admin, /plays in the website's player/);
    await admin.getByRole("button", { name: "Check the file" }).click();
    await expect(admin.getByText(/Private in Drive/)).toBeVisible();
    await admin.getByRole("button", { name: "Publish lesson" }).click();
    await toast(admin, "Lesson published.");
    await shot(admin, info, "l10-drive-stream");

    // The student needs no Google account: the website's player, fed by the Worker.
    const seen: string[] = [];
    student.on("request", (r) => seen.push(r.url()));
    await student.goto(lessonUrl("drive"));
    const video = student.locator("video[data-lesson-video]");
    await expect(video).toHaveAttribute("src", `/api/learn/video/${L.drive.id}`);
    await expect(student.locator("iframe")).toHaveCount(0);
    const calls = (await google()).calls.length;
    const r = await student.request.get(`/api/learn/video/${L.drive.id}`, { headers: { Range: "bytes=0-99" } });
    expect(r.status()).toBe(206);
    expect(r.headers()["content-range"]).toMatch(/^bytes 0-99\/\d+$/);
    expect(r.headers()["cache-control"]).toContain("no-store");
    expect((await r.body()).length).toBe(100);
    expect((await google()).calls.slice(calls).some((c) => c.fileId === fileId && c.media && c.range === "bytes=0-99")).toBe(true);
    await student.getByRole("button", { name: "Play", exact: true }).first().click();
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime), { timeout: 20_000 }).toBeGreaterThan(0.3);
    expect(seen.filter((u) => /google/.test(new URL(u).hostname))).toEqual([]);

    // Drive refuses the file (daily download limit): the student gets a clear error, the owner the reason.
    await admin.fill("#drive-link", quota);
    await admin.getByRole("button", { name: "Save video" }).click();
    await toast(admin, /Video saved/);
    expect((await student.request.get(`/api/learn/video/${L.drive.id}`, { headers: { Range: "bytes=0-" } })).status()).toBe(503);
    await admin.reload();
    await expect(admin.getByText(/download limit for this file was reached/)).toBeVisible();

    // A file shared with anyone who has the link is flagged.
    await admin.fill("#drive-link", shared);
    await admin.getByRole("button", { name: "Save video" }).click();
    await toast(admin, /Video saved/);
    await admin.getByRole("button", { name: "Check the file" }).click();
    await expect(admin.getByText(/Anyone with the link can open this file in Drive/)).toBeVisible();

    // Leave Drive disconnected, as the other tests expect.
    await open("/admin/drive");
    await confirmAction(admin, /Disconnect/, "Disconnect");
    await toast(admin, "Disconnected.");
    expect((await student.request.get(`/api/learn/video/${L.drive.id}`)).status()).toBe(503);
  });

  test("the owner follows progress, quiz results and engagement", async ({}, info) => {
    await open(`/admin/courses/${courseId}?tab=students`);
    const row = admin.getByRole("row").filter({ has: admin.getByRole("link", { name: `Learner ${tag}` }) });
    await expect(row).toBeVisible();
    await expect(row.getByText("100%").first()).toBeVisible();
    await expect(admin.getByRole("heading", { name: "Quiz performance" })).toBeVisible();
    await expect(admin.getByRole("heading", { name: "Lesson engagement" })).toBeVisible();
    await expect(admin.getByRole("heading", { name: "Module completion" })).toBeVisible();
    await shot(admin, info, "l11-course-progress");
  });

  test("access ends on its expiry date, reopens, grows by a module and is revoked", async () => {
    await open(`/admin/students/${studentId}`);
    // Nothing on the page may push it wider than a phone screen.
    expect(await admin.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
    await admin.locator('input[name="expires_on"]').first().fill(day(-1));
    await admin.getByRole("button", { name: "Save access" }).click();
    await toast(admin, "Access saved.");
    expect((await student.goto(`/learn/${courseSlug}`))?.status()).toBe(404);
    expect((await student.request.get(`/api/learn/video/${L.video.id}`)).status()).toBe(404);

    await admin.getByRole("button", { name: "Remove end date" }).click();
    await expect(admin.locator('input[name="expires_on"]').first()).toHaveValue("");
    await admin.getByRole("checkbox", { name: new RegExp(moduleTitle(2)) }).check();
    await admin.getByRole("button", { name: "Save access" }).click();
    await toast(admin, "Access saved.");
    await student.goto(lessonUrl("locked"));
    await expect(student.getByText(secret())).toBeVisible();
    expect((await student.request.get(`/api/learn/file/${lockedFile}`)).status()).toBe(200);

    await confirmAction(admin, "Revoke access", "Revoke access");
    await toast(admin, "Access revoked.");
    expect((await student.goto(`/learn/${courseSlug}`))?.status()).toBe(404);
    expect((await student.goto(lessonUrl("video")))?.status()).toBe(404);
    expect((await student.request.get(`/api/learn/video/${L.video.id}`)).status()).toBe(404);
    expect((await student.request.get(captionUrl)).status()).toBe(404);
    expect((await student.request.get(`/api/learn/file/${dataFile}`)).status()).toBe(404);
    expect((await student.request.get(`/api/learn/file/${solutionFile}`)).status()).toBe(404);
    expect((await send("/api/learn/progress", { lessonId: L.video.id, positionSeconds: 3 })).status()).toBe(404);
    expect((await send("/api/learn/quiz", { lessonId: L.quiz.id, answers: {} })).status()).toBe(404);
    expect((await send("/api/learn/notes", { lessonId: L.video.id, body: "after revoke" }, "PUT")).status()).toBe(404);
  });
});
