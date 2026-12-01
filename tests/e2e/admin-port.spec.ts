import path from "node:path";
import { expect, type Page, test } from "@playwright/test";

// P-D7 + U-M (2026-12-01): the ported admin end to end, against a dev server with the mock admin and the local provider:
//   NODE_ENV=development ADMIN_AUTH_MOCK=1 ADMIN_SESSION_SECRET=<32 random bytes> CONTENT_PROVIDER=local npx next dev -p 3015
// and ADMIN_PORT_URL=http://localhost:3015 (the spec skips without it, so the default `next start` run is unaffected).
// login -> start screen -> search a known sentence -> jump -> edit -> save -> publish -> status line; axe on the start
// screen and on one area. SCREENS=<dir> also saves the screenshots (login, start, an open row, the bar after save).
const BASE = process.env.ADMIN_PORT_URL;
const SCREENS = process.env.SCREENS;
const axePath = path.resolve("node_modules/axe-core/axe.min.js"); // run from the project root

test.skip(!BASE, "needs ADMIN_PORT_URL (a dev server with ADMIN_AUTH_MOCK=1)");
test.describe.configure({ mode: "serial" });

async function shot(page: Page, name: string, testInfo: { project: { use: { viewport?: { width: number } | null } } }) {
  if (SCREENS) await page.screenshot({ path: `${SCREENS}/port-${name}-${testInfo.project.use.viewport?.width ?? 0}.png`, fullPage: false });
}

async function axe(page: Page) {
  await page.addScriptTag({ path: axePath });
  const violations = await page.evaluate(async () => {
    const result = await (window as unknown as { axe: { run: (context: Document, options: object) => Promise<{ violations: { id: string; nodes: { html: string }[] }[] }> } })
      .axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } });
    return result.violations.map(({ id, nodes }) => ({ id, html: nodes.slice(0, 2).map((node) => node.html) }));
  });
  expect(violations).toEqual([]);
}

test("login -> search -> edit -> save -> publish, with axe on the start screen and an area", async ({ page }, testInfo) => {
  test.setTimeout(180_000);
  await page.goto(`${BASE}/admin/login`);
  await expect(page.getByRole("heading", { level: 1, name: "ניהול האתר" })).toBeVisible();
  await shot(page, "login", testInfo);
  await page.getByLabel("אימייל").fill("owner@example.com");
  await page.getByLabel("סיסמה").fill("mock-password");
  await page.getByRole("button", { name: "כניסה לניהול" }).click();

  await expect(page.getByRole("heading", { level: 1, name: "שלום! מה תרצו לעשות?" })).toBeVisible({ timeout: 60_000 });
  await expect(page.getByRole("button", { name: /חופשות בארץ ובעולם/ })).toBeVisible();
  await shot(page, "start", testInfo);
  await axe(page);

  await page.getByLabel("רוצים לשנות משפט שראיתם באתר?").fill("צ׳כיה · פראג");
  await page.locator('form[role="search"] li button').filter({ hasText: "חופשות" }).first().click();
  await expect(page.getByRole("heading", { level: 1, name: "חופשות בארץ ובעולם" })).toBeVisible();
  await expect(page.getByText("השדה שחיפשתם מסומן.")).toBeVisible();
  // The search opens the row, the item and the Drill level step by step, then focuses the field.
  const field = page.locator("input:focus, textarea:focus");
  await expect(field).toHaveValue(/צ׳כיה · פראג/, { timeout: 15_000 });
  await field.fill(`${await field.inputValue()} (בדיקה)`);
  const status = page.locator("p[aria-live]").last();
  await expect(status).toHaveText("יש שינויים שעוד לא נשמרו");
  await shot(page, "row", testInfo);
  await axe(page);

  await page.getByRole("button", { name: "שמירה בלי לפרסם" }).click();
  await expect(status).toHaveText("יש שינויים שמורים שעוד לא פורסמו באתר", { timeout: 30_000 });
  await shot(page, "bar-saved", testInfo);

  await page.getByRole("button", { name: "פרסום באתר" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "לפרסם את השינויים?" })).toBeVisible();
  await dialog.getByRole("button", { name: "פרסום באתר" }).click();
  await expect(status).toHaveText(/^האתר מעודכן\. פורסם לאחרונה ב־\d/, { timeout: 30_000 });
  await expect(page.getByText("פורסם! השינויים כבר מופיעים באתר.")).toBeVisible();
});
