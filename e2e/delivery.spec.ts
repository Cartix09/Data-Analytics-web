import { expect, test, type APIRequestContext } from "@playwright/test";
import { setLocale } from "./helpers";

/**
 * Email delivery, confirmations, the enquiry log and the rate limit,
 * end to end against e2e/mock-services.mjs (nothing is really sent).
 * Skipped unless the mock runs and the app was started against it.
 */
const MOCK = "http://127.0.0.1:4010";
type Mail = { to: string[]; subject: string; html: string; text: string; reply_to?: string[]; idempotencyKey?: string; tags?: { name: string; value: string }[] };
type Hook = Record<string, string>;

async function messages(): Promise<{ emails: Mail[]; hooks: Hook[] }> {
  return (await fetch(`${MOCK}/__messages`)).json();
}
/**
 * With a database the enquiry is stored first and the emails go out right
 * after the response, so wait until what a test expects has arrived.
 */
async function arrived(ready: (m: { emails: Mail[]; hooks: Hook[] }) => boolean) {
  let last = await messages();
  for (let i = 0; i < 40 && !ready(last); i++) {
    await new Promise((r) => setTimeout(r, 250));
    last = await messages();
  }
  return last;
}
const ip = () => `198.51.100.${Math.floor(Math.random() * 250) + 1}`;
const unique = (tag: string) => `${tag}.${Date.now()}.${Math.floor(Math.random() * 1e6)}@example.test`;

/** True when the app stores submissions (D1): the same submission sent twice keeps one reference. */
async function storesSubmissions(request: APIRequestContext): Promise<boolean> {
  const data = { email: unique("probe"), source: "probe", submissionId: `probe-${Date.now()}-${Math.floor(Math.random() * 1e6)}` };
  const headers = { "x-forwarded-for": ip() };
  const a = await (await request.post("/api/newsletter", { headers, data })).json();
  const b = await (await request.post("/api/newsletter", { headers, data })).json();
  return Boolean(a.ref) && a.ref === b.ref;
}
let stored = false;

async function wired(request: APIRequestContext): Promise<boolean> {
  try {
    await messages();
  } catch {
    return false;
  }
  const res = await request.post("/api/newsletter", { headers: { "x-forwarded-for": ip() }, data: { email: unique("probe"), source: "probe" } });
  const json = await res.json().catch(() => ({}));
  return res.ok() && !json.dev;
}

test.describe.configure({ mode: "serial" });

test.describe("delivery", () => {
  test.beforeAll(async ({ request }) => {
    test.skip(!(await wired(request)), "mock services not running or app not started against them");
    stored = await storesSubmissions(request);
  });

  test("project enquiry: team email, confirmation and log entry", async ({ page, context, baseURL }) => {
    await context.setExtraHTTPHeaders({ "x-forwarded-for": ip() });
    await setLocale(context, baseURL!, "en");
    const email = unique("cfo");
    await page.goto("/consulting?area=reporting-automation#enquiry", { waitUntil: "networkidle" });
    await page.fill("#enquiry-name", "Leyla Mammadova");
    await page.fill("#enquiry-email", email);
    await page.fill("#enquiry-company", "Example Trading LLC");
    await page.fill("#enquiry-position", "Finance Director");
    await page.selectOption("#enquiry-size", "51-200");
    await page.selectOption("#enquiry-timeline", "1-3m");
    await page.fill("#enquiry-tools", "Excel, 1C");
    await page.fill("#enquiry-problem", "Month-end reporting takes six days of manual Excel work.\n<script>alert(1)</script>");
    await page.getByRole("button", { name: "Send enquiry" }).click();

    const status = page.getByRole("status");
    await expect(status).toContainText("Enquiry received.", { timeout: 30_000 });
    const ref = (await status.innerText()).match(/ANL-\d{6}-[A-Z0-9]{4}/)?.[0];
    expect(ref, "reference shown to the visitor").toBeTruthy();

    const { emails, hooks } = await arrived((m) => m.emails.some((e) => e.to.includes(email)) && m.hooks.some((h) => h.ref === ref));
    const team = emails.find((m) => m.to.includes("team@example.test") && m.subject.includes(ref!))!;
    expect(team, "team notification").toBeTruthy();
    expect(team.subject).toBe(`[ANLYTICS] New project enquiry: Example Trading LLC (Reporting Automation) · ${ref}`);
    expect(team.reply_to).toEqual([email]);
    // A stored enquiry keys each notification attempt (the first is 0, an admin
    // retry is the next); without a database the key is per enquiry.
    expect(team.idempotencyKey).toMatch(new RegExp(`^${ref}:team(:0)?$`));
    expect(team.tags?.[0]).toEqual({ name: "type", value: "enquiry" });
    for (const part of ["Leyla Mammadova, Finance Director", "Example Trading LLC", "51 to 200 employees", "Within 1 to 3 months", "Excel, 1C", "Business problem", "/consulting"]) {
      expect(team.html).toContain(part);
    }
    expect(team.html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(team.html).not.toContain("<script>alert(1)");
    expect(team.text).toContain("Month-end reporting takes six days");

    const confirmation = emails.find((m) => m.to.includes(email))!;
    expect(confirmation, "confirmation to the visitor").toBeTruthy();
    expect(confirmation.subject).toBe(`We received your enquiry · ${ref}`);
    expect(confirmation.html).toContain("We have received your project enquiry about Reporting Automation.");
    expect(confirmation.reply_to).toEqual(["team@example.test"]);

    const row = hooks.find((h) => h.ref === ref)!;
    expect(row, "enquiry log entry").toBeTruthy();
    expect(row).toMatchObject({ kind: "enquiry", status: "New", name: "Leyla Mammadova", email, company: "Example Trading LLC", position: "Finance Director", service: "Reporting Automation", locale: "en", page: "/consulting" });
  });

  test("corporate training enquiry in Azerbaijani gets an Azerbaijani confirmation", async ({ request }) => {
    const email = unique("hr");
    const res = await request.post("/api/enquiry", {
      headers: { "x-forwarded-for": ip() },
      data: { name: "Rəşad Əliyev", email, company: "Nümunə Bank ASC", position: "HR direktoru", area: "corporate-training", problem: "Maliyyə komandamız üçün Power BI təlimi lazımdır.", locale: "az", page: "/corporate-training" },
    });
    expect(res.ok()).toBeTruthy();
    const { ref } = await res.json();
    const { emails, hooks } = await arrived((m) => m.emails.some((e) => e.to.includes(email)) && m.hooks.some((h) => h.ref === ref));
    const team = emails.find((m) => m.subject.includes(ref))!;
    expect(team.subject).toBe(`[ANLYTICS] New corporate training enquiry: Nümunə Bank ASC (Corporate Training) · ${ref}`);
    expect(team.html).toContain("Azerbaijani");
    const confirmation = emails.find((m) => m.to.includes(email))!;
    expect(confirmation.subject).toBe(`Təlim müraciətinizi aldıq · ${ref}`);
    expect(confirmation.html).toContain("Korporativ təlim üzrə müraciətinizi aldıq.");
    expect(confirmation.html).toContain('lang="az"');
    expect(hooks.find((h) => h.ref === ref)?.kind).toBe("training");
  });

  test("every form type has its own subject line", async ({ request }) => {
    const headers = { "x-forwarded-for": ip() };
    const cases: [string, Record<string, unknown>, RegExp][] = [
      ["/api/contact", { intent: "course", name: "Kamran", email: unique("c"), message: "Which course should I start with?" }, /^\[ANLYTICS\] New message \(Course question\) from Kamran · ANL-/],
      ["/api/applications", { courseSlug: "power-bi-pl-300", name: "Aysel", email: unique("a"), phone: "+994 50 000 00 00", experience: "basic", format: "live", message: "I want to pass PL-300 this year." }, /^\[ANLYTICS\] Course application: .+ \(Aysel\) · ANL-/],
      // A course that is not open yet takes waiting-list sign-ups (decided by the server, not the form).
      ["/api/applications", { courseSlug: "sql-for-analysts", name: "Nigar", email: unique("w"), experience: "new", format: "unsure" }, /^\[ANLYTICS\] Course waitlist: .+ \(Nigar\) · ANL-/],
      ["/api/availability", { name: "Elvin", email: unique("s"), availability: ["Mon 19:00", "Wed 19:00"] }, /^\[ANLYTICS\] Student availability: Elvin · ANL-/],
      ["/api/newsletter", { email: unique("n"), source: "resources" }, /^\[ANLYTICS\] Newsletter sign-up: .+ · ANL-/],
    ];
    for (const [path, data, subject] of cases) {
      const res = await request.post(path, { headers, data });
      expect(res.ok(), path).toBeTruthy();
      const { ref } = await res.json();
      const team = (await arrived((m) => m.emails.some((e) => e.subject.includes(ref)))).emails.find((m) => m.subject.includes(ref));
      expect(team?.subject, path).toMatch(subject);
    }
  });

  test("not delivered means not reported as delivered", async ({ page, context, baseURL }) => {
    await context.setExtraHTTPHeaders({ "x-forwarded-for": ip() });
    await setLocale(context, baseURL!, "en");
    await page.goto("/contact", { waitUntil: "networkidle" });
    await page.fill("#contact-enq-name", "Test Person");
    await page.fill("#contact-enq-email", unique("fail"));
    await page.fill("#contact-enq-company", "FAILTEST Ltd");
    await page.fill("#contact-enq-position", "Owner");
    await page.selectOption("#contact-enq-area", "bi-dashboards");
    await page.fill("#contact-enq-problem", "This submission is meant to fail in the mock.");
    await page.getByRole("button", { name: "Send enquiry" }).click();
    if (stored) {
      // Stored in the database: the visitor is told it was received (not that
      // anyone was emailed), and the failed notification is recorded for the
      // team, who see an "Email failed" badge in the admin and can follow up.
      await expect(page.getByText("Enquiry received.")).toBeVisible({ timeout: 30_000 });
      const ref = (await page.getByRole("status").innerText()).match(/ANL-\d{6}-[A-Z0-9]{4}/)?.[0];
      expect(ref).toBeTruthy();
      await page.waitForTimeout(2_000);
      expect((await messages()).emails.some((m) => m.subject.includes(ref!)), "no email reported as sent").toBe(false);
      return;
    }
    const alert = page.locator("form [role=alert]");
    await expect(alert).toContainText("your message was not sent");
    await expect(alert.getByRole("link")).toBeVisible();
    await expect(page.getByText("Enquiry received.")).toHaveCount(0);
  });

  test("rate limit applies across requests", async ({ request }) => {
    const headers = { "x-forwarded-for": ip() };
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) {
      const res = await request.post("/api/contact", { headers, data: { intent: "other", name: "Bot", email: "x", message: "" } });
      statuses.push(res.status());
    }
    expect(statuses.slice(0, 5).every((s) => s === 400)).toBeTruthy();
    expect(statuses[5]).toBe(429);
    // The stored keys are hashed: checked against D1 in e2e/worker/platform.spec.ts.
  });

  test("honeypot submissions are dropped silently", async ({ request }) => {
    const email = unique("bot");
    const res = await request.post("/api/enquiry", {
      headers: { "x-forwarded-for": ip() },
      data: { name: "Bot", email, company: "Spam", position: "Bot", area: "unsure", problem: "Buy cheap followers now", website: "http://spam.example" },
    });
    expect((await res.json()).ok).toBe(true);
    await new Promise((r) => setTimeout(r, 2_000)); // anything sent after the response would have arrived by now
    const { emails, hooks } = await messages();
    expect(emails.some((m) => m.to.includes(email) || m.html.includes(email))).toBe(false);
    expect(hooks.some((h) => h.email === email)).toBe(false);
  });
});
