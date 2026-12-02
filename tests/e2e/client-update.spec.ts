import { expect, test } from "@playwright/test";

// The client's update of 2026-12-02 (update.md parts 5 and 6), in a real browser.

test("/: a service tile opens its window; its button leads to the prefilled form; Escape returns the focus to the tile", async ({ page }) => {
  await page.goto("/");
  const section = page.locator("section", { has: page.locator("#trip-services-title") });
  const tile = section.getByRole("button", { name: "טיסות" });
  await tile.scrollIntoViewIfNeeded();
  await tile.click();
  const dialog = page.locator("dialog[open]");
  await expect(dialog.getByRole("heading", { level: 3, name: "טיסות שמותאמות בדיוק לקצב שלכם" })).toBeVisible();
  await expect(dialog).toContainText("אנחנו מאתרים עבורכם את מסלולי הטיסה הנוחים והמשתלמים ביותר");
  const action = dialog.getByRole("link", { name: "בקשו הצעה מותאמת" });
  await expect(action).toBeVisible();
  const href = new URL((await action.getAttribute("href")) ?? "", "http://x.test");
  expect(href.pathname).toBe("/contact");
  expect(href.searchParams.get("topic")).toBe("טיסות");
  await expect(dialog.locator('a[href^="https://wa.me/"]')).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog[open]")).toHaveCount(0);
  await expect(tile).toBeFocused();
  // The two tiles without a window are still links to the form.
  await expect(section.getByRole("link", { name: "חופשות סקי" })).toHaveAttribute("href", /^\/contact\?/);
});

test("/: the service window's button opens the contact form with the topic filled", async ({ page }) => {
  await page.goto("/#service-hotels");
  const dialog = page.locator("dialog[open]");
  await expect(dialog.getByRole("heading", { level: 3 })).toHaveText("לינה שנבחרה בקפידה — בדיוק במיקום הנכון");
  await dialog.getByRole("link", { name: "בקשו הצעה מותאמת" }).click();
  await expect(page).toHaveURL(/\/contact\?/);
  expect(new URL(page.url()).searchParams.get("topic")).toBe("מלונות");
  await expect(page.getByRole("heading", { level: 1, name: "צור קשר" })).toBeVisible();
});

test("/cruises: every city opens WhatsApp in a new tab with its own message; the routes show their text under the photo", async ({ page }) => {
  await page.goto("/cruises");
  const cities = page.locator("section", { has: page.locator("#abroad-title") }).locator("ul a");
  await expect(cities).toHaveCount(8);
  const expected = ["ברצלונה", "רומא", "מיאמי", "סינגפור", "ונקובר", "אתונה", "אורלנדו", "סיאטל"];
  for (const [index, city] of expected.entries()) {
    const link = cities.nth(index);
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", "noopener noreferrer");
    const url = new URL((await link.getAttribute("href")) ?? "");
    expect(url.origin + url.pathname).toMatch(/^https:\/\/wa\.me\/972\d{8,9}$/);
    expect(url.searchParams.get("text")).toBe(`היי, נהיה ב${city} ונשמח לבדוק שילוב של קרוז בטיול`);
  }

  const routes = page.locator("section", { has: page.locator("#routes-title") }).locator("ul > li > article");
  await expect(routes).toHaveCount(4);
  for (let index = 0; index < 4; index += 1) {
    const card = routes.nth(index);
    await card.scrollIntoViewIfNeeded();
    const photo = await card.locator("img").boundingBox();
    const text = await card.locator(":scope > p").boundingBox();
    const title = await card.locator("h3").boundingBox();
    expect(photo && text && title).toBeTruthy();
    expect(text!.y, "the description starts under the photo").toBeGreaterThanOrEqual(photo!.y + photo!.height - 1);
    expect(title!.y + title!.height, "the title sits on the photo").toBeLessThanOrEqual(photo!.y + photo!.height + 1);
    // One target: a click on the text under the photo follows the card's link too.
    await expect(card.locator("h3 a")).toHaveAttribute("href", /^\/contact\?/);
  }

  const lines = page.locator("section", { has: page.locator("#companies-title") }).locator("ul > li");
  await expect(lines).toHaveCount(8);
  await expect(lines.first().locator(":scope > p")).toContainText("ענקית הקרוזים המשפחתיים והאקשן");
  // The cards of one row share its height.
  const boxes = await lines.evaluateAll((items) => items.map((li) => { const r = li.getBoundingClientRect(); return { top: Math.round(r.top), height: Math.round(r.height) }; }));
  for (const box of boxes) {
    const row = boxes.filter((other) => other.top === box.top);
    expect(new Set(row.map((other) => other.height)).size, "one height per row").toBe(1);
  }
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth }));
  expect(scrollWidth, "no horizontal overflow").toBeLessThanOrEqual(innerWidth);
});
