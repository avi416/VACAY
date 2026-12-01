import assert from "node:assert/strict";
import { test } from "node:test";
import createLoader from "./load-source.cjs";

// Indexing is blocked unless NEXT_PUBLIC_ALLOW_INDEXING is exactly "true".
function loadWith(value) {
  const saved = process.env.NEXT_PUBLIC_ALLOW_INDEXING;
  if (value === undefined) delete process.env.NEXT_PUBLIC_ALLOW_INDEXING;
  else process.env.NEXT_PUBLIC_ALLOW_INDEXING = value;
  try {
    const load = createLoader();
    return { seo: load("src/lib/seo.ts"), robots: load("src/app/robots.ts").default(), site: load("src/content/site.ts").site };
  } finally {
    if (saved === undefined) delete process.env.NEXT_PUBLIC_ALLOW_INDEXING;
    else process.env.NEXT_PUBLIC_ALLOW_INDEXING = saved;
  }
}

for (const value of [undefined, "", "false", "TRUE", "1", " true"]) {
  test(`blocked when NEXT_PUBLIC_ALLOW_INDEXING=${JSON.stringify(value)}`, () => {
    const { seo, robots, site } = loadWith(value);
    assert.equal(seo.indexingAllowed, false);
    assert.deepEqual(seo.robotsMetadata, { index: false, follow: false });
    const rules = [robots.rules].flat();
    assert.ok(rules.every((rule) => rule.disallow === "/" && rule.allow === undefined));
    assert.ok(rules.some((rule) => rule.userAgent === "*"));
    for (const agent of ["OAI-SearchBot", "PerplexityBot", "Claude-SearchBot", "GPTBot"]) {
      assert.ok(rules.some((rule) => [rule.userAgent].flat().includes(agent)), agent);
    }
    assert.equal(robots.sitemap, `${site.url}/sitemap.xml`, "sitemap unchanged");
  });
}

test("allowed when NEXT_PUBLIC_ALLOW_INDEXING=\"true\": current behavior unchanged", () => {
  const { seo, robots } = loadWith("true");
  assert.equal(seo.indexingAllowed, true);
  assert.deepEqual(seo.robotsMetadata, { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } });
  const rules = [robots.rules].flat();
  assert.deepEqual(rules[0], { userAgent: "*", allow: "/", disallow: "/admin" }); // E4-03: /admin excluded
  assert.equal(rules.find((rule) => [rule.userAgent].flat().includes("OAI-SearchBot"))?.allow, "/");
  assert.equal(rules.find((rule) => [rule.userAgent].flat().includes("GPTBot"))?.disallow, "/");
});
