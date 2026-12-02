import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { waText } from "./helpers";

// Client request 2026-12: organized cruises and kosher cruises, in a real browser. The texts are the proposed ones
// (pending the owner's approval). The site here is the production build with the in-code content.
const axePath = path.resolve("node_modules/axe-core/axe.min.js");

async function axe(page: Page) {
  await page.addScriptTag({ path: axePath });
  const violations = await page.evaluate(async () => {
    const result = await (window as unknown as { axe: { run: (context: Document, options: object) => Promise<{ violations: { id: string; nodes: { html: string }[] }[] }> } })
      .axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] } });
    return result.violations.map(({ id, nodes }) => ({ id, html: nodes.slice(0, 2).map((node) => node.html) }));
  });
  expect(violations).toEqual([]);
}

const STYLES = [
  ["קרוזים מאורגנים", "הפלגה בקבוצה מאורגנת: מסלול, טיסות, העברות וליווי מסודרים מראש, כדי שתוכלו פשוט ליהנות מהדרך."],
  ["קרוזים כשרים", "הפלגות עם אוכל כשר ומסגרת שמתאימה לשומרי כשרות ושבת. ספרו לנו מה חשוב לכם ונתאים את ההפלגה."],
] as const;

test("/cruises: the two new styles open a window with their text and a WhatsApp button; Escape returns the focus to the tile", async ({ page }) => {
  await page.goto("/cruises");
  const section = page.locator("section", { has: page.locator("#styles-title") });
  await expect(section.locator('button[aria-haspopup="dialog"]')).toHaveCount(8);
  await expect(page.locator("section[data-framed-hero]")).toContainText("כולל קרוזים מאורגנים וקרוזים כשרים");
  for (const [title, text] of STYLES) {
    const tile = section.getByRole("button", { name: title });
    await tile.scrollIntoViewIfNeeded();
    // The tile shows a photo that loaded.
    await expect.poll(() => tile.evaluate((button) => {
      const img = (button.closest("li, article") ?? button.parentElement)?.querySelector("img");
      return Boolean(img && img.complete && img.naturalWidth > 0);
    })).toBe(true);
    await tile.click();
    const dialog = page.locator("dialog[open]");
    await expect(dialog.getByRole("heading", { level: 3, name: title })).toBeVisible();
    await expect(dialog).toContainText(text);
    // Text only: no ship list and no seasons heading.
    await expect(dialog.locator("button[data-item]")).toHaveCount(0);
    await expect(dialog.getByRole("heading", { name: "יעדים, עונות ונמלי יציאה" })).toHaveCount(0);
    const cta = dialog.getByRole("link", { name: `דברו איתנו על ${title}` });
    await expect(cta).toBeVisible();
    expect(waText((await cta.getAttribute("href")) ?? "")).toContain(`נושא: ${title}`);
    await page.keyboard.press("Escape");
    await expect(page.locator("dialog[open]")).toHaveCount(0);
    await expect(tile).toBeFocused();
  }
});

test("/cruises: a new style's window opens from its address too", async ({ page }) => {
  await page.goto("/cruises#cruise-kosher");
  await expect(page.locator("dialog[open]").getByRole("heading", { level: 3, name: "קרוזים כשרים" })).toBeVisible();
});

test("/contact: the two new topics open WhatsApp with the topic, and the form offers both types with the cruise fields", async ({ page }) => {
  await page.goto("/contact");
  for (const topic of ["קרוז מאורגן", "קרוז כשר"]) {
    const link = page.getByRole("link", { name: new RegExp(`^${topic}`) }).first();
    await expect(link).toHaveAttribute("href", /^https:\/\/wa\.me\/972\d{8,9}\?text=/);
    expect(waText((await link.getAttribute("href")) ?? "")).toContain(`נושא: ${topic}`);
  }
  const type = page.getByLabel("מה תרצו לתכנן?");
  for (const option of ["קרוז מאורגן", "קרוז כשר"]) {
    await type.selectOption(option);
    await expect(page.getByLabel("נמל יציאה או עיר בטיול")).toBeVisible();
  }
});

test("/cruises: axe finds no problems at 390 and 1440, also with a new style's window open", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "tablet-768", "the task asks for 390 and 1440");
  await page.goto("/cruises");
  await expect(page.getByRole("heading", { level: 1, name: "עולם הקרוזים" })).toBeVisible();
  await axe(page);
  const tile = page.locator("section", { has: page.locator("#styles-title") }).getByRole("button", { name: "קרוזים כשרים" });
  await tile.scrollIntoViewIfNeeded();
  await tile.click();
  await expect(page.locator("dialog[open]").getByRole("heading", { level: 3, name: "קרוזים כשרים" })).toBeVisible();
  await axe(page);
});
