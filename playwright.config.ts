import { defineConfig } from "@playwright/test";

const PORT = 3014;
// The installed Google Chrome is used on purpose: no browser download (E4-15).
const chrome = process.env.CI ? {} : { channel: "chrome" as const }; // CI: the Playwright chromium from `playwright install`

export default defineConfig({
  testDir: "tests/e2e",
  outputDir: "test-results/artifacts",
  retries: 0,
  fullyParallel: true,
  timeout: 45_000,
  reporter: [["list"], ["json", { outputFile: "test-results/results.json" }]],
  use: { baseURL: `http://localhost:${PORT}`, locale: "he-IL", trace: "retain-on-failure", screenshot: "only-on-failure" },
  projects: [
    { name: "mobile-390", use: { ...chrome, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
    { name: "tablet-768", use: { ...chrome, viewport: { width: 768, height: 1024 } } },
    { name: "desktop-1440", use: { ...chrome, viewport: { width: 1440, height: 900 } } },
  ],
  webServer: {
    command: `npm run build && npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    // E2E_REUSE=1 reuses a `next start -p 3014` you already run (skips the build); the default always builds fresh.
    reuseExistingServer: Boolean(process.env.E2E_REUSE),
    timeout: 400_000,
  },
});
