import { expect, test } from "@playwright/test";
import { dialog as ski } from "../../src/content/dialogs/vacation-ski";

test.describe("dialogs", () => {
  for (const path of ["/vacations", "/cruises"]) {
    test(`${path}: opens by keyboard, moves focus inside, Escape closes and focus returns to the trigger`, async ({ page }) => {
      await page.goto(path);
      const trigger = page.locator('button[aria-haspopup="dialog"]').first();
      await expect(trigger).toBeVisible();
      // Hydrated: the tile's click handler is attached once the page reacts to a keyboard open.
      await trigger.focus();
      await expect(trigger).toBeFocused();
      await page.keyboard.press("Enter");

      const dialog = page.locator("dialog[open]");
      await expect(dialog).toBeVisible();
      await expect.poll(() => dialog.evaluate((node) => node.contains(document.activeElement))).toBe(true);
      // The dialog is named by its heading.
      await expect(dialog).toHaveAccessibleName(/\S/);

      // Tab never reaches the page behind the modal. Updated 2026-12-01: a native showModal() dialog lets Chrome move
      // focus to its own UI after the last control (document.activeElement is then <body>), and the next Tab comes
      // back inside; the background stays inert. So each stop is inside the dialog or on <body>, never page content.
      let insideStops = 0;
      for (let i = 0; i < 6; i++) {
        await page.keyboard.press("Tab");
        const where = await dialog.evaluate((node) => (node.contains(document.activeElement) ? "inside" : document.activeElement === document.body ? "browser" : "behind"));
        expect(where, `after Tab ${i + 1}`).not.toBe("behind");
        if (where === "inside") insideStops += 1;
      }
      expect(insideStops, "focus keeps coming back into the dialog").toBeGreaterThanOrEqual(4);

      await page.keyboard.press("Escape");
      await expect(page.locator("dialog[open]")).toHaveCount(0);
      await expect(trigger).toBeFocused();
    });
  }

  // E5b (owner 2026-12-01): photo cards per group; a card opens its details inside the same dialog.
  test("ski: a card opens its details in the dialog, back returns focus to the card, Escape closes", async ({ page }) => {
    await page.goto("/vacations");
    const trigger = page.getByRole("button", { name: /חופשות סקי/ }); // updated 2026-12-01: the tile title is "חופשות סקי וחורף"
    await trigger.focus();
    await page.keyboard.press("Enter");
    const dialog = page.locator("dialog[open]");
    const cards = dialog.locator("ul > li > button[data-item]");
    await expect(cards.first()).toBeVisible();
    const ratio = await cards.first().evaluate((node) => node.getBoundingClientRect().height / node.getBoundingClientRect().width);
    expect(ratio).toBeCloseTo(4 / 3, 1);
    const id = await cards.first().getAttribute("data-item");
    await cards.first().click();
    const heading = dialog.locator("article h4");
    await expect(heading).toBeFocused();
    await expect(cards).toHaveCount(0);
    const cta = dialog.locator("article a", { hasText: "להצעה בוואטסאפ" });
    expect(decodeURIComponent((await cta.getAttribute("href")) ?? "")).toContain(`יעד: ${(await heading.textContent())?.replace(/\s/g, " ")}`);
    await dialog.getByRole("button", { name: "כל האפשרויות" }).click();
    await expect(dialog.locator(`button[data-item="${id}"]`)).toBeFocused();
    await dialog.locator(`button[data-item="${id}"]`).click();
    await page.keyboard.press("Escape");
    await expect(page.locator("dialog[open]")).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });

  // E6 U-C: the dialog now renders from groups -> items; the ski dialog must match the static file it rendered before
  // (groupCards: first-seen country order, card order inside), and the first item's CTA keeps its topic.
  // updated 2026-12-01: the card name is "title text" (WCAG 2.5.3), so the title is the first labelledby id.
  test("ski: groups, item titles and order, and the first CTA match the static ski file (E6 U-C)", async ({ page }) => {
    const groups: [string, string[]][] = [];
    for (const card of ski.cards) {
      const group = groups.find(([title]) => title === (card.group ?? "")) ?? groups[groups.push([card.group ?? "", []]) - 1];
      group[1].push(card.titleHe);
    }
    await page.goto("/vacations");
    const trigger = page.getByRole("button", { name: /חופשות סקי/ });
    await trigger.focus();
    await page.keyboard.press("Enter");
    const dialog = page.locator("dialog[open]");
    await expect(dialog.locator("button[data-item]").first()).toBeVisible();
    const shown = await dialog.locator("ul:has(> li > button[data-item])").evaluateAll((lists) =>
      lists.map((ul) => [ul.previousElementSibling?.tagName === "H4" ? ul.previousElementSibling.textContent ?? "" : "", [...ul.querySelectorAll("button[data-item]")].map((button) => document.getElementById((button.getAttribute("aria-labelledby") ?? "").split(" ")[0])?.textContent ?? "")]),
    );
    const norm = (text: string) => text.replace(/\s/g, " ");
    expect(shown.map(([title, items]) => [norm(title as string), (items as string[]).map(norm)])).toEqual(groups.map(([title, items]) => [norm(title), items.map(norm)]));
    await dialog.locator("button[data-item]").first().click();
    const cta = dialog.locator("article a", { hasText: "להצעה בוואטסאפ" });
    expect(norm(decodeURIComponent((await cta.getAttribute("href")) ?? ""))).toContain(`יעד: ${norm(ski.cards[0].titleHe)}`);
  });

  test("the close button also closes the dialog and returns focus", async ({ page }) => {
    await page.goto("/vacations");
    const trigger = page.locator('button[aria-haspopup="dialog"]').first();
    await trigger.focus();
    await page.keyboard.press("Space");
    const dialog = page.locator("dialog[open]");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "סגירת החלון" }).click();
    await expect(page.locator("dialog[open]")).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });
});
