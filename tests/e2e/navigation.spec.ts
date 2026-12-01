import { expect, test } from "@playwright/test";
import { NAV, openNavIfCollapsed } from "./helpers";

test.describe("navigation", () => {
  for (const item of NAV) {
    test(`nav item "${item.label}" reaches ${item.href}`, async ({ page }) => {
      // Not /legal: that page is a standalone document without the site header. Not the target page: its own link only scrolls up.
      await page.goto(item.href === "/vacations" ? "/cruises" : "/vacations");
      await openNavIfCollapsed(page);
      await page.getByRole("navigation", { name: "ניווט ראשי" }).getByRole("link", { name: item.label }).click();
      await expect(page).toHaveURL(item.href === "/" ? /\/$/ : new RegExp(`${item.href}$`));
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    });
  }

  test("/about redirects permanently to /#about", async ({ request }) => {
    const response = await request.get("/about", { maxRedirects: 0 });
    expect([301, 308]).toContain(response.status());
    expect(response.headers().location).toBe("/#about");
  });

  test("/destinations redirects permanently to /vacations#inspiration", async ({ request }) => {
    const response = await request.get("/destinations", { maxRedirects: 0 });
    expect([301, 308]).toContain(response.status());
    expect(response.headers().location).toBe("/vacations#inspiration");
  });

  test("the redirects land on the right page in the browser", async ({ page }) => {
    await page.goto("/about");
    await expect(page).toHaveURL(/\/#about$/);
    await page.goto("/destinations");
    await expect(page).toHaveURL(/\/vacations#inspiration$/);
  });

  test("an unknown URL shows the 404 page with its heading", async ({ page }) => {
    const response = await page.goto("/no-such-page-e2e");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1, name: "העמוד הזה לא נמצא." })).toBeVisible();
  });
});
