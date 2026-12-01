import { expect, test } from "@playwright/test";

test.describe("noindex while the indexing flag is unset", () => {
  test("pages carry robots noindex and /robots.txt disallows everything", async ({ page, request }) => {
    await page.goto("/");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toMatch(/User-Agent: \*\s+Disallow: \//i);
    expect(robots).not.toMatch(/^Allow: \//im);
  });
});

test.describe("admin with an empty environment (next start)", () => {
  test("the public host never serves the admin: /admin and /admin/login answer 404", async ({ request }) => {
    for (const path of ["/admin", "/admin/login"]) {
      const response = await request.get(path, { maxRedirects: 0 });
      expect(response.status(), path).toBe(404);
      expect(await response.text(), path).not.toContain("<form");
    }
  });
});
