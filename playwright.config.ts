import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests against a running app with a seeded database (`npm run db:setup`).
 * By default Playwright starts `npm run dev` on port 3000 (or reuses a server already there);
 * set E2E_BASE_URL to test another deployment.
 */
const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3000";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 180_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: { baseURL, trace: "off", ...devices["Desktop Chrome"] },
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : { command: "npm run dev", url: baseURL, reuseExistingServer: true, timeout: 180_000 },
});
