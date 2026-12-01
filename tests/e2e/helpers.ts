import type { Page } from "@playwright/test";

/** The four public pages (the owner's navigation). */
export const PAGES = ["/", "/vacations", "/cruises", "/contact"] as const;

export const NAV = [
  { label: "עמוד הבית", href: "/" },
  { label: "חופשות בארץ ובעולם", href: "/vacations" },
  { label: "עולם הקרוזים", href: "/cruises" },
  { label: "צור קשר", href: "/contact" },
] as const;

/** Opens the mobile menu sheet when the toggle is visible (under 52em); at wider widths the links are already in the row. */
export async function openNavIfCollapsed(page: Page): Promise<void> {
  const toggle = page.getByRole("button", { name: "תפריט" });
  if ((await toggle.isVisible()) && (await toggle.getAttribute("aria-expanded")) !== "true") await toggle.click();
}

/** Records console errors, uncaught exceptions and CSP violations from before the first script runs. */
export function watchProblems(page: Page): { errors: string[] } {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`console: ${message.text()}`);
  });
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  void page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (event) => {
      console.error(`CSP violation: ${event.violatedDirective} ${event.blockedURI}`);
    });
  });
  return { errors };
}

/** Answers WhatsApp navigations with a stub (no external site is contacted) and collects every wa.me URL requested. */
export async function captureWhatsapp(page: Page): Promise<string[]> {
  const urls: string[] = [];
  await page.route(/^https:\/\/wa\.me\//, (route) => {
    urls.push(route.request().url());
    return route.fulfill({ status: 200, contentType: "text/html", body: "<title>wa.me stub</title>" });
  });
  return urls;
}

/** Makes every image load now (lazy slides stacked behind the first one never intersect) and returns the sources that failed. */
export async function brokenImages(page: Page): Promise<string[]> {
  await page.evaluate(() => document.querySelectorAll("img[loading=lazy]").forEach((img) => img.setAttribute("loading", "eager")));
  await page.waitForFunction(() => [...document.images].every((img) => img.complete), undefined, { timeout: 20_000 });
  return page.evaluate(() => [...document.images].filter((img) => img.naturalWidth === 0).map((img) => img.currentSrc || img.src));
}

/** Hebrew titles carry invisible joiners (keepSeparator) and no-break spaces: compare without them. */
export const plain = (text: string): string => text.replace(/[​-‏⁠ ]/g, " ").replace(/\s+/g, " ").trim();

/** The decoded `text` parameter of a wa.me URL. */
export function waText(url: string): string {
  return new URL(url).searchParams.get("text") ?? "";
}
