import { expect, test } from "@playwright/test";
import { brokenImages, PAGES } from "./helpers";

// For human RTL review only (not visual-regression baselines). Override the folder with E2E_SCREENS_DIR.
const DIR = process.env.E2E_SCREENS_DIR ?? "test-results/screens"; // set E2E_SCREENS_DIR to keep them elsewhere

for (const path of PAGES) {
  test(`screenshot ${path}`, async ({ page }, info) => {
    await page.goto(path, { waitUntil: "load" });
    await brokenImages(page);
    const name = path === "/" ? "home" : path.slice(1);
    const file = `${DIR}/${info.project.name}-${name}.png`;
    await page.screenshot({ path: file, fullPage: true, animations: "disabled" });
    expect(file).toContain(name);
  });
}
