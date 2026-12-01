import { expect, test } from "@playwright/test";

// The admin host is addressed with a Host header on this machine, so no real DNS or site is contacted.
// With an empty environment the admin is "disabled" (baseline FC-01): every admin URL answers 503, no login form.
const ADMIN = { Host: "admin.example.com" };

test("disabled admin: 503 in Hebrew, no form, never indexed or cached", async ({ request }) => {
  for (const path of ["/", "/admin", "/admin/login"]) {
    const response = await request.get(path, { headers: ADMIN, maxRedirects: 0 });
    expect(response.status(), path).toBe(503);
    const body = await response.text();
    expect(body, path).not.toContain("<form");
    expect(body, path).toContain("ממשק הניהול אינו זמין כרגע");
    const headers = response.headers();
    expect(headers["x-robots-tag"], path).toContain("noindex");
    expect(headers["cache-control"], path).toContain("no-store");
    expect(headers["cross-origin-resource-policy"], path).toBe("same-origin");
  }
});

test("the admin host's robots.txt disallows everything", async ({ request }) => {
  const response = await request.get("/robots.txt", { headers: ADMIN });
  expect(response.status()).toBe(200);
  expect(await response.text()).toMatch(/Disallow: \//);
});
