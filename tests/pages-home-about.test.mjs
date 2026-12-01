// U6a: `/` from the built HTML (run after `npm run build`). /about is now the home #about section (home-about-services.test).
// Cases: TC-E1-301, 307, 308, 309, 310, 311, 312, 604 (alt); G9 (h1, heading order).
import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync, readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import createLoader from "./load-source.cjs";

const load = createLoader({});
const { homeHero, homeFeatures, homeExplore, homeServices, homeWhy, homeWorlds } = load("src/content/home.ts"); // updated 2026-12-01: owner - two new home sections
const { benefits, services } = load("src/content/shared.ts");

function page(file) {
  const html = `.next/server/app/${file}`;
  assert.ok(existsSync(html), `${html} is missing: run npm run build first`);
  return new JSDOM(readFileSync(html, "utf8")).window.document;
}
const text = (el) => el.textContent.replace(/\s+/g, " ").trim();
const main = (doc) => doc.querySelector("main#content");
const headings = (doc) => [...main(doc).querySelectorAll("h1, h2, h3, h4, h5, h6")];
const hrefOf = (root, label) => [...root.querySelectorAll("a")].find((a) => text(a) === label)?.getAttribute("href");
/** DOM order: a before b. */
const before = (a, b) => Boolean(a.compareDocumentPosition(b) & 4);

function assertCommon(doc) {
  assert.equal(doc.querySelectorAll("h1").length, 1, "one h1");
  let previous = 1;
  for (const h of headings(doc)) {
    const level = Number(h.tagName[1]);
    assert.ok(level <= previous + 1, `heading skips a level: ${h.tagName} "${text(h)}"`);
    previous = level;
  }
  for (const img of doc.querySelectorAll("img")) assert.ok(img.hasAttribute("alt"), `img without alt: ${img.getAttribute("src")}`);
  assert.doesNotMatch(main(doc).innerHTML, /akd|firebase|firestore/i);
}

test("/: one h1, heading order, alt on every image (TC-E1-301, G9, 604)", () => {
  const doc = page("index.html");
  assertCommon(doc);
  const h1 = doc.querySelector("h1");
  assert.equal(text(h1), homeHero.title);
  assert.equal(text(h1), "מתכננים יחד את החופשה הבאה");
  const hero = h1.closest("section");
  assert.match(text(hero), new RegExp(homeHero.intro));
  // updated 2026-11-30: hero v5 puts the two world cubes (title + action) in the hero cut, so each card is one link with both texts.
  for (const f of homeFeatures) {
    const link = [...hero.querySelectorAll("a")].find((a) => text(a).startsWith(f.title));
    assert.equal(link?.getAttribute("href"), f.action.href, f.title);
    assert.match(text(link), new RegExp(f.action.label));
  }
  // updated 2026-11-30: the cubes add a decorative logo and photo each (alt=""); the slides are the images with alt text.
  assert.equal([...hero.querySelectorAll("img")].filter((img) => img.getAttribute("alt")).length, homeHero.slides.length, "the slider sits in the hero");
  assert.equal(hero.querySelector("button[aria-pressed]"), null, "no dots (hero-v3 iteration 2)");
  const first = hero.querySelector("img");
  assert.ok(first.getAttribute("width") && first.getAttribute("height"), "the LCP slide has an explicit size");
  assert.equal(first.getAttribute("fetchpriority"), "high");
});

// updated 2026-11-30: the owner's new home order (hero, explore, about, services, why + FAQ, benefits above the footer);
// the two feature cards moved into the hero (hero v5, checked above), so they are no longer h2 sections here.
test("/: the sections in the owner's order (TC-E1-307..312)", () => {
  const doc = page("index.html");
  const m = main(doc);
  const h1 = m.querySelector("h1");
  const h2 = (title) => [...m.querySelectorAll("h2")].find((h) => text(h) === title);
  const benefitsList = [...m.querySelectorAll("ul")].find((ul) => text(ul).includes(benefits[0].text));
  assert.deepEqual([...benefitsList.children].map(text), benefits.map((b) => b.text));
  const serviceLinks = services.map((s) => [...m.querySelectorAll("a")].find((a) => a.getAttribute("href") === s.href));
  assert.ok(serviceLinks.every(Boolean), "six service links");
  const explore = h2(homeExplore.title);
  // Owner 2026-11-30: six tiles with a subtitle; each links to /contact prefilled by tile, no sheets.
  const exploreSection = explore.closest("section");
  assert.equal(text(exploreSection.querySelector("p")), homeExplore.intro);
  assert.deepEqual([...exploreSection.querySelectorAll("h3")].map(text), homeExplore.tiles.map((t) => t.title));
  assert.equal(exploreSection.querySelectorAll("button").length, 0, "no sheet buttons");
  const tileHrefs = [...exploreSection.querySelectorAll("h3 > a")].map((a) => decodeURIComponent(a.getAttribute("href")));
  assert.deepEqual(tileHrefs, [
    "/contact?type=חופשה בחו״ל&topic=חופים ואיים",
    "/contact?type=חופשה בחו״ל&topic=אירופה",
    "/contact?type=קרוז&topic=הים התיכון",
    "/contact?type=חופשה בחו״ל&topic=סקי וחורף",
    "/contact?type=חופשה בחו״ל&topic=המזרח התיכון",
    "/contact?type=חופשה בחו״ל&topic=אמריקה",
  ]);
  const about = m.querySelector("section#about");
  // updated 2026-11-30: the services anchor wraps the moving band (owner brought the band back)
  const servicesSection = m.querySelector("#services");
  assert.ok(about && servicesSection, "about and services sections");
  const why = h2(homeWhy.title);
  assert.equal(hrefOf(why.closest("section"), "בואו נתכנן יחד"), "/contact?type=%D7%97%D7%95%D7%A4%D7%A9%D7%94%20%D7%91%D7%97%D7%95%D7%B4%D7%9C");
  // updated 2026-12-01: owner - the services band comes right after the hero.
  // updated 2026-12-01: owner - two new home sections
  const order = [h1, servicesSection, serviceLinks[0], h2(homeWorlds.title), explore, h2(homeServices.title), about, why, benefitsList];
  order.slice(1).forEach((el, i) => assert.ok(before(order[i], el), `section ${i + 1} is out of order`));
  assert.doesNotMatch(text(m), /דילים/, "no deals section (H8)");
});

test("internal links in the pages are next/link, never a raw <a href=\"/...\"> (G9, semantic HTML)", () => {
  for (const file of ["src/app/page.tsx","src/components/sections/HomeHero.tsx"]) {
    const source = readFileSync(file, "utf8");
    assert.doesNotMatch(source, /<a\s[^>]*href=["{]/, file);
    assert.doesNotMatch(source, /onClick/, file);
  }
});
