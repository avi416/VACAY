// updated 2026-11-30: owner wants the moving service band back instead of the tiles
// U6b: /vacations, /cruises and their dialogs (/destinations redirects to /vacations#inspiration).
// Cases: TC-E1-321, 322, 323 (static part), 325, 326, 327, 328 (static part), 329, 331, 332, 333, 334, 335, 336, 337,
// 341, 342 (static part), 343, 344, 501 (heading while loading), 509, 513 (static part). Needs `npm run build` first.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { JSDOM } from "jsdom";
import createLoader from "./load-source.cjs";

const stubs = {
  "next/image": { __esModule: true, default: ({ fetchPriority, ...props }) => createElement("img", { ...props, fetchpriority: fetchPriority }) },
  "next/link": { __esModule: true, default: ({ href, ...props }) => createElement("a", { ...props, href: String(href) }) },
};
const load = createLoader(stubs);
const FILE = "src/components/sections/DialogTiles.tsx";
const { loadDialog, groupCards, DialogBody, vacationModules } = load(FILE);
const { vacationTiles, vacationRegions, topDestinations, vacationsCta, israelVacations } = load("src/content/vacations.ts");
const { cruiseTiles, alreadyAbroad, futureCruises, cruiseCompanies, cruisesCta } = load("src/content/cruises.ts");
const { inspirationTiles } = load("src/content/destinations.ts");
const { whatsappNumber } = load("src/content/site.ts");
const regionTiles = vacationRegions; // one regions row, shared by /vacations and /destinations

const built = (name) => {
  const file = `.next/server/app/${name}.html`;
  assert.ok(existsSync(file), `${file}: run npm run build first`);
  return new JSDOM(readFileSync(file, "utf8")).window.document;
};
const main = (doc) => doc.querySelector("main#content");
const headings = (doc) => [...main(doc).querySelectorAll("h1, h2, h3, h4, h5, h6")];
const h2s = (doc) => [...main(doc).querySelectorAll("h2")].map((h) => h.textContent.trim());
const tileButtons = (doc, title) => [...doc.getElementById(title).closest("section").querySelectorAll("article h3 > button")];

function assertOutline(doc) {
  const levels = headings(doc).map((h) => Number(h.tagName[1]));
  assert.equal(levels.filter((level) => level === 1).length, 1, "one h1");
  assert.equal(levels[0], 1, "the h1 comes first");
  levels.forEach((level, i) => assert.ok(i === 0 || level <= levels[i - 1] + 1, `heading level skips at ${i}: ${levels.join(",")}`));
}

function assertExternalLinks(doc) {
  for (const a of doc.querySelectorAll('a[href^="http"]')) {
    if (new URL(a.href).host === "wa.me" && !a.target) continue;
    assert.equal(a.getAttribute("target"), "_blank", a.href);
    assert.equal(a.getAttribute("rel"), "noopener noreferrer", a.href);
  }
}

// v2.5 Q2: headings render " · " with a no-break space before the dot; compare the words.
const sectionOrder = (doc, expected) => assert.deepEqual(h2s(doc).map((t) => t.replace(/ /g, " ")).filter((t) => expected.includes(t)), expected);

test("TC-E1-321/322/327/329: /vacations sections, 6 category buttons, regions, inspiration, CTA (no services band)", () => {
  const doc = built("vacations");
  assertOutline(doc);
  assert.equal(main(doc).querySelector("h1").textContent.replace(/\s+/g, " ").trim(), "חופשות בארץ ובעולם");
  assert.match(main(doc).textContent, /יעדים חלומיים וחוויות בלתי נשכחות/);
  // updated 2026-12-01: owner photo set - the hero shows the owner's /vacations photo.
  assert.ok(main(doc).querySelector('img[src*="vacations-owner"]'));
  sectionOrder(doc, [vacationTiles.title, israelVacations.title, vacationRegions.title, inspirationTiles.title, vacationsCta.title]);
  // "חופשות בארץ": six dialog tiles on the brand-blue placeholder (no photo of Israel yet); no testimonials while there is none.
  assert.deepEqual(tileButtons(doc, "israel-title").map((b) => b.textContent), ["אילת", "ים המלח", "הגליל", "רמת הגולן", "תל אביב", "ירושלים"]);
  // updated 2026-12-01: owner photo set: each Israel tile shows its owner photo, decorative beside its title.
  const israelImgs = [...doc.getElementById("israel-title").closest("section").querySelectorAll("img")];
  assert.deepEqual(israelImgs.map((img) => img.getAttribute("src").match(/israel-[a-z-]+\.webp/)?.[0]), ["eilat", "dead-sea", "galilee", "golan", "tel-aviv", "jerusalem"].map((id) => `israel-${id}.webp`));
  for (const img of israelImgs) assert.equal(img.getAttribute("alt"), "");
  assert.equal(doc.getElementById("testimonials-title"), null);
  // Owner 2026-11-30: "choose a region" above the services: six photo tiles that open the region dialogs.
  const regions = doc.getElementById("regions-title").closest("section");
  assert.deepEqual(tileButtons(doc, "regions-title").map((b) => b.textContent), vacationRegions.tiles.map((t) => t.title));
  assert.deepEqual(vacationRegions.tiles.map((t) => t.dialog), ["europe", "asia", "america", "middle-east", "oceania", "africa"].map((r) => `region-${r}`));
  assert.ok(regions.textContent.includes(vacationRegions.intro));
  // TileCard draws the photo as decorative (alt=""): the h3 beside it names the region.
  for (const img of regions.querySelectorAll("img")) assert.equal(img.getAttribute("alt"), "");
  // Owner 2026-11-30: the services band is gone from /vacations (it stays on / and /about).
  assert.equal(doc.getElementById("services-title"), null);
  const tiles = tileButtons(doc, "categories-title");
  assert.deepEqual(tiles.map((b) => b.textContent), vacationTiles.tiles.map((t) => t.title));
  for (const b of tiles) assert.equal(b.getAttribute("type"), "button");
  // Owner 2026-11-30: "everything for the trip" moved to the home page; the /destinations inspiration row moved in.
  assert.equal(doc.getElementById("destinations-title"), null);
  assert.equal(doc.getElementById("trip-services-title"), null);
  const services = doc.getElementById("inspiration-title").closest("section");
  assert.equal(services.id, "inspiration", "the /destinations redirect target");
  assert.match(services.className, /\bscroll-mt-24\b/);
  assert.deepEqual(tileButtons(doc, "inspiration-title").map((b) => b.textContent), inspirationTiles.tiles.map((t) => t.title));
  // No photo twice on the page (the hero, the category, region and service tiles).
  assert.equal(regions.querySelectorAll("img").length, 6);
  // updated 2026-12-01: the owner's own photos, one per region (Europe = home-europe); the dialogs keep right-place photos.
  // The src goes through the image optimizer (/_next/image?url=…&w=…&q=…): the photo is its `url`.
  assert.deepEqual([...regions.querySelectorAll("img")].map((img) => new URL(img.getAttribute("src"), "http://x").searchParams.get("url")),
    ["home-europe", "region-asia", "region-america", "region-middle-east", "region-oceania", "region-africa"].map((f) => `/images/cards/owner/${f}.webp`));
  // The Israel placeholder (one brand-blue block, data: URL) is not a photo.
  const srcs = [...main(doc).querySelectorAll("img:not([src^='data:'])")].map((img) => decodeURIComponent(img.getAttribute("src")).replace(/^.*url=([^&]+).*$/, "$1"));
  assert.deepEqual(srcs.filter((src, i) => srcs.indexOf(src) !== i), [], "a photo repeats");
  // The bottom padding is gone, so the CTA's sectionY is the one gap between them.
  assert.match(services.className, /\bpt-\(--section-y\)/);
  assert.doesNotMatch(services.className, /\bpy-/);
  const cta = doc.getElementById("cta-title").closest("section");
  for (const section of [services, cta]) assert.doesNotMatch(section.outerHTML, /bg-navy-900|rounded-card|cube-surface|shadow-/);
  assert.match(cta.className, /\bpy-\(--section-y\)/);
  assert.equal(cta.querySelector("a").getAttribute("href"), vacationsCta.action.href);
  assert.equal(doc.querySelector("[onclick], div[role=button]"), null);
  assertExternalLinks(doc);
});

test("TC-E1-509: /vacations HTML holds the tile titles but no dialog card", async () => {
  const html = readFileSync(".next/server/app/vacations.html", "utf8");
  for (const tile of vacationTiles.tiles) assert.ok(html.includes(tile.title), tile.title);
  for (const key of Object.keys(vacationModules)) {
    for (const card of (await vacationModules[key]()).dialog.cards) assert.ok(!html.includes(card.summary), `${key}: ${card.titleHe}`);
  }
});

test("TC-E1-331/334/335/336/337: /cruises sections, logo, 6 style buttons, chips, future cruises, 8 lines, CTA", () => {
  const doc = built("cruises");
  assertOutline(doc);
  assert.equal(main(doc).querySelector("h1").textContent.trim(), "עולם הקרוזים");
  // Owner 2026-11-30: the framed hero (one fixed photo) with a card of cross-fading ships to the form.
  const hero = doc.querySelector("section[data-framed-hero]");
  assert.ok(hero?.querySelector('img[fetchpriority="high"][src*="cruises-owner"]'), "the framed hero photo"); // updated 2026-12-01: owner photo set
  assert.ok(hero.querySelectorAll("[class*=_world] img").length >= 5, "the ship card");
  assert.equal(hero.querySelector("[class*=_world] a").getAttribute("href"), cruisesCta.action.href);
  sectionOrder(doc, [cruiseTiles.title, alreadyAbroad.title, futureCruises.title, cruiseCompanies.title, cruisesCta.title]);
  assert.equal(tileButtons(doc, "styles-title").length, 8); // updated 2026-12 (client request): + organized, kosher
  const abroad = [...doc.getElementById("abroad-title").closest("section").querySelectorAll("ul a")];
  // updated 2026-12-02 (client update): eight cities; each opens WhatsApp directly in a new tab, with the message about
  // that city ready (the city without its port in brackets). The number is the one the site uses (whatsappNumber).
  const cities = ["ברצלונה", "רומא", "מיאמי", "סינגפור", "ונקובר", "אתונה (פיראוס)", "אורלנדו (פורט קנברל)", "סיאטל"];
  assert.deepEqual(abroad.map((a) => a.firstChild.textContent), cities);
  for (const [index, a] of abroad.entries()) {
    const city = cities[index].replace(/ \(.*\)$/, "");
    assert.equal(a.getAttribute("href"), `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`היי, נהיה ב${city} ונשמח לבדוק שילוב של קרוז בטיול`)}`);
    assert.equal(a.getAttribute("target"), "_blank");
    assert.equal(a.getAttribute("rel"), "noopener noreferrer");
    assert.match(a.textContent, /\(נפתח בלשונית חדשה\)$/);
  }
  const future = [...doc.getElementById("future-title").closest("section").querySelectorAll("a")];
  assert.deepEqual(future.map((a) => a.getAttribute("href")), futureCruises.items.map((i) => i.link.href));
  for (const a of future) assert.match(a.getAttribute("href"), /^https:\/\/www\.princess\.com\/news\//);
  const lines = [...doc.getElementById("companies-title").closest("section").querySelectorAll("ul a")];
  assert.equal(lines.length, 8);
  assert.deepEqual(lines.map((a) => a.getAttribute("href")), cruiseCompanies.links.map((l) => l.href));
  for (const a of lines) assert.match(a.getAttribute("aria-label"), /, האתר הרשמי \(נפתח בלשונית חדשה\)$/);
  // Client update 2026-12-02: the line's description under its logo, in the same card (the <li>), outside the link.
  const cards = [...doc.getElementById("companies-title").closest("section").querySelectorAll("ul > li")];
  assert.deepEqual(cards.map((li) => li.querySelector(":scope > p")?.textContent), cruiseCompanies.links.map((l) => l.description));
  for (const li of cards) assert.equal(li.querySelector("a p"), null, "the description is not part of the link");
  // M9: every section h2 at the h2 scale (no 23px step after 60px headings); the short sections keep the cube gap (site-cubes-spec: --cube-gap replaces the section padding).
  for (const id of ["styles-title", "abroad-title", "future-title", "companies-title"]) {
    const h2 = doc.getElementById(id);
    assert.equal(h2.tagName, "H2", id);
    assert.match(h2.className, /\btext-h2\b/, id);
  }
  // Owner 2026-11-30: every section on the white page, one --section-y above it; no panel.
  for (const id of ["abroad-title", "future-title"]) assert.match(doc.getElementById(id).closest("section").className, /pt-\(--section-y\)/, id);
  assert.match(doc.getElementById("companies-title").closest("section").className, /pt-\(--section-y\)/);
  assert.match(doc.getElementById("companies-title").closest("section").querySelector("ul").className, /_lines\b/, "logo cards: 2, then 4 columns");
  assert.equal(doc.getElementById("cta-title").closest("section").querySelector("a").getAttribute("href"), cruisesCta.action.href);
  assertExternalLinks(doc);
});

test("no AKD strings on the three pages, outside the footer's build credit (owner decision; legal.test locks the footer)", () => {
  for (const name of ["vacations", "cruises"]) assert.doesNotMatch(["akd-web-studio.com", "akd-logo-white.png", "AKD Studio"].reduce((html, allowed) => html.replaceAll(allowed, ""), readFileSync(`.next/server/app/${name}.html`, "utf8")), /\bakd\b/i, name);
});

test("every dialog tile and chip maps to a loadable dialog; unknown ids reject", async () => {
  const ids = [...vacationTiles.tiles, ...israelVacations.tiles, ...cruiseTiles.tiles, ...regionTiles.tiles, ...inspirationTiles.tiles].map((t) => t.dialog)
    .concat(topDestinations.chips.map((c) => c.dialog));
  assert.equal(ids.length, 38); // updated 2026-12 (client request): + cruise-organized, cruise-kosher
  for (const id of ids) {
    const content = await loadDialog(id);
    assert.ok(content.data, id);
    if (content.kind !== "cruise") assert.equal(content.data.id, id);
  }
  for (const bad of ["vacation-nope", "vacation-israel-nope", "vacation-israel-__proto__", "region-__proto__", "other-x", "x"]) await assert.rejects(loadDialog(bad), /Unknown dialog/);
});

const body = (content, label) => new JSDOM(renderToStaticMarkup(createElement(DialogBody, { content, label, titleId: "t" }))).window.document;
const waText = (a) => {
  const url = new URL(a.getAttribute("href"));
  assert.equal(url.host, "wa.me");
  assert.equal(url.pathname, "/972506684262");
  assert.doesNotMatch(a.getAttribute("href"), /%25/, "no double encoding");
  return url.searchParams.get("text");
};

test("TC-E1-323/325/326/513: vacation dialogs: h3 title, every card (h4; ski h5 under 9 country h4), WhatsApp CTAs, no credits", async () => {
  const counts = { city: 11, beach: 12, ski: 18, couple: 10, family: 13, event: 6 }; // updated 2026-12-02 (client update): city 13 -> 11, beach 14 -> 12, couple 12 -> 10
  for (const tile of vacationTiles.tiles) {
    const content = await loadDialog(tile.dialog);
    const doc = body(content, tile.title);
    assert.equal(doc.getElementById("t").tagName, "H3");
    // updated 2026-12-01 (E5b): every card is a photo-card <button> in ul > li (title not a heading); ski: 9 country h4.
    // The per-card WhatsApp CTA lives in the details view (TripCard: dialog-content-a11y; click flow: dialog.test E5b).
    const cards = [...doc.querySelectorAll("ul > li > button[data-item]")];
    assert.equal(cards.length, counts[tile.id], tile.id);
    assert.equal(doc.querySelectorAll("h5").length, 0, `${tile.id}: card titles are not headings`);
    if (tile.id === "ski") {
      assert.equal(groupCards(content.data.cards).length, 9);
      assert.equal(doc.querySelectorAll("h4 + ul").length, 9, "a country h4 before each list");
    }
    assert.equal(doc.querySelectorAll("section:not([aria-labelledby])").length, 0, "U6b-L1: no unnamed section");
    // updated 2026-12-01 (E6 a11y, WCAG 2.5.3): the first labelledby id is the title (a card with text adds its text id).
    const ids = cards.map((b) => b.getAttribute("aria-labelledby").split(" ")[0]);
    assert.equal(new Set(ids).size, ids.length, "unique card title ids");
    cards.forEach((b, i) => assert.equal(doc.getElementById(ids[i]).textContent.replace(/\s/g, " "), content.data.cards[i].titleHe.replace(/\s/g, " ")));
    assert.doesNotMatch(doc.body.textContent, /צילום:/, `${tile.id}: credits are listed on /legal only`);
    assert.match(doc.body.textContent, /נועדו להשראה בלבד/);
  }
});

test("TC-E1-332/333: cruise dialogs: tile title as h3, 23 ships in total, seasons h3, WhatsApp CTAs", async () => {
  let total = 0;
  for (const tile of cruiseTiles.tiles) {
    const content = await loadDialog(tile.dialog);
    const doc = body(content, tile.title);
    assert.equal(doc.getElementById("t").textContent, tile.title);
    // updated 2026-12-01 (E5b): ships are photo-card buttons named by the ship; the seasons heading is an h4 under the
    // dialog h3; the ship's alt, CTA and official link live in its details (ShipCard: dialog-content-a11y).
    const ships = doc.querySelectorAll("ul > li > button[data-item]");
    // updated 2026-12 (client request): the organized and kosher windows are text only: the intro and the contact
    // line, no ship list (not even an empty <ul>) and no seasons heading.
    if (tile.id === "organized" || tile.id === "kosher") {
      assert.equal(doc.querySelectorAll("ul, h4").length, 0, tile.id);
      assert.ok(doc.body.textContent.includes(content.data.intro) && doc.body.textContent.includes("לא בטוחים מה מתאים לכם?"), tile.id);
      continue;
    }
    assert.ok(ships.length >= 3 && ships.length <= 4, tile.id);
    total += ships.length;
    assert.ok([...doc.querySelectorAll("h4")].some((h) => h.textContent === "יעדים, עונות ונמלי יציאה"));
    content.data.ships.forEach((ship, i) => {
      assert.equal(doc.getElementById(ships[i].getAttribute("aria-labelledby").split(" ")[0]).textContent, ship.name); // updated 2026-12-01 (E6 a11y): title id first
    });
  }
  assert.equal(total, 23);
});

test("TC-E1-328/342: place dialogs: image, h3, text and a WhatsApp CTA naming the place", async () => {
  const opened = [...topDestinations.chips.map((c) => [c.dialog, c.label]), ...[...regionTiles.tiles, ...inspirationTiles.tiles].map((t) => [t.dialog, t.title])];
  for (const [id, label] of opened) {
    const content = await loadDialog(id);
    const doc = body(content, label);
    assert.equal(doc.getElementById("t").textContent, content.data.title);
    assert.ok(doc.querySelector("img"));
    const cta = doc.querySelector('a[href^="https://wa.me/"]');
    assert.match(cta.textContent, /להצעה אישית בוואטסאפ/);
    assert.equal(cta.getAttribute("rel"), "noopener noreferrer");
    const text = waText(cta);
    assert.ok(text.includes(label) && text.includes(content.data.title), id);
  }
});
// TC-E1-501 while loading (the h3 outside DialogDataView) runs in jsdom in tests/dialog.test.mjs.
