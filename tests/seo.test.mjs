// Indexing checks follow NEXT_PUBLIC_ALLOW_INDEXING (inlined at build): "true" expects Allow and no noindex, anything else Disallow: / and noindex, nofollow.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { after, before, test } from "node:test";
import path from "node:path";

let server;
let origin;
let logs = "";
let urls;
let canonicalOrigin;
const indexingAllowed = process.env.NEXT_PUBLIC_ALLOW_INDEXING === "true";

before(async () => {
  server = spawn(process.execPath, [path.resolve("node_modules/next/dist/bin/next"), "start", "-p", "0", "-H", "127.0.0.1"], {
    windowsHide: true, stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, NODE_ENV: "production" },
  });
  server.stdout.on("data", (chunk) => { logs += chunk; });
  server.stderr.on("data", (chunk) => { logs += chunk; });
  const deadline = Date.now() + 25000;
  while (Date.now() < deadline) {
    assert.equal(server.exitCode, null, logs);
    origin = logs.match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];
    if (origin) {
      try { if ((await fetch(`${origin}/robots.txt`)).ok) return; } catch { /* Starting. */ }
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`Production server did not start: ${logs}`);
});

after(async () => {
  if (server && server.exitCode === null) {
    const closed = once(server, "exit");
    server.kill();
    await closed;
  }
});

test("sitemap and robots expose the same canonical origin and public URLs", async () => {
  const response = await fetch(`${origin}/sitemap.xml`);
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type"), /xml/);
  const xml = await response.text();
  urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]));
  // G12: the four navigation pages (owner 2026-11-30) and /legal (final since 2026-12-01, owner).
  assert.deepEqual(urls.map((url) => url.pathname), ["/", "/vacations", "/cruises", "/contact", "/legal"]);
  assert.equal(new Set(urls.map(String)).size, urls.length);
  const robots = await (await fetch(`${origin}/robots.txt`)).text();
  canonicalOrigin = new URL(robots.match(/Sitemap: (https:\/\/\S+)/i)[1]).origin;
  assert.ok(urls.every((url) => url.origin === canonicalOrigin && url.protocol === "https:"));
  // updated 2026-12-01 (owner): /legal is final and listed in the sitemap.
  assert.ok(urls.some((url) => url.pathname === "/legal"));
  assert.match(robots, /User-Agent: \*/i);
  assert.match(robots, indexingAllowed ? /^Allow: \/\s/m : /^Disallow: \/\s/m);
  if (!indexingAllowed) assert.doesNotMatch(robots, /^Allow:/m);
  assert.ok(robots.includes(`Sitemap: ${canonicalOrigin}/sitemap.xml`));
});

test("all sitemap pages render their own canonical, metadata and structured data", async (t) => {
  const titles = new Set();
  for (const url of urls) await t.test(url.pathname, async () => {
    const response = await fetch(`${origin}${url.pathname}`);
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.match(html, /<html[^>]*lang="he"[^>]*dir="rtl"/);
    assert.equal([...html.matchAll(/<h1\b/g)].length, 1);
    if (indexingAllowed) assert.doesNotMatch(html, /<meta name="robots" content="[^"]*noindex/);
    else assert.match(html, /<meta name="robots" content="noindex, nofollow"/);
    const canonical = [...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)];
    assert.equal(canonical.length, 1);
    assert.equal(new URL(canonical[0][1]).href, url.href);
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
    assert.ok(title && !titles.has(title), "Unique page title");
    titles.add(title);
    assert.match(html, /<meta name="description" content="[^"]+"/);
    assert.match(html, /<meta property="og:image" content="https:[^"]+\/opengraph-image"/);
    assert.match(html, /<meta name="twitter:card" content="summary_large_image"/);
    const ogUrl = html.match(/<meta property="og:url" content="([^"]+)"/)?.[1];
    assert.ok(ogUrl);
    assert.equal(new URL(ogUrl).href, url.href);
    const schemas = [...html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)].map((m) => JSON.parse(m[1]));
    assert.ok(schemas.some((data) => data["@graph"]?.some((node) => [node["@type"]].flat().includes("TravelAgency"))));
    // design-spec v2.2 S6: no floating "back to home" button on any page.
    assert.doesNotMatch(html, /data-page-return/);
    // PR-2 U-N: the defaults hold no Search Console token, so no verification tag (content-alt.test.mjs checks the mapping).
    assert.doesNotMatch(html, /google-site-verification/);
  });
});

test("sharing image and icons are served as PNG", async () => {
  for (const route of ["/opengraph-image", "/icon", "/apple-icon"]) {
    const image = await fetch(`${origin}${route}`);
    assert.equal(image.status, 200, route);
    assert.match(image.headers.get("content-type"), /image\/png/, route);
  }
  const home = await (await fetch(`${origin}/`)).text();
  assert.match(home, /<link rel="icon" href="\/icon\?[^"]*" type="image\/png" sizes="32x32"/);
  assert.match(home, /<link rel="apple-touch-icon" href="\/apple-icon\?[^"]*"/);
});

// updated 2026-12-01 (p2/favicon): the ICO now holds 16, 32 and 48 (PNG entries); its 32x32 entry is still exactly /icon.
test("CR-3b: /favicon.ico holds 16, 32 and 48, and its 32x32 entry is exactly the generated /icon PNG", async () => {
  const response = await fetch(`${origin}/favicon.ico`);
  assert.equal(response.status, 200);
  const ico = Buffer.from(await response.arrayBuffer());
  assert.deepEqual([ico.readUInt16LE(0), ico.readUInt16LE(2), ico.readUInt16LE(4), ico[6], ico[22], ico[38]], [0, 1, 3, 16, 32, 48]);
  const png = ico.subarray(ico.readUInt32LE(34), ico.readUInt32LE(34) + ico.readUInt32LE(30));
  const icon = Buffer.from(await (await fetch(`${origin}/icon`)).arrayBuffer());
  // updated 2026-12-01: owner favicon (heart + plane)
  assert.ok(png.equals(icon), "favicon.ico is stale: re-wrap the /icon PNG after changing favicon-mark.png or brandIcon");
});

test("unpublished and unknown pages are not indexable", async () => {
  for (const route of ["/missing-page-seo-check", "/resources/articles/missing-article-seo-check"]) {
    const response = await fetch(`${origin}${route}`, { headers: { "User-Agent": "Twitterbot/1.0" } });
    const html = await response.text();
    assert.equal(response.status, 404, route);
    assert.match(html, /<meta name="robots" content="[^"]*noindex/);
  }
});

// updated 2026-12-01: + /privacy -> /legal#privacy-policy (comparison N3, as in the parallel project).
test("A11Y-4 + four pages: /accessibility, /privacy, /about and /destinations are the only redirects, each a 308", async () => {
  // Owner 2026-11-30: /about is the home #about section, /destinations the /vacations inspiration row.
  for (const [from, to] of [["/accessibility", "/legal#accessibility-statement"], ["/privacy", "/legal#privacy-policy"], ["/about", "/#about"], ["/destinations", "/vacations#inspiration"]]) {
    const response = await fetch(`${origin}${from}`, { redirect: "manual" });
    assert.equal(response.status, 308, from);
    assert.equal(response.headers.get("location"), to, from);
  }
  const { readFileSync } = await import("node:fs");
  const config = readFileSync("next.config.ts", "utf8");
  assert.equal(config.match(/source: "[^"]+", destination:/g)?.length, 4, "exactly four redirect rules");
  assert.equal((await fetch(`${origin}/legal`, { redirect: "manual" })).status, 200, "the target is not redirected");
});

test("production security headers are served", async () => {
  const response = await fetch(origin);
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.equal(response.headers.get("x-frame-options"), "DENY");
  assert.equal(response.headers.get("x-powered-by"), null);
  assert.ok(response.headers.get("strict-transport-security"));
  const csp = response.headers.get("content-security-policy");
  assert.match(csp, /frame-ancestors 'none'/);
  assert.match(csp, /script-src-attr 'none'/);
  assert.doesNotMatch(csp, /unsafe-eval/);
  assert.doesNotMatch(csp, /googletagmanager|facebook|firebase|firestore|google-analytics|https?:/);
  assert.match(csp, /connect-src 'self';/);
  assert.equal(response.headers.get("cross-origin-opener-policy"), "same-origin");
});

test("all public index screens remain available when editorial content is empty", async () => {
  for (const route of ['/', '/contact']) {
    const response = await fetch(origin+route);
    assert.equal(response.status, 200, route);
    const html = await response.text();
    assert.equal([...html.matchAll(/<h1\b/g)].length, 1, route);
    assert.match(html, /<link rel="canonical"/);
    if (!urls.some(url => url.pathname === route)) assert.match(html, /<meta name="robots" content="[^"]*noindex/);
    if (route === "/contact") assert.match(html, /<form\b/);
  }
});
