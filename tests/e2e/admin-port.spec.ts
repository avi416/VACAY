import { rm } from "node:fs/promises";
import path from "node:path";
import { expect, type Page, test } from "@playwright/test";

// The ported admin end to end. playwright.config.ts starts `next dev -p 3015` with the mock login
// (ADMIN_AUTH_MOCK=1) and the local content provider; the `admin-*` projects run this file against it.
// The local provider keeps its state in `.content-dev/` (git-ignored); it is wiped before the run of each project.
// The Google button is not testable with the mock: the mock login shows one "כניסת פיתוח" button instead.
// SCREENS=<dir> also saves screenshots (login, start, an open row, the bar after save).
const SCREENS = process.env.SCREENS;
const axePath = path.resolve("node_modules/axe-core/axe.min.js"); // run from the project root
const START_TITLE = "שלום! מה תרצו לעשות?";

test.describe.configure({ mode: "serial" });
test.beforeAll(async () => {
  await rm(path.resolve(".content-dev"), { recursive: true, force: true });
});

async function shot(page: Page, name: string, testInfo: { project: { use: { viewport?: { width: number } | null } } }) {
  if (SCREENS) await page.screenshot({ path: `${SCREENS}/port-${name}-${testInfo.project.use.viewport?.width ?? 0}.png`, fullPage: false });
}

async function axe(page: Page) {
  await page.addScriptTag({ path: axePath });
  const violations = await page.evaluate(async () => {
    const result = await (window as unknown as { axe: { run: (context: Document, options: object) => Promise<{ violations: { id: string; nodes: { html: string }[] }[] }> } })
      .axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"] } });
    return result.violations.map(({ id, nodes }) => ({ id, html: nodes.slice(0, 2).map((node) => node.html) }));
  });
  expect(violations).toEqual([]);
}

async function login(page: Page) {
  await page.goto("/admin/login");
  await page.getByRole("button", { name: "כניסת פיתוח" }).click();
  await expect(page.getByRole("heading", { level: 1, name: START_TITLE })).toBeVisible({ timeout: 60_000 });
}

test("without a session /admin leads to the login page, which offers the dev sign-in", async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);
  await expect(page.getByRole("heading", { level: 1, name: "ניהול האתר" })).toBeVisible();
  await expect(page.getByText("כניסת פיתוח מקומית, בלי חשבון.")).toBeVisible();
  await expect(page.getByRole("button", { name: "כניסת פיתוח" })).toBeVisible();
  await shot(page, "login", testInfo);
  await axe(page);
});

test("mock login -> start screen with the areas, axe clean", async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  await login(page);
  await expect(page.getByRole("button", { name: /חופשות בארץ ובעולם/ })).toBeVisible();
  await shot(page, "start", testInfo);
  await axe(page);
});

// Search a known sentence, jump to its field, append `suffix`, save, publish; asserts every status line on the way.
async function searchEditPublish(page: Page, suffix: string, testInfo?: Parameters<typeof shot>[2]) {
  await page.getByLabel("רוצים לשנות משפט שראיתם באתר?").fill("צ׳כיה · פראג");
  await page.locator('form[role="search"] li button').filter({ hasText: "חופשות" }).first().click();
  await expect(page.getByRole("heading", { level: 1, name: "חופשות בארץ ובעולם" })).toBeVisible();
  await expect(page.getByText("השדה שחיפשתם מסומן.")).toBeVisible();
  // The search opens the row, the item and the Drill level step by step, then focuses the field.
  const field = page.locator("input:focus, textarea:focus");
  await expect(field).toHaveValue(/צ׳כיה · פראג/, { timeout: 15_000 });
  await field.fill(`${await field.inputValue()}${suffix}`);
  const status = page.locator("p[aria-live]").last();
  await expect(status).toHaveText("יש שינויים שעוד לא נשמרו");
  if (testInfo) await shot(page, "row", testInfo);

  await page.getByRole("button", { name: "שמירה בלי לפרסם" }).click();
  await expect(status).toHaveText("יש שינויים שמורים שעוד לא פורסמו באתר", { timeout: 30_000 });
  if (testInfo) await shot(page, "bar-saved", testInfo);

  await page.getByRole("button", { name: "פרסום באתר" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "לפרסם את השינויים?" })).toBeVisible();
  await dialog.getByRole("button", { name: "פרסום באתר" }).click();
  await expect(status).toHaveText(/^האתר מעודכן\. פורסם לאחרונה ב־\d/, { timeout: 30_000 });
  await expect(page.getByText("פורסם! השינויים כבר מופיעים באתר.")).toBeVisible();
}

test("search -> jump to the field -> edit -> save -> publish -> status line", async ({ page }, testInfo) => {
  test.setTimeout(180_000);
  await login(page);
  await searchEditPublish(page, " (בדיקה)", testInfo);
});

test("a section's \"גרסאות קודמות\" row lists the earlier published copy, and restoring it makes a draft", async ({ page }) => {
  test.setTimeout(180_000);
  await login(page);
  // The first publish has nothing before it; the second one stores the first as an earlier copy.
  await searchEditPublish(page, " (שוב)");
  await page.getByRole("button", { name: "גרסאות קודמות" }).click();
  const restore = page.getByRole("button", { name: /^שחזור לטיוטה/ }).first();
  await expect(restore).toBeVisible({ timeout: 30_000 });
  await restore.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: /^שחזור/ }).click();
  await expect(page.locator("p[role=status]").filter({ hasText: /.+/ }).first()).toBeVisible();
  // Restoring saves the old copy as a draft; the site itself is untouched until the next publish.
  await expect(page.locator("p[aria-live]").last()).toHaveText("יש שינויים שמורים שעוד לא פורסמו באתר");
});

test("axe: several open rows and several open window groups at once give no violations", async ({ page }) => {
  test.setTimeout(180_000);
  await login(page);
  await page.getByRole("button", { name: /חופשות בארץ ובעולם/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "חופשות בארץ ובעולם" })).toBeVisible();
  await page.getByRole("button", { name: "סוגי חופשות" }).click();
  await page.getByRole("button", { name: "חופשות בארץ", exact: true }).click();
  // Several items open at once, in two lists. Each item of "סוגי החופשות" holds its window, and so its own
  // "הקבוצות בחלון" list: the same heading under every open item (landmark-unique, the E6 audit's finding).
  const items = ["vacationCategories[0]", "vacationCategories[1]", "vacationCategories[2]", "israelVacations[0]", "israelVacations[1]"];
  for (const dataPath of items) await page.locator(`button[data-path="${dataPath}"]`).click();
  // ...and a group open inside two of the windows.
  const groups = ["vacationCategories[0].dialog.groups[0]", "vacationCategories[1].dialog.groups[0]"];
  for (const dataPath of groups) await page.locator(`button[data-path="${dataPath}"]`).click();
  await expect(page.locator('button[aria-expanded="true"][data-path]')).toHaveCount(items.length + groups.length);
  expect(await page.getByRole("heading", { name: "הקבוצות בחלון" }).count()).toBeGreaterThanOrEqual(3);
  await axe(page);
});
