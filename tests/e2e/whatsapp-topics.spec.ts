import { expect, test } from "@playwright/test";
import { plain, waText } from "./helpers";

test.describe("WhatsApp buttons carry their topic", () => {
  test("/vacations: a category dialog's call to action names the category", async ({ page }) => {
    await page.goto("/vacations");
    const tile = page.locator('button[aria-haspopup="dialog"]').first();
    await expect(tile).toBeVisible();
    const title = ((await tile.innerText()) || "").trim();
    expect(title.length).toBeGreaterThan(0);
    await tile.click();

    const dialog = page.locator("dialog[open]");
    await expect(dialog).toBeVisible();
    const cta = dialog.getByRole("link", { name: `דברו איתנו על ${title}` });
    await expect(cta).toBeVisible();
    const href = (await cta.getAttribute("href")) ?? "";
    expect(href).toMatch(/^https:\/\/wa\.me\/\d+\?text=/);
    expect(waText(href)).toContain(`נושא: ${title}`);

    // Every destination card inside names its own destination.
    // updated 2026-12-01: E5b - the grid shows photo cards; a card opens its details (the article) inside the dialog.
    await dialog.locator("ul > li > button[data-item]").first().click();
    const cards = dialog.locator("article");
    await expect(cards.first()).toBeVisible();
    const first = cards.first();
    const cardTitle = plain(await first.getByRole("heading").first().innerText());
    const cardLink = first.getByRole("link", { name: /בוואטסאפ/ });
    expect(plain(waText((await cardLink.getAttribute("href")) ?? ""))).toContain(`יעד: ${cardTitle}`);
  });

  test("/cruises: a cruise route leads to /contact prefilled with its topic", async ({ page }) => {
    await page.goto("/cruises");
    const routes = page.locator('section[aria-labelledby="routes-title"]');
    const link = routes.locator('a[href^="/contact?"]').first();
    await expect(link).toBeVisible();
    const href = (await link.getAttribute("href")) ?? "";
    const params = new URL(href, "http://localhost").searchParams;
    const topic = params.get("topic") ?? "";
    expect(topic.length, `topic in ${href}`).toBeGreaterThan(0);
    expect(params.get("type") ?? "").toMatch(/^קרוז/);

    await link.click();
    await expect(page).toHaveURL(/\/contact\?/);
    await expect(page.getByRole("form", { name: "התאמת חופשה או קרוז" }).getByLabel("יעד או סגנון מועדף")).toHaveValue(topic);
  });

  test("/contact: every quick pill opens WhatsApp with its own topic", async ({ page }) => {
    await page.goto("/contact");
    const pills = page.getByRole("link", { name: /פנייה בוואטסאפ/ });
    const count = await pills.count();
    expect(count).toBeGreaterThanOrEqual(8);
    for (let i = 0; i < count; i++) {
      const pill = pills.nth(i);
      const topic = ((await pill.innerText()) || "").trim();
      expect(waText((await pill.getAttribute("href")) ?? ""), topic).toContain(`נושא: ${topic}`);
    }
  });
});
