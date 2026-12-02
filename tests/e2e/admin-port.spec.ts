import { rm } from "node:fs/promises";
import path from "node:path";
import { expect, type Page, test } from "@playwright/test";

// The ported admin end to end. playwright.config.ts starts `next dev -p 3015` with the mock login
// (ADMIN_AUTH_MOCK=1) and the local content provider; the `admin-*` projects run this file against it.
// The local provider keeps its state in `.content-dev/` (git-ignored); it is wiped before the run of each project.
// The Google button is not testable with the mock: the mock login shows one "כניסת פיתוח" button instead.
// SCREENS=<dir> also saves screenshots (login, start, an open row, the bar after save).
// updated 2026-12-02 (the WordPress-like layout): the start screen is the dashboard ("לוח בקרה"), the areas are links in
// the side menu (a drawer on phones) and in "עריכה מהירה", and the status line is in the "פרסום" box (a fixed bar under 80rem).
const SCREENS = process.env.SCREENS;
const axePath = path.resolve("node_modules/axe-core/axe.min.js"); // run from the project root
const START_TITLE = "לוח בקרה";
const STATUS = "p[data-save-status]";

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
  await expect(page.locator("main").getByRole("link", { name: /חופשות בארץ ובעולם/ })).toBeVisible();
  for (const title of ["מצב האתר", "עריכה מהירה", "חיפוש מהיר", "פעילות אחרונה", "קישורים"]) {
    await expect(page.getByRole("region", { name: title })).toBeVisible();
  }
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
  const status = page.locator(STATUS);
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
  await expect(page.locator(STATUS)).toHaveText("יש שינויים שמורים שעוד לא פורסמו באתר");
});

test("axe: several open rows and several open window groups at once give no violations", async ({ page }) => {
  test.setTimeout(180_000);
  await login(page);
  await page.locator("main").getByRole("link", { name: /חופשות בארץ ובעולם/ }).click();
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

// ---- 2026-12-02: the WordPress-like layout ----
const isPhone = (testInfo: { project: { use: { viewport?: { width: number } | null } } }) => (testInfo.project.use.viewport?.width ?? 0) < 768;
const noSideScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
const menuButton = (page: Page) => page.getByRole("button", { name: "תפריט", exact: true });

test("desktop: the side menu moves between the views, marks the current one, keeps the view in the URL hash and folds to icons", async ({ page }, testInfo) => {
  test.skip(isPhone(testInfo), "phones use the drawer");
  test.setTimeout(120_000);
  await login(page);
  const nav = page.getByRole("navigation", { name: "ניווט ניהול" });
  await expect(nav.getByRole("link")).toHaveText(["לוח בקרה", "עמוד הבית", "חופשות בארץ ובעולם", "קרוזים", "צור קשר", "תמונות", "פרטי העסק", "גרסאות קודמות"]);
  await expect(nav.locator('[aria-current="page"]')).toHaveText("לוח בקרה");
  await expect(menuButton(page)).toBeHidden();

  await nav.getByRole("link", { name: "קרוזים" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "קרוזים" })).toBeVisible();
  await expect(page).toHaveURL(/\/admin#cruises$/);
  await expect(nav.locator('[aria-current="page"]')).toHaveText("קרוזים");
  await nav.getByRole("link", { name: "גרסאות קודמות" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "גרסאות קודמות" })).toBeVisible();
  await expect(page).toHaveURL(/\/admin#history$/);

  // The browser's back button returns to the earlier views.
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1, name: "קרוזים" })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1, name: START_TITLE })).toBeVisible();
  // A link with a hash opens its view directly.
  await page.goto("/admin#business");
  await expect(page.getByRole("heading", { level: 1, name: "פרטי העסק" })).toBeVisible({ timeout: 60_000 });

  // The keyboard reaches the links, with a visible focus ring.
  const link = nav.getByRole("link", { name: "תמונות" });
  await link.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1, name: "תמונות" })).toBeVisible();

  // "כיווץ תפריט": icons only; every link keeps its name.
  const fold = page.getByRole("button", { name: "כיווץ תפריט" });
  await expect(fold).toHaveAttribute("aria-expanded", "true");
  const wide = (await nav.boundingBox())!.width;
  await fold.click();
  await expect(page.getByRole("button", { name: "הרחבת תפריט" })).toHaveAttribute("aria-expanded", "false");
  expect((await nav.boundingBox())!.width).toBeLessThan(wide / 2);
  await expect(nav.getByRole("link", { name: "קרוזים" })).toHaveAttribute("title", "קרוזים");
  expect(await noSideScroll(page)).toBe(true);
});

test("phone: the menu button opens the drawer; Esc and the dark area close it and focus returns to the button", async ({ page }, testInfo) => {
  test.skip(!isPhone(testInfo), "the drawer is for phones");
  test.setTimeout(120_000);
  await login(page);
  const button = menuButton(page);
  const drawer = page.getByRole("dialog", { name: "תפריט ניהול" });
  await expect(button).toBeVisible();
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await expect(drawer).toBeHidden();
  expect(await noSideScroll(page)).toBe(true);

  await button.click();
  await expect(drawer).toBeVisible();
  await expect(button).toHaveAttribute("aria-expanded", "true");
  await expect(drawer.getByRole("link")).toHaveCount(8);
  // From the inline start (the right side in Hebrew), over the content.
  const panel = (await drawer.getByRole("navigation").boundingBox())!;
  expect(panel.x + panel.width).toBeGreaterThan(385);
  if (SCREENS) await page.screenshot({ path: `${SCREENS}/port-drawer-390.png` });
  await axe(page);

  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
  await expect(button).toBeFocused();

  await button.click();
  await expect(drawer).toBeVisible();
  await page.mouse.click(20, 400); // the dark area beside the panel
  await expect(drawer).toBeHidden();
  await expect(button).toBeFocused();

  await button.click();
  await drawer.getByRole("link", { name: "קרוזים" }).click();
  await expect(drawer).toBeHidden();
  await expect(page.getByRole("heading", { level: 1, name: "קרוזים" })).toBeVisible();
  await expect(page).toHaveURL(/\/admin#cruises$/);
  expect(await noSideScroll(page)).toBe(true);
});

test("the \"פרסום\" box: a sticky box beside the fields on desktop, the fixed bottom bar with two buttons side by side on phones", async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  await login(page);
  await page.goto("/admin#home");
  await expect(page.getByRole("heading", { level: 1, name: "עמוד הבית" })).toBeVisible({ timeout: 60_000 });
  const save = page.getByRole("button", { name: "שמירה בלי לפרסם" });
  const publish = page.getByRole("button", { name: "פרסום באתר" });
  await expect(save).toBeVisible();
  await expect(publish).toBeVisible();
  await expect(page.locator(STATUS)).toBeVisible();
  const [a, b] = [(await save.boundingBox())!, (await publish.boundingBox())!];
  const position = await page.locator(STATUS).evaluate((el) => {
    for (let node: HTMLElement | null = el as HTMLElement; node; node = node.parentElement) {
      const value = getComputedStyle(node).position;
      if (value === "fixed" || value === "sticky") return value;
    }
    return "static";
  });
  if (isPhone(testInfo)) {
    expect(position).toBe("fixed");
    expect(Math.abs(a.y - b.y)).toBeLessThan(2); // side by side
    expect(a.y).toBeGreaterThan(844 - 120); // at the bottom of the screen
    await expect(page.getByRole("heading", { level: 2, name: "פרסום" })).toBeHidden();
    await expect(page.getByRole("link", { name: /^לראות את העמוד באתר/ })).toHaveCount(1);
  } else {
    expect(position).toBe("sticky");
    const box = page.getByRole("region", { name: "פרסום" });
    await expect(box.getByRole("heading", { level: 2, name: "פרסום" })).toBeVisible();
    await expect(box.getByText("מצב:")).toBeVisible();
    expect(b.y).toBeGreaterThan(a.y + a.height - 1); // stacked
    for (const name of [/^ביטול השינויים/, /^לראות את העמוד באתר/]) await expect(box.getByRole(name.source.includes("לראות") ? "link" : "button", { name })).toBeVisible();
    await expect(page.getByRole("link", { name: /^לראות את העמוד באתר/ })).toHaveCount(1);
    // Beside the fields, at the inline end (the left side in Hebrew), with the earlier versions under it.
    const row = (await page.locator("h3 > button[aria-expanded]").first().boundingBox())!;
    const side = (await box.boundingBox())!;
    expect(side.x + side.width).toBeLessThanOrEqual(row.x + 1);
    const history = (await page.getByRole("button", { name: "גרסאות קודמות" }).boundingBox())!;
    expect(history.y).toBeGreaterThan(side.y + side.height - 1);
    // Sticky: still in view after scrolling the fields.
    await page.locator("h3 > button[aria-expanded]").first().click();
    await page.mouse.wheel(0, 600);
    await expect(publish).toBeInViewport();
  }
  expect(await noSideScroll(page)).toBe(true);
  await axe(page);
});

// ---- 2026-12: the cruises hero video ----
// The admin dev server also serves the public pages from the same local content, so the published video is checked
// on /cruises of this server. The fixtures are a few KB each (tests/fixtures/video, made with ffmpeg).
const VIDEO_DESCRIPTION = "אוניית קרוזים מפליגה בים כחול";
const heroVideo = (page: Page) => page.locator("section[data-framed-hero] video");
const pauseVideo = (page: Page) => page.getByRole("button", { name: "השהיית הווידאו" });

test("cruises hero video: the server refuses a file that is not a video or is too long; a real one uploads, saves and publishes", async ({ page }, testInfo) => {
  test.setTimeout(300_000);
  await login(page);
  await page.goto("/admin#cruises");
  await expect(page.getByRole("heading", { level: 1, name: "קרוזים" })).toBeVisible({ timeout: 60_000 });
  await page.getByRole("button", { name: "הפתיחה בראש העמוד" }).click();
  const choice = page.getByRole("radiogroup", { name: "מה מוצג ברקע הפתיחה" });
  await expect(choice.getByRole("radio", { name: "תמונה" })).toBeChecked();
  await choice.getByRole("radio", { name: "וידאו" }).check();
  const input = page.getByLabel("בחירת קובץ וידאו");

  // Refused by the server from its bytes (the name and the MIME type say "video").
  await input.setInputFiles({ name: "movie.mp4", mimeType: "video/mp4", buffer: Buffer.from("<!doctype html><script>alert(1)</script>") });
  await expect(page.getByText("אי אפשר להשתמש בקובץ הזה. צריך סרטון מסוג MP4 או WebM.")).toBeVisible({ timeout: 60_000 });
  await input.setInputFiles({ name: "photo.mp4", mimeType: "video/mp4", buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]) });
  await expect(page.getByText("אי אפשר להשתמש בקובץ הזה. צריך סרטון מסוג MP4 או WebM.")).toBeVisible({ timeout: 60_000 });
  // 31 seconds: refused by the server from the file's own header.
  await input.setInputFiles(path.resolve("tests/fixtures/video/long.mp4"));
  await expect(page.getByText("הסרטון ארוך מדי. אפשר להעלות סרטון של עד 30 שניות.")).toBeVisible({ timeout: 60_000 });
  // Over 15MB: stopped before anything is sent (the server's own limit is covered in tests/video-upload.test.mjs).
  await input.setInputFiles({ name: "big.mp4", mimeType: "video/mp4", buffer: Buffer.alloc(15 * 1024 * 1024 + 1) });
  await expect(page.getByText("הסרטון גדול מדי. אפשר להעלות סרטון של עד 15MB.")).toBeVisible();
  await expect(page.locator('video[aria-label="תצוגה מקדימה של הווידאו"]')).toHaveCount(0);

  await input.setInputFiles(path.resolve("tests/fixtures/video/ok.mp4"));
  const preview = page.locator('video[aria-label="תצוגה מקדימה של הווידאו"]');
  await expect(preview).toBeVisible({ timeout: 60_000 });
  // The stored name is the content hash, never the uploaded name.
  await expect(preview).toHaveAttribute("src", /^\/uploads-dev\/[a-f0-9]{12}\.mp4$/);

  const status = page.locator(STATUS);
  await page.getByRole("button", { name: "שמירה בלי לפרסם" }).click();
  await expect(status).toHaveText("יש שינויים שמורים שעוד לא פורסמו באתר", { timeout: 30_000 });
  // Publishing is blocked until the poster and the description exist.
  await page.getByRole("button", { name: "פרסום באתר" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "פרסום באתר" }).click();
  await expect(page.getByText("חסרה תמונת פוסטר לווידאו").first()).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText("חסר תיאור קצר של הווידאו").first()).toBeVisible();

  const poster = page.getByRole("group", { name: /^תמונת פוסטר/ });
  await poster.locator('input[type="file"]').setInputFiles(path.resolve("public/images/ships/world-cruise.webp"));
  await expect(poster.locator("img")).toBeVisible({ timeout: 60_000 });
  await expect(poster.getByText("תמונה דקורטיבית")).toHaveCount(0); // the video's description is the text alternative
  await page.getByLabel("תיאור קצר של הווידאו (חובה לפרסום)").fill(VIDEO_DESCRIPTION);
  if (SCREENS) await page.screenshot({ path: `${SCREENS}/port-video-field-${testInfo.project.use.viewport?.width ?? 0}.png`, fullPage: false });
  await axe(page);

  await page.getByRole("button", { name: "שמירה בלי לפרסם" }).click();
  await expect(status).toHaveText("יש שינויים שמורים שעוד לא פורסמו באתר", { timeout: 30_000 });
  await page.getByRole("button", { name: "פרסום באתר" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "פרסום באתר" }).click();
  await expect(status).toHaveText(/^האתר מעודכן\. פורסם לאחרונה ב־\d/, { timeout: 30_000 });
});

test("cruises hero video on the site: plays silently in a loop over its poster, and the pause button works", async ({ page }, testInfo) => {
  test.setTimeout(180_000);
  await page.goto("/cruises");
  const video = heroVideo(page);
  await expect(video).toHaveCount(1, { timeout: 60_000 });
  const state = () => video.evaluate((el: HTMLVideoElement) => ({
    playing: !el.paused && !el.ended && el.currentTime > 0, loop: el.loop, muted: el.muted, controls: el.controls, inline: el.playsInline,
    preload: el.getAttribute("preload"), poster: el.getAttribute("poster") ?? "", hidden: el.getAttribute("aria-hidden"), ready: el.dataset.ready, duration: el.duration,
  }));
  await expect.poll(async () => (await state()).playing, { timeout: 30_000 }).toBe(true);
  const first = await state();
  expect(first).toMatchObject({ loop: true, muted: true, controls: false, inline: true, preload: "metadata", hidden: "true", ready: "true" });
  expect(first.poster).not.toBe("");
  // The description is the poster photo's text alternative; the photo keeps the hero's crop (the same box as the video).
  const posterImage = page.locator("section[data-framed-hero] img").first();
  await expect(posterImage).toHaveAttribute("alt", VIDEO_DESCRIPTION);
  const [photoBox, videoBox] = [(await posterImage.boundingBox())!, (await video.boundingBox())!];
  for (const key of ["x", "y", "width", "height"] as const) expect(Math.abs(photoBox[key] - videoBox[key])).toBeLessThan(1.5);
  expect(await video.evaluate((el) => getComputedStyle(el).objectFit)).toBe("cover");
  // Owner 2026-12-02: on a wide screen the video fills the whole frame (it used to stop at the poster file's width,
  // with empty bands beside it), and it has started by itself.
  await page.setViewportSize({ width: 1905, height: 914 });
  const fill = await video.evaluate((el) => {
    const [own, stage] = [el.getBoundingClientRect(), el.parentElement!.parentElement!.getBoundingClientRect()];
    return { video: Math.round(own.width), stage: Math.round(stage.width) };
  });
  expect(fill.video).toBe(fill.stage);
  expect(fill.video).toBeGreaterThan(1800);
  await page.setViewportSize(testInfo.project.use.viewport!);
  // A loop: still playing after more than its own length (2 seconds).
  await page.waitForTimeout(Math.ceil(first.duration * 1000) + 800);
  expect((await state()).playing).toBe(true);

  const button = pauseVideo(page);
  await expect(button).toHaveAttribute("aria-pressed", "false");
  const box = (await button.boundingBox())!;
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
  await button.click();
  await expect(button).toHaveAttribute("aria-pressed", "true");
  expect(await video.evaluate((el: HTMLVideoElement) => el.paused)).toBe(true);
  const stopped = await video.evaluate((el: HTMLVideoElement) => el.currentTime);
  await page.waitForTimeout(600);
  expect(await video.evaluate((el: HTMLVideoElement) => el.currentTime)).toBe(stopped);
  // By keyboard, too.
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(button).toHaveAttribute("aria-pressed", "false");
  await expect.poll(async () => (await state()).playing).toBe(true);
  // The heading stays on the photo as before.
  await expect(page.getByRole("heading", { level: 1, name: "עולם הקרוזים" })).toBeVisible();
  await axe(page);
});

test("cruises hero video: only the poster with reduced motion, with Save-Data, and when the file fails to load", async ({ browser }, testInfo) => {
  test.setTimeout(180_000);
  const { baseURL, viewport } = testInfo.project.use;
  const posterOnly = async (page: Page) => {
    await page.goto("/cruises");
    await expect(page.locator("section[data-framed-hero] img").first()).toHaveAttribute("alt", VIDEO_DESCRIPTION);
    await page.waitForTimeout(1500);
    await expect(heroVideo(page)).toHaveCount(0);
    await expect(pauseVideo(page)).toHaveCount(0);
    const shown = await page.locator("section[data-framed-hero] img").first().evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0);
    expect(shown, "the poster photo is shown").toBe(true);
  };

  const reduced = await browser.newContext({ baseURL, viewport, reducedMotion: "reduce" });
  const requests: string[] = [];
  const reducedPage = await reduced.newPage();
  reducedPage.on("request", (request) => { if (/\.(mp4|webm)(\?|$)/.test(request.url())) requests.push(request.url()); });
  await posterOnly(reducedPage);
  expect(requests, "the video is never fetched").toEqual([]);
  await reduced.close();

  const saving = await browser.newContext({ baseURL, viewport });
  await saving.addInitScript(() => Object.defineProperty(navigator, "connection", { configurable: true, value: { saveData: true } }));
  await posterOnly(await saving.newPage());
  await saving.close();

  const failing = await browser.newContext({ baseURL, viewport });
  const failingPage = await failing.newPage();
  await failingPage.route(/\/uploads-dev\/[a-f0-9]{12}\.mp4/, (route) => route.abort());
  await posterOnly(failingPage);
  await failing.close();
});

test("cruises hero video: back to the photo from the admin, and the site shows the photo again", async ({ page }) => {
  test.setTimeout(240_000);
  await login(page);
  await page.goto("/admin#cruises");
  await expect(page.getByRole("heading", { level: 1, name: "קרוזים" })).toBeVisible({ timeout: 60_000 });
  await page.getByRole("button", { name: "הפתיחה בראש העמוד" }).click();
  await page.getByRole("radiogroup", { name: "מה מוצג ברקע הפתיחה" }).getByRole("radio", { name: "תמונה" }).check();
  const status = page.locator(STATUS);
  await page.getByRole("button", { name: "שמירה בלי לפרסם" }).click();
  await expect(status).toHaveText("יש שינויים שמורים שעוד לא פורסמו באתר", { timeout: 30_000 });
  await page.getByRole("button", { name: "פרסום באתר" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "פרסום באתר" }).click();
  await expect(status).toHaveText(/^האתר מעודכן\. פורסם לאחרונה ב־\d/, { timeout: 30_000 });
  await page.goto("/cruises");
  await expect(page.locator('section[data-framed-hero] img[src*="cruises-owner"]')).toHaveCount(1, { timeout: 60_000 });
  await page.waitForTimeout(1000);
  await expect(heroVideo(page)).toHaveCount(0);
  await expect(pauseVideo(page)).toHaveCount(0);
});
