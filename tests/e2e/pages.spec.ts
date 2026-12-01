import { expect, test } from "@playwright/test";
import { brokenImages, PAGES, watchProblems } from "./helpers";

test.describe("every public page", () => {
  for (const path of [...PAGES, "/legal"]) {
    test(`${path}: structure, no overflow, no console or CSP errors, images loaded`, async ({ page }) => {
      const problems = watchProblems(page);
      const response = await page.goto(path, { waitUntil: "load" });
      expect(response?.status()).toBe(200);

      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
      await expect(page.locator("html")).toHaveAttribute("lang", "he");

      expect(await brokenImages(page), "images that did not load").toEqual([]);
      const { scrollWidth, innerWidth } = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth }));
      expect(scrollWidth, "horizontal overflow").toBeLessThanOrEqual(innerWidth);

      expect(problems.errors).toEqual([]);
    });
  }
});
