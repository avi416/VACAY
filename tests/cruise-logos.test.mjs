// Cruise line logos on /cruises (owner 2026-11-30): sanitized SVGs, external links with rel, alt on every image.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import createLoader from "./load-source.cjs";

const DIR = "public/images/cruise-lines";
const { cruiseCompanies } = createLoader({})("src/content/cruises.ts");
const HTML = ".next/server/app/cruises.html";

test("cruise line SVGs carry no script, event handler, external href or foreignObject", () => {
  const svgs = readdirSync(DIR).filter((file) => file.endsWith(".svg"));
  assert.equal(svgs.length, 6, "six SVG logos (owner 2026-11-30: Carnival as vector; Celebrity and Princess are WebP)");
  for (const file of svgs) {
    const svg = readFileSync(`${DIR}/${file}`, "utf8");
    assert.doesNotMatch(svg, /<script/i, file);
    assert.doesNotMatch(svg, /\son[a-z]+\s*=/i, file);
    assert.doesNotMatch(svg, /href\s*=\s*["']\s*(https?:|javascript:)/i, file);
    assert.doesNotMatch(svg, /<foreignObject/i, file);
    for (const [, uri] of svg.matchAll(/href\s*=\s*["'](data:[^;,]*)/gi)) assert.match(uri, /^data:image\/(png|jpe?g)$/, file);
    assert.doesNotMatch(svg, /\r/, `${file}: LF only`);
  }
});

test("every cruise line logo in the content exists; a line without one keeps logo null", () => {
  assert.equal(cruiseCompanies.links.length, 8);
  for (const { label, logo } of cruiseCompanies.links) {
    if (logo === null) continue;
    assert.ok(existsSync(`public${logo.src}`), `${label}: ${logo.src}`);
    assert.ok(logo.width > 0 && logo.height > 0, label);
  }
  assert.deepEqual(cruiseCompanies.links.filter((l) => !l.logo).map((l) => l.label), [], "owner 2026-11-30: all eight lines have a logo");
});

test("built /cruises: logo cards are external links with rel and a Hebrew label; every image has English alt", { skip: !existsSync(HTML) && "run npm run build first" }, () => {
  const doc = new JSDOM(readFileSync(HTML, "utf8")).window.document;
  const section = doc.getElementById("companies-title").closest("section");
  const links = [...section.querySelectorAll("ul a")];
  assert.equal(links.length, 8);
  links.forEach((a, i) => {
    const { label, href, logo } = cruiseCompanies.links[i];
    assert.equal(a.getAttribute("href"), href);
    assert.equal(a.getAttribute("target"), "_blank");
    assert.deepEqual(a.getAttribute("rel").split(/\s+/).sort(), ["noopener", "noreferrer"]);
    assert.equal(a.getAttribute("aria-label"), `${label}, האתר הרשמי (נפתח בלשונית חדשה)`);
    const img = a.querySelector("img");
    if (logo) {
      assert.equal(img.getAttribute("alt"), label);
      assert.equal(img.getAttribute("lang"), "en");
    } else {
      assert.equal(img, null);
      assert.equal(a.querySelector('[lang="en"]').textContent, label);
    }
  });
  for (const img of section.querySelectorAll("img")) assert.ok(img.getAttribute("alt")?.trim(), "every image has alt");
});
