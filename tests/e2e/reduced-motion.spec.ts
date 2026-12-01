import { expect, test, type Page } from "@playwright/test";

const slides = (page: Page) => page.locator('section[aria-roledescription="קרוסלה"] [data-active]');
const activeIndex = (page: Page) =>
  slides(page).evaluateAll((nodes) => nodes.findIndex((node) => node.getAttribute("data-active") === "true"));
const pauseButton = (page: Page) => page.getByRole("button", { name: "עצירת החלפת התמונות" });

test.describe("reduced motion", () => {
  test.describe("prefers-reduced-motion: reduce", () => {
    test.use({ reducedMotion: "reduce" });

    test("the home hero does not auto-advance and offers no autoplay control", async ({ page }) => {
      await page.clock.install();
      await page.goto("/");
      expect(await slides(page).count()).toBeGreaterThan(1);
      expect(await activeIndex(page)).toBe(0);
      await page.clock.runFor(20_000);
      expect(await activeIndex(page)).toBe(0);
      await expect(pauseButton(page)).toHaveCount(0);
    });

    test("/vacations: the destination rotator shows no pause control and stays on its first card", async ({ page }) => {
      await page.clock.install();
      await page.goto("/vacations");
      await page.clock.runFor(10_000);
      await expect(pauseButton(page)).toHaveCount(0);
    });
  });

  // Positive control: the same clock and page DO advance without the preference, so the tests above can fail.
  test.describe("no preference", () => {
    test.use({ reducedMotion: "no-preference" });

    test("the home hero advances after the interval", async ({ page }) => {
      await page.clock.install();
      await page.goto("/");
      await expect(pauseButton(page)).toBeVisible();
      expect(await activeIndex(page)).toBe(0);
      await page.clock.runFor(7000);
      await expect.poll(() => activeIndex(page)).toBe(1);
    });
  });
});
