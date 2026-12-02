import { expect, test, type Page } from "@playwright/test";

// First-visit image loading (2026-12): the photos of the hidden slides wait for the page to load, so the photo on
// screen gets the connection first. With reduced motion they are never shown, so they are never fetched.
const slides = (page: Page) => page.locator('section[aria-roledescription="קרוסלה"] [data-active]');

/** The image requests, each with whether the page had already loaded when it started. */
function watchImages(page: Page): { url: string; afterLoad: boolean }[] {
  const seen: { url: string; afterLoad: boolean }[] = [];
  let loaded = false;
  page.on("load", () => { loaded = true; });
  page.on("request", (request) => { if (request.resourceType() === "image") seen.push({ url: request.url(), afterLoad: loaded }); });
  return seen;
}

/** The src candidates of the hidden slides' photos (every width of the srcset). */
const hiddenPhotoKeys = (page: Page) => slides(page).evaluateAll((nodes) => nodes.slice(1).map((node) => new URL(node.querySelector("img")!.src, location.href).searchParams.get("url") ?? ""));

test("/: the hidden slides are fetched only after the page has loaded, and the slider then advances", async ({ page }) => {
  const seen = watchImages(page);
  await page.goto("/");
  const keys = await hiddenPhotoKeys(page);
  expect(keys.length).toBeGreaterThan(1);
  // After the load event the slides take their place and their photos arrive.
  await expect(slides(page).nth(1)).not.toHaveAttribute("data-deferred", "", { timeout: 15_000 });
  await expect.poll(() => seen.filter((item) => keys.some((key) => new URL(item.url).searchParams.get("url") === key)).length, { timeout: 20_000 }).toBeGreaterThanOrEqual(keys.length);
  const early = seen.filter((item) => !item.afterLoad && keys.some((key) => new URL(item.url).searchParams.get("url") === key));
  expect(early, "no hidden slide was requested before the page loaded").toEqual([]);
  // The first slide's photo was requested before the load event.
  const firstKey = await slides(page).first().evaluate((node) => new URL(node.querySelector("img")!.src, location.href).searchParams.get("url"));
  expect(seen.some((item) => !item.afterLoad && new URL(item.url).searchParams.get("url") === firstKey)).toBe(true);
  // The slider still advances (6 seconds a slide).
  await expect.poll(() => slides(page).evaluateAll((nodes) => nodes.findIndex((node) => node.getAttribute("data-active") === "true")), { timeout: 20_000 }).toBeGreaterThan(0);
});

test("/cruises: the rotating card's other photos wait for the page to load, then the card rotates", async ({ page }) => {
  const seen = watchImages(page);
  await page.goto("/cruises");
  const photos = page.locator("section[data-framed-hero] [class*=_world] > img");
  expect(await photos.count()).toBeGreaterThan(1);
  const keys = await photos.evaluateAll((nodes) => nodes.slice(1).map((node) => new URL((node as HTMLImageElement).src, location.href).searchParams.get("url") ?? ""));
  await expect(photos.nth(1)).not.toHaveAttribute("data-deferred", "", { timeout: 15_000 });
  expect(seen.filter((item) => !item.afterLoad && keys.some((key) => new URL(item.url).searchParams.get("url") === key))).toEqual([]);
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("/: the hidden slides are never fetched", async ({ page }) => {
    const seen = watchImages(page);
    await page.goto("/");
    const keys = await hiddenPhotoKeys(page);
    await page.waitForTimeout(3000);
    await expect(slides(page).nth(1)).toHaveAttribute("data-deferred", "");
    expect(seen.filter((item) => keys.some((key) => new URL(item.url).searchParams.get("url") === key))).toEqual([]);
  });
});
