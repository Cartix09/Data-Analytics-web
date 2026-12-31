import { defineConfig, devices } from "@playwright/test";

/**
 * The platform tests, run by scripts/e2e-worker.mjs against the built Worker
 * in workerd with a throwaway database and a mock email API. Projects run one
 * after another (they share the server); each uses its own synthetic data
 * and its own client address so rate limits do not interfere.
 */
const projects = [
  { name: "chromium-desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } }, ip: "203.0.113.10" },
  { name: "webkit-desktop", use: { ...devices["Desktop Safari"], viewport: { width: 1280, height: 800 } }, ip: "203.0.113.11" },
  { name: "webkit-iphone", use: { ...devices["iPhone 13"] }, ip: "203.0.113.12" },
  { name: "chromium-android", use: { ...devices["Pixel 7"] }, ip: "203.0.113.13" },
  { name: "webkit-ipad", use: { ...devices["iPad (gen 7)"] }, ip: "203.0.113.14" },
];

const restart = process.env.E2E_PHASE === "restart";

export default defineConfig({
  testDir: "./e2e/worker",
  // Separate folders per phase, so phase 2 does not wipe phase 1's screenshots and report.
  outputDir: restart ? "test-results/worker-restart" : "test-results/worker",
  timeout: 120_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"], ["html", { open: "never", outputFolder: restart ? "playwright-report/worker-restart" : "playwright-report/worker" }]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:8799",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: projects.map(({ name, use, ip }) => ({
    name,
    // Phase 2 (after the Worker restarts) runs once.
    grep: restart ? /@restart/ : undefined,
    grepInvert: restart ? undefined : /@restart/,
    use: { ...use, extraHTTPHeaders: { "cf-connecting-ip": ip } },
  })),
});
