import { expect, test, type Page } from "@playwright/test";

// PR-2 U-P (P-D2): a dialog opens from the URL hash; open and close replace the hash, never add a history entry.
const ID = "vacation-ski";
const opened = (page: Page) => page.locator("dialog[open]");

async function expectSkiOpenFromHash(page: Page) {
  const dialog = opened(page);
  await expect(dialog).toBeVisible();
  await expect(dialog.locator("h3")).toBeFocused();
  expect(await page.evaluate(() => window.scrollY), "no jump to the hash").toBe(0);
}

test.describe("dialog from the URL hash", () => {
  test("/vacations#<id> opens that dialog with its heading focused; close removes the hash and focuses the tile", async ({ page }) => {
    await page.goto(`/vacations#${ID}`);
    await expectSkiOpenFromHash(page);
    await page.keyboard.press("Escape");
    await expect(opened(page)).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => window.location.hash)).toBe("");
    expect(new URL(page.url()).pathname).toBe("/vacations");
    await expect(page.getByRole("button", { name: /חופשות סקי/ })).toBeFocused();
  });

  test("hashchange opens the dialog; a click sets the hash; an unknown hash opens nothing and throws nothing", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto("/vacations#not-a-dialog");
    await expect(page.locator("h1")).toBeVisible();
    await page.evaluate(() => { window.location.hash = "#vacation-nope"; });
    await page.evaluate(() => { window.location.hash = "#%E0%A4%A"; });
    await expect(opened(page)).toHaveCount(0);

    await page.evaluate((id) => { window.location.hash = `#${id}`; }, ID);
    await expect(opened(page)).toBeVisible();
    await expect(opened(page).locator("h3")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(opened(page)).toHaveCount(0);

    const trigger = page.getByRole("button", { name: /חופשות סקי/ });
    await trigger.click();
    await expect(opened(page)).toBeVisible();
    await expect.poll(() => page.evaluate(() => window.location.hash)).toBe(`#${ID}`);
    expect(errors).toEqual([]);
  });

  test("/cruises#<id> opens the cruise dialog", async ({ page }) => {
    await page.goto("/cruises#cruise-kids");
    await expect(opened(page)).toBeVisible();
    await expect(opened(page).locator("h3")).toBeFocused();
  });

  test("Back after open and close does not reopen the dialog", async ({ page }) => {
    await page.goto("/");
    await page.goto("/vacations");
    const length = await page.evaluate(() => history.length);
    const trigger = page.getByRole("button", { name: /חופשות סקי/ });
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(opened(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(opened(page)).toHaveCount(0);
    expect(await page.evaluate(() => history.length), "no new history entries").toBe(length);
    await page.goBack();
    await expect.poll(() => new URL(page.url()).pathname).toBe("/");
    await expect(opened(page)).toHaveCount(0);
  });

  test.describe("reduced motion", () => {
    test.use({ reducedMotion: "reduce" });
    test("the hash-opened dialog has no transition", async ({ page }) => {
      await page.goto(`/vacations#${ID}`);
      await expectSkiOpenFromHash(page);
      expect(await opened(page).evaluate((node) => node.getAnimations().length)).toBe(0);
      expect(await opened(page).evaluate((node) => getComputedStyle(node).transform)).toBe("none");
    });
  });
});
