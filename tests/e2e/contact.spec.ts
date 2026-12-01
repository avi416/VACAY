import { expect, test, type Page } from "@playwright/test";
import { captureWhatsapp, waText } from "./helpers";

const form = (page: Page) => page.getByRole("form", { name: "התאמת חופשה או קרוז" });

async function fill(page: Page, values: { name?: string; phone?: string; email?: string }) {
  const f = form(page);
  if (values.name !== undefined) await f.getByLabel("שם מלא").fill(values.name);
  if (values.phone !== undefined) await f.getByLabel("טלפון / וואטסאפ").fill(values.phone);
  if (values.email !== undefined) await f.getByLabel("דוא״ל").fill(values.email);
}

test.describe("contact form", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/contact");
    // The submit button is disabled until hydration.
    await expect(form(page).locator('button[type="submit"]')).toBeEnabled();
  });

  test("failure path: empty submit shows required-field errors linked by aria-invalid and aria-describedby", async ({ page }) => {
    const urls = await captureWhatsapp(page);
    await form(page).locator('button[type="submit"]').click();
    for (const label of ["שם מלא", "טלפון / וואטסאפ"]) {
      const input = form(page).getByLabel(label);
      await expect(input).toHaveAttribute("aria-invalid", "true");
      const describedBy = await input.getAttribute("aria-describedby");
      expect(describedBy, `${label} has aria-describedby`).toBeTruthy();
      const message = page.locator(`[id="${describedBy}"]`);
      await expect(message).toBeVisible();
      await expect(message).not.toBeEmpty();
    }
    await expect(form(page).getByRole("alert")).toContainText("נא לתקן 2 שדות");
    // Focus lands on the first invalid field, and nothing was sent.
    await expect(form(page).getByLabel("שם מלא")).toBeFocused();
    expect(urls).toEqual([]);
  });

  test("failure path: an invalid email shows its error and nothing is sent", async ({ page }) => {
    const urls = await captureWhatsapp(page);
    await fill(page, { name: "ישראל ישראלי", phone: "050-1234567", email: "not-an-email" });
    await form(page).locator('button[type="submit"]').click();
    const email = form(page).getByLabel("דוא״ל");
    await expect(email).toHaveAttribute("aria-invalid", "true");
    const describedBy = await email.getAttribute("aria-describedby");
    expect(describedBy).toBeTruthy();
    await expect(page.locator(`[id="${describedBy}"]`)).toHaveText("כתובת הדוא״ל לא נראית תקינה.");
    await expect(page.locator(`[id="${describedBy}"]`)).toBeVisible();
    expect(urls).toEqual([]);
  });

  test("failure path: an invalid phone shows its error", async ({ page }) => {
    await fill(page, { name: "ישראל ישראלי", phone: "12345" });
    await form(page).locator('button[type="submit"]').click();
    await expect(form(page).getByLabel("טלפון / וואטסאפ")).toHaveAttribute("aria-invalid", "true");
  });

  test("a valid fill hands off to a wa.me link carrying the encoded text", async ({ page }) => {
    const urls = await captureWhatsapp(page);
    await fill(page, { name: "ישראל ישראלי", phone: "050-1234567", email: "name@example.com" });
    await form(page).getByLabel("יעד או סגנון מועדף").fill("יוון");
    await form(page).locator('button[type="submit"]').click();
    await expect.poll(() => urls.length).toBeGreaterThan(0);
    const url = urls[0];
    expect(url).toMatch(/^https:\/\/wa\.me\/\d+\?text=/);
    expect(url).not.toContain(" "); // encoded once
    const text = waText(url);
    expect(text).toContain("שם: ישראל ישראלי");
    expect(text).toContain("טלפון: 050-1234567");
    expect(text).toContain("יעד או סגנון: יוון");
    expect(text).toContain("דוא״ל: name@example.com");
    expect(new URL(url).pathname).toMatch(/^\/\d{8,15}$/);
  });

  test("an international phone (+44) is accepted", async ({ page }) => {
    const urls = await captureWhatsapp(page);
    await fill(page, { name: "John Smith", phone: "+44 7911 123456" });
    await form(page).locator('button[type="submit"]').click();
    await expect.poll(() => urls.length).toBeGreaterThan(0);
    expect(waText(urls[0])).toContain("+44 7911 123456");
  });
});
