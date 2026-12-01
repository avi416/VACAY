import { expect, test } from "@playwright/test";

// Checklist item 14, owner decision CNT-9 (2026-12-01, "להשאיר כמו שזה"): the primary action on every screen is the
// floating WhatsApp button. On a phone (390x844) it is in view without scrolling, with an action name for screen readers.
// The hero cards are navigation to the two worlds, not competing calls to action.
const PAGES = ["/", "/vacations", "/cruises", "/contact", "/legal"];

test.describe("primary call to action", () => {
  for (const path of PAGES) {
    test(`${path}: the WhatsApp action is in view on load, named, and opens WhatsApp`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(path);
      const action = page.getByRole("link", { name: /^יצירת קשר ב־WhatsApp/ });
      await expect(action).toBeVisible();
      await expect(action).toBeInViewport();
      expect(await action.getAttribute("href")).toMatch(/^https:\/\/wa\.me\//);
      // The circle is 42px by design (owner); a transparent ::after grows the hit area to 50x50. Check the real hit area:
      // a tap 22px from the centre in every direction (a 44x44 target) still lands on the link.
      const hits = await action.evaluate((link) => {
        const r = link.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        return [[22, 0], [-22, 0], [0, 22], [0, -22]].every(([dx, dy]) => link.contains(document.elementFromPoint(cx + dx, cy + dy)));
      });
      expect(hits, "touch target at least 44x44").toBe(true);
    });
  }
});
