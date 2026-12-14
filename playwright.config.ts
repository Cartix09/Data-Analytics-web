import { defineConfig, devices } from "@playwright/test";

/**
 * Visual and behavioural checks in Chromium and WebKit at the seven target
 * viewports. WebKit here is Playwright's WebKit build: close to Safari, but
 * not a substitute for a physical iPhone.
 *
 *   pnpm dev -p 3100            (or: pnpm build && pnpm start -p 3100)
 *   pnpm test:e2e               (E2E_BASE_URL overrides http://localhost:3100)
 *
 * Portal tests need the dev server started with LEARN_DEMO=1.
 */
const VIEWPORTS = [
  { w: 1440, h: 900 },
  { w: 1280, h: 800 },
  { w: 1920, h: 1080 },
  { w: 768, h: 1024 },
  { w: 390, h: 844 },
  { w: 428, h: 926 },
  { w: 375, h: 667 },
] as const;

/** Flows (language, portal, forms) run once per engine, on desktop Chromium and a phone-sized WebKit. */
const FLOW_PROJECTS = new Set(["chromium-1440x900", "webkit-390x844"]);

const projects = (["chromium", "webkit"] as const).flatMap((browserName) =>
  VIEWPORTS.map(({ w, h }) => {
    const name = `${browserName}-${w}x${h}`;
    const phone = w < 500;
    const tablet = w === 768;
    return {
      name,
      // e2e/worker runs only through `pnpm test:worker` (it needs the Worker test harness).
      testIgnore: FLOW_PROJECTS.has(name) ? /[\\/]worker[\\/]/ : [/(flows|delivery)\.spec\.ts/, /[\\/]worker[\\/]/],
      use: {
        ...(phone && browserName === "webkit" ? devices["iPhone 13"] : {}),
        browserName,
        viewport: { width: w, height: h },
        isMobile: phone,
        hasTouch: phone || tablet,
        deviceScaleFactor: phone ? 3 : tablet ? 2 : 1,
      },
    };
  })
);

export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  // Its own report folder: the HTML reporter empties the folder it writes to,
  // and playwright-report/ also holds the Worker suite's reports.
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report/site" }]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3100",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects,
});
