import { randomBytes } from "node:crypto";
import { defineConfig } from "@playwright/test";

const PORT = 3014; // public site: a production build (`next start`)
const ADMIN_PORT = 3015; // admin: `next dev` with the mock login and the local content provider
// The installed Google Chrome is used on purpose: no browser download (E4-15).
const chrome = process.env.CI ? {} : { channel: "chrome" as const }; // CI: the Playwright chromium from `playwright install`
const ADMIN_SPEC = /admin-port\.spec\.ts$/;
const reuse = Boolean(process.env.E2E_REUSE);
const adminUrl = `http://localhost:${ADMIN_PORT}`;

export default defineConfig({
  testDir: "tests/e2e",
  outputDir: "test-results/artifacts",
  retries: 0,
  fullyParallel: true,
  timeout: 45_000,
  reporter: [["list"], ["json", { outputFile: "test-results/results.json" }]],
  use: { baseURL: `http://localhost:${PORT}`, locale: "he-IL", trace: "retain-on-failure", screenshot: "only-on-failure" },
  projects: [
    { name: "mobile-390", testIgnore: ADMIN_SPEC, use: { ...chrome, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
    { name: "tablet-768", testIgnore: ADMIN_SPEC, use: { ...chrome, viewport: { width: 768, height: 1024 } } },
    { name: "desktop-1440", testIgnore: ADMIN_SPEC, use: { ...chrome, viewport: { width: 1440, height: 900 } } },
    // The admin specs share one content file (.content-dev), so the two admin projects run one after the other.
    { name: "admin-desktop-1440", testMatch: ADMIN_SPEC, use: { ...chrome, baseURL: adminUrl, viewport: { width: 1440, height: 900 } } },
    {
      name: "admin-mobile-390", testMatch: ADMIN_SPEC, dependencies: ["admin-desktop-1440"],
      use: { ...chrome, baseURL: adminUrl, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
    },
  ],
  webServer: [
    {
      command: `npm run build && npx next start -p ${PORT}`,
      url: `http://localhost:${PORT}`,
      // E2E_REUSE=1 reuses a `next start -p 3014` you already run (skips the build); the default always builds fresh.
      reuseExistingServer: reuse,
      timeout: 400_000,
    },
    {
      command: `npx next dev -p ${ADMIN_PORT}`,
      url: `${adminUrl}/admin/login`,
      reuseExistingServer: reuse,
      timeout: 400_000,
      // The session secret exists only for this run: random, never printed, never written to a file.
      env: { NODE_ENV: "development", ADMIN_AUTH_MOCK: "1", CONTENT_PROVIDER: "local", ADMIN_SESSION_SECRET: randomBytes(32).toString("hex") },
    },
  ],
});
