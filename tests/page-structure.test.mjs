// U5a shared components: semantic elements, heading levels, link vs button, rel on external links, alt rules.
// Cases: TC-E1-307, 308, 309, 310, 322 (button tiles), 336 (external chips), 604 (alt), 618 (icons stay decorative).
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { JSDOM } from "jsdom";
import createLoader from "./load-source.cjs";

// next/image and next/link as plain elements: the test checks our markup, not Next internals.
const stubs = {
  "next/image": { __esModule: true, default: ({ fetchPriority, ...props }) => createElement("img", { ...props, fetchpriority: fetchPriority }) },
  "next/link": { __esModule: true, default: ({ href, ...props }) => createElement("a", { ...props, href: String(href) }) },
};
const load = createLoader(stubs);
const render = (file, name, props) => {
  const dom = new JSDOM(renderToStaticMarkup(createElement(load(file)[name], props)));
  return dom.window.document;
};
const { benefits, services, contactTypes, contactHref, images } = load("src/content/shared.ts");
const { homeFeatures } = load("src/content/home.ts");
// The former home explore tiles (five navigation tiles on mats): a fixture for the TileGrid link contract, now that
// the home row opens dialogs (owner 2026-11-30).
const navTiles = [
  { id: "destinations", title: "יעדים נבחרים", href: "/destinations", image: { src: "/images/cards/middle-east.webp", alt: "", width: 282, height: 91 } },
  { id: "islands", title: "איים וחופים", href: contactHref("חופשה בחו״ל", "איים וחופים"), image: images.beach },
  { id: "europe", title: "אירופה", href: contactHref("חופשה בחו״ל", "אירופה"), image: { src: "/images/cards/europe.webp", alt: "", width: 289, height: 104 } },
  { id: "cruises", title: "קרוזים", href: "/cruises", image: images.ship },
  { id: "ski", title: "סקי וחורף", href: contactHref("חופשה בחו״ל", "סקי וחורף"), image: { src: "/images/cards/ski.webp", alt: "", width: 287, height: 100 } },
];
// The real page wiring (src/app/page.tsx): the feature photo comes from IMG-HIRES, not from the content.
const { featurePhotos } = load("src/lib/hires-media.ts");
const { vacationTiles } = load("src/content/vacations.ts");
const image = { src: "/images/cards/europe.webp", alt: "", width: 289, height: 104 };

test("TileGrid: a list of articles; navigation tiles are links in an h3, never a div with a click handler (TC-E1-310)", () => {
  const doc = render("src/components/sections/TileGrid.tsx", "TileGrid", { tiles: navTiles });
  const items = doc.querySelectorAll("ul > li > article");
  assert.equal(items.length, 5);
  for (const article of items) {
    const link = article.querySelector("h3 > a[href]");
    assert.ok(link && link.textContent.trim(), "the title is a link inside the heading");
    assert.equal(article.querySelector("img").getAttribute("alt"), "", "the image is decorative beside its title");
    assert.ok(article.querySelector(".mat > img.image"), "the image sits on a passe-partout (v2.2 M1)");
  }
  // The narrowest image cap of the grid (natural width, or the 3:1 crop of it) sets the common mat image width.
  const narrowest = Math.min(...navTiles.map(({ image }) => Math.min(image.width, Math.round(image.height * 3))));
  assert.match(doc.querySelector("ul").getAttribute("style"), new RegExp(`--grid-media-max:\\s*${narrowest}px`));
  for (const img of doc.querySelectorAll("img")) assert.ok(Number(img.getAttribute("sizes").replace("px", "")) >= narrowest, "no tile image is capped under the common width");
  const hrefs = Object.fromEntries([...doc.querySelectorAll("h3 > a")].map((a) => [a.textContent, a.getAttribute("href")]));
  assert.equal(hrefs["יעדים נבחרים"], "/destinations");
  assert.equal(hrefs["קרוזים"], "/cruises");
  for (const title of ["איים וחופים", "אירופה", "סקי וחורף"]) {
    const url = new URL(hrefs[title], "https://x.test");
    assert.equal(url.pathname, "/contact");
    assert.ok(contactTypes.includes(url.searchParams.get("type")), title);
  }
  assert.equal(doc.querySelector("[onclick], div[role=button]"), null);
});

test("TileCard: a dialog tile is a <button type=button> in the heading at the level given (TC-E1-322)", () => {
  const doc = render("src/components/ui/TileCard.tsx", "TileCard", { title: "סקי וחורף", text: "תקציר", image, level: 4, onOpen: () => {} });
  const button = doc.querySelector("article h4 > button");
  assert.ok(button);
  assert.equal(button.getAttribute("type"), "button");
  assert.equal(button.textContent, "סקי וחורף");
  assert.equal(doc.querySelector("a"), null);
  assert.equal(doc.querySelector("article p").textContent, "תקציר");
});

test("TileGrid: dialog tiles need an onOpen handler", () => {
  const { tiles } = vacationTiles;
  assert.equal(tiles.length, 6);
  assert.throws(() => render("src/components/sections/TileGrid.tsx", "TileGrid", { tiles }), /onOpen/);
  const doc = render("src/components/sections/TileGrid.tsx", "TileGrid", { tiles, onOpen: () => {} });
  assert.equal(doc.querySelectorAll("h3 > button[type=button]").length, tiles.length);
});

test("ChipList: internal links, external links in a new tab with rel and hidden text, and buttons (TC-E1-336)", () => {
  const doc = render("src/components/ui/ChipList.tsx", "ChipList", { items: [
    { label: "ברצלונה", href: "/contact?type=x&topic=y" },
    { label: "MSC", href: "https://www.msccruises.com/", external: true },
    { label: "ספרד", onOpen: () => {} },
  ] });
  const [internal, external, button] = doc.querySelectorAll("ul > li > :is(a, button)");
  assert.equal(internal.getAttribute("href"), "/contact?type=x&topic=y");
  assert.equal(internal.getAttribute("target"), null);
  assert.equal(external.getAttribute("target"), "_blank");
  assert.equal(external.getAttribute("rel"), "noopener noreferrer");
  assert.match(external.querySelector(".sr-only").textContent, /נפתח בלשונית חדשה/);
  assert.equal(button.tagName, "BUTTON");
  assert.equal(button.getAttribute("type"), "button");
});

test("BenefitsStrip: four list items with decorative icons (TC-E1-307)", () => {
  const doc = render("src/components/sections/BenefitsStrip.tsx", "BenefitsStrip", {});
  const items = [...doc.querySelectorAll("ul > li")];
  assert.deepEqual(items.map((li) => li.textContent), benefits.map((b) => b.text));
  assert.deepEqual(items.map((li) => li.textContent), ["אמינות וביטחון", "התאמה אישית לכל חופשה", "מומחיות בקרוזים", "שירות אישי וליווי מלא"]);
  for (const svg of doc.querySelectorAll("svg")) assert.equal(svg.getAttribute("aria-hidden"), "true");
});

test("BenefitsStrip: no surface; four equal centred items, icon circle above a two-line title, thin rules between columns", () => {
  const doc = render("src/components/sections/BenefitsStrip.tsx", "BenefitsStrip", {});
  const items = [...doc.querySelectorAll("ul > li")];
  assert.equal(items.length, 4);
  for (const li of items) {
    assert.equal(li.className, "item");
    assert.equal(li.children[0].className, "plate");
    assert.equal(li.children[0].querySelector("svg").getAttribute("aria-hidden"), "true");
    assert.equal(li.children[1].className, "text");
  }
  const css = readFileSync("src/components/sections/benefits-strip.module.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  assert.doesNotMatch(css, /\.frame \{[^}]*background/, "no surface behind the strip");
  assert.match(css, /\.list \{[^}]*grid-auto-rows: 1fr;[^}]*align-items: stretch;/, "one height for every item");
  assert.match(css, /\.item \{[^}]*align-items: center;[^}]*text-align: center;/);
  assert.match(css, /\.plate \{[^}]*inline-size: 3\.5rem;[^}]*border-radius: 50%;[^}]*background: var\(--cube-surface\);/);
  assert.match(css, /\.item:not\(:first-child\) \{ border-inline-start: 1px solid/, "rules between the four columns, none outside");
});

test("ServiceStrip: six links to the prefilled form, allowed type values, a labelled section (TC-E1-309)", () => {
  const doc = render("src/components/sections/ServiceStrip.tsx", "ServiceStrip", { title: "מה תרצו לשלב בחופשה?", id: "services" });
  const section = doc.querySelector("section[aria-labelledby=services]");
  assert.equal(section.querySelector("h2#services").textContent, "מה תרצו לשלב בחופשה?");
  const links = [...section.querySelectorAll("ul:not([aria-hidden]) > li > a")];
  assert.equal(links.length, 6);
  assert.equal(services.length, 6);
  for (const link of links) {
    const href = link.getAttribute("href");
    assert.match(href, /^\/contact\?type=[^&]+&topic=[^&]+$/);
    const url = new URL(href, "https://x.test");
    assert.ok(contactTypes.includes(url.searchParams.get("type")), href);
    assert.ok(url.searchParams.get("topic").length <= 160);
    assert.equal(link.querySelector("svg").getAttribute("aria-hidden"), "true");
  }
  const band = render("src/components/sections/ServiceStrip.tsx", "ServiceStrip", {});
  assert.equal(band.querySelector("section, h2"), null, "without a title there is no unnamed section");
});

test("FeatureCard: two cards with a decorative photo, an h3, a link, and a logo in both cards (TC-E1-308, v2.3 N4)", () => {
  const doc = render("src/components/ui/FeatureCard.tsx", "FeatureCards", { items: homeFeatures.map((item) => ({ ...item, image: featurePhotos[item.logo] })) });
  const cards = [...doc.querySelectorAll("ul > li > article")];
  assert.equal(cards.length, 2);
  // The card link is the internal one (no credit links on the photo: owner, /legal#photo-credits).
  const main = (card) => card.querySelector("a[href^=\"/\"]");
  assert.deepEqual(cards.map((card) => main(card).getAttribute("href")), ["/vacations", "/cruises"]);
  assert.deepEqual(cards.map((card) => main(card).textContent), ["לכל היעדים", "לכל ההפלגות"]);
  for (const card of cards) {
    assert.equal(card.querySelector("img").getAttribute("alt"), "");
    assert.ok(card.querySelector("h3").textContent);
  }
  // v2.3 N4 (replaces v2.2 M5): each world card carries its own logo, so the twins align.
  assert.deepEqual(cards.map((card) => [...card.querySelectorAll("img")].slice(1).map((img) => img.getAttribute("alt"))), [["VACAY"], ["VACAY CRUISES"]]);
});

test("Icon: the content icons exist and the AKD studio icons are gone", () => {
  const { Icon } = load("src/components/ui/Icon.tsx");
  for (const name of ["plane", "bed", "car", "bus", "ticket", "snow", "globe", "ship", "gem", "award"]) {
    const html = renderToStaticMarkup(createElement(Icon, { name }));
    assert.match(html, /<svg[^>]*aria-hidden="true"[^>]*><(path|circle|rect)/, name);
  }
  assert.match(renderToStaticMarkup(createElement(Icon, { name: "globe", label: "עולם" })), /role="img" aria-label="עולם"/);
  const source = readFileSync("src/components/ui/Icon.tsx", "utf8");
  for (const gone of ["website", "uiux", "marketing", "instagram", "facebook", "youtube", "database", "shield"]) assert.doesNotMatch(source, new RegExp(`\\b${gone}:`), gone);
  // ICON-1: the owner's demo paths, verbatim.
  for (const d of ["M2 14l10-4 10 4-4 5H6z M5 12V7h14v5M9 7V4h6v3M2 21q2 2 5 0 2 2 5 0 2 2 5 0 2 2 5 0", "M2 8l4-5h12l4 5-10 14z M2 8h20m-10 14L8 8l4-5 4 5z", "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z M2 12h20M12 2c-6 5-6 15 0 20 6-5 6-15 0-20z"]) assert.ok(source.includes(`d="${d}"`), d);
});

// site-cubes-spec §2 (unit 4): the strips, the closing CTA, the footer and the 404 are cubes in the container, one gap below each.
const CUBE = /\brounded-card\b.*\bbg-\(--cube-surface\)/;
test("footer (owner 2026-11-30): clean on the page, no surface; the logo, then legal, cookies, copyright and the AKD credit", () => {
  const doc = render("src/components/layout/SiteFooter.tsx", "SiteFooter", {});
  const footer = doc.querySelector("footer");
  assert.match(footer.className, /\bmax-w-page\b/);
  assert.match(footer.className, /mb-\[max\(var\(--cube-gap\),env\(safe-area-inset-bottom\)\)\]/);
  const box = footer.firstElementChild;
  assert.doesNotMatch(box.className, CUBE);
  assert.doesNotMatch(footer.className + box.className, /\bbg-|shadow/);
  assert.match(box.className, /\bborder-t border-edge\b/, "one thin edge line");
  assert.equal(box.querySelectorAll("p").length, 2, "no slogan line");
  assert.deepEqual([...box.querySelectorAll('nav[aria-label="קישורים בתחתית"] > ul > li > a')].map((a) => a.textContent), ["מידע משפטי"]);
  const year = new Date().getFullYear();
  assert.ok([...box.querySelectorAll("p")].some((p) => p.textContent === `© ${year} VACAY · כל הזכויות שמורות`));
  assert.equal(box.querySelector('nav a[href="/legal"]').textContent, "מידע משפטי");
  assert.ok(box.querySelector('a[href="https://akd-web-studio.com"]'));
});

test("cubes: CtaBand (no points) sits on the page with sectionY; the dark ServiceStrip is a cube frame", () => {
  // Owner 2026-11-30: the inner-page CTA lost its panel and shadow; the home why-VACAY variant (points) is separate.
  const cta = render("src/components/sections/Blocks.tsx", "CtaBand", { title: "בואו נתכנן יחד" }).querySelector("section");
  assert.match(cta.className, /\bmax-w-page\b.*\bpy-\(--section-y\)/);
  assert.doesNotMatch(cta.outerHTML, /cube-surface|cube-shadow|rounded-card/);
  assert.equal(cta.querySelector("h2#cta-title").textContent, "בואו נתכנן יחד");
  for (const props of [{ title: "שירותים" }, {}]) {
    const outer = render("src/components/sections/ServiceStrip.tsx", "ServiceStrip", props).body.firstElementChild;
    // The services band is full width (owner: the original tilted band), not a cube in the container.
    assert.doesNotMatch(outer.className, /\bmax-w-page\b/);
    assert.match(outer.className, /\bmb-\(--cube-gap\)/, "a gap below, so the next section does not touch the strip");
  }
});

test("404 (owner 2026-11-30): a clean two-column hero, no cube; one h1, home + contact buttons, the decorative illustration, the site links", () => {
  const notFound = render("src/app/not-found.tsx", "default", {}).querySelector("section");
  assert.match(notFound.className, /\bmb-\(--cube-gap\)/);
  assert.match(notFound.className, /\bflex-col-reverse\b.*\bxl:flex-row\b/, "illustration above on mobile, the end column (left in RTL) from xl");
  assert.doesNotMatch(notFound.outerHTML, /cube-surface|cube-shadow|rounded-card/);
  assert.equal(notFound.querySelectorAll("h1").length, 1);
  assert.equal(notFound.querySelector("h1").textContent, "העמוד הזה לא נמצא.");
  const img = notFound.querySelector("img");
  assert.equal(img.getAttribute("src"), "/images/not-found-illustration.webp");
  assert.equal(img.getAttribute("alt"), "");
  assert.ok(img.hasAttribute("sizes"));
  assert.equal(notFound.lastElementChild, img);
  const buttons = [...notFound.querySelectorAll(":scope > div > div > a")].map((a) => [a.getAttribute("href"), a.textContent]);
  assert.deepEqual(buttons, [["/", "לדף הבית"], ["/contact", "יצירת קשר"]]);
  assert.deepEqual([...notFound.querySelectorAll('nav[aria-label="עמודים באתר"] a')].map((a) => a.getAttribute("href")), ["/", "/vacations", "/cruises", "/contact"]);
  assert.ok(readFileSync("public/images/not-found-illustration.webp").length > 0);
});
