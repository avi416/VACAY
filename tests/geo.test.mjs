import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import createLoader from "./load-source.cjs";

// Indexing rules follow NEXT_PUBLIC_ALLOW_INDEXING: "true" checks the open rules, anything else checks Disallow: / for all.
// GEO: AI crawler rules in robots.txt and the brand icons.
const load = createLoader();
const { site } = load("src/content/site.ts");
const { AI_SEARCH_AGENTS, AI_TRAINING_AGENTS } = load("src/lib/ai-crawlers.ts");
const { organizationJsonLd } = load("src/lib/structured-data.ts");
const groupFor = (rules, agent) => rules.find((rule) => [rule.userAgent].flat().includes(agent));

test("robots: training crawlers are disallowed site-wide, AI search and user agents are allowed, search engines unchanged", () => {
  const robots = load("src/app/robots.ts").default();
  const rules = [robots.rules].flat();
  assert.equal(robots.sitemap, `${site.url}/sitemap.xml`);
  assert.equal(robots.host, site.url);
  if (process.env.NEXT_PUBLIC_ALLOW_INDEXING !== "true") {
    assert.deepEqual(groupFor(rules, "*"), { userAgent: "*", disallow: "/" });
    for (const agent of [...AI_SEARCH_AGENTS, ...AI_TRAINING_AGENTS]) assert.equal(groupFor(rules, agent)?.disallow, "/", agent);
    assert.ok(rules.every((rule) => rule.allow === undefined));
    return;
  }
  assert.deepEqual(groupFor(rules, "*"), { userAgent: "*", allow: "/", disallow: "/admin" });
  for (const agent of AI_TRAINING_AGENTS) {
    const rule = groupFor(rules, agent);
    assert.equal(rule?.disallow, "/", agent);
    assert.equal(rule.allow, undefined, agent);
  }
  for (const agent of AI_SEARCH_AGENTS) {
    const rule = groupFor(rules, agent);
    assert.equal(rule?.allow, "/", agent);
    assert.equal(rule.disallow, "/admin", agent);
  }
  for (const agent of ["Googlebot", "Bingbot"]) assert.equal(groupFor(rules, agent), undefined, `${agent} follows *`);
  assert.equal(AI_SEARCH_AGENTS.filter((agent) => AI_TRAINING_AGENTS.includes(agent)).length, 0);
  assert.equal(groupFor(rules, "Google-Extended")?.allow, "/", "Gemini app answers need Google-Extended");
  assert.equal(robots.sitemap, `${site.url}/sitemap.xml`);
  assert.equal(robots.host, site.url);
});

test("robots and sitemap keep the admin out in both indexing modes (E4-03)", () => {
  for (const value of ["true", undefined]) {
    const saved = process.env.NEXT_PUBLIC_ALLOW_INDEXING;
    if (value === undefined) delete process.env.NEXT_PUBLIC_ALLOW_INDEXING;
    else process.env.NEXT_PUBLIC_ALLOW_INDEXING = value;
    try {
      const fresh = createLoader();
      for (const rule of [fresh("src/app/robots.ts").default().rules].flat()) {
        assert.ok([rule.disallow].flat().some((path) => path === "/" || path === "/admin"), JSON.stringify(rule));
      }
      const urls = fresh("src/app/sitemap.ts").default().map((entry) => entry.url);
      assert.ok(urls.length > 0 && urls.every((url) => !new URL(url).pathname.startsWith("/admin")), urls.join());
    } finally {
      if (saved === undefined) delete process.env.NEXT_PUBLIC_ALLOW_INDEXING;
      else process.env.NEXT_PUBLIC_ALLOW_INDEXING = saved;
    }
  }
});

// updated 2026-12-01: owner favicon (heart + plane)
// updated 2026-12-01 (p2/favicon): favicon-mark.png is now the parallel project's full-bleed navy icon; favicon.ico carries 16, 32 and 48.
test("TC-E1-020 brand icons are generated from favicon-mark.png; the AKD files are gone", () => {
  for (const file of ["public/favicon.ico", "public/logo-white.png", "public/social-card.png", "src/app/icon.png", "src/app/apple-icon.png"]) {
    assert.equal(existsSync(file), false, file);
  }
  for (const [file, size] of [["public/images/logo/favicon-mark.png", [512, 512]], ["public/icon-512.png", [512, 512]]]) {
    const png = readFileSync(file);
    assert.equal(png.subarray(1, 4).toString(), "PNG", file);
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], size, file);
  }
  assert.match(readFileSync("src/lib/brand-image.tsx", "utf8"), /favicon-mark\.png/);
  const ico = readFileSync("src/app/favicon.ico");
  const entries = Array.from({ length: ico.readUInt16LE(4) }, (_, i) => ico[6 + 16 * i]);
  assert.deepEqual([ico.readUInt16LE(0), ico.readUInt16LE(2), entries], [0, 1, [16, 32, 48]]);
  for (const [file, width] of [["src/app/icon.tsx", 32], ["src/app/apple-icon.tsx", 180], ["src/app/opengraph-image.tsx", 1200]]) {
    assert.match(readFileSync(file, "utf8"), new RegExp(`width: ${width}`), file);
  }
});

test("TravelAgency JSON-LD is static: VACAY, phone, Israel, no address", () => {
  const node = organizationJsonLd();
  assert.equal(node["@type"], "TravelAgency");
  assert.equal(node["@id"], `${site.url}/#organization`);
  assert.equal(node.name, "VACAY");
  assert.equal(node.telephone, "+972506684262");
  assert.deepEqual(node.areaServed, { "@type": "Country", name: "Israel" });
  assert.equal(node.logo, `${site.url}/images/logo/logo-vacay.png`);
  assert.equal("address" in node, false);
});
