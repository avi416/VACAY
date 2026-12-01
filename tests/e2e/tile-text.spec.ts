import { expect, test } from "@playwright/test";

// Owner 2026-12-01: the photo tile text scales with the card (container queries), so at every page width the title
// stays on one line, the text needs at most two lines and the text block covers at most ~40% of the card.
for (const path of ["/", "/vacations"]) {
  test(`${path}: photo tile titles on one line, text in <= 2 lines, text block <= 40% of the card`, async ({ page }) => {
    await page.goto(path, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    const tiles = await page.locator("article[class*=\"_overlay\"]").evaluateAll((cards) => cards.map((card) => {
      const title = card.querySelector("h2, h3, h4")!;
      const label = title.querySelector("a > span, button > span") ?? title;
      const text = card.querySelector("p");
      const body = title.parentElement!;
      const range = document.createRange();
      range.selectNodeContents(label);
      const lines = (el: Element) => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight));
      const box = card.getBoundingClientRect();
      return {
        title: title.textContent,
        width: Math.round(box.width),
        titleLines: new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size,
        textLines: text ? lines(text) : 0,
        cover: (body.getBoundingClientRect().bottom - title.getBoundingClientRect().top) / box.height,
      };
    }));
    expect(tiles.length).toBeGreaterThanOrEqual(6);
    for (const tile of tiles) {
      expect(tile.titleLines, `${tile.title} at ${tile.width}px`).toBe(1);
      expect(tile.textLines, `${tile.title} text at ${tile.width}px`).toBeLessThanOrEqual(2);
      expect(tile.cover, `${tile.title} text block at ${tile.width}px`).toBeLessThanOrEqual(0.4);
    }
  });
}
