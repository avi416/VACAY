// Dialog content (U5b): TC-E1-514 (automated part, axe without color-contrast), 333, 511, 512 (static), 513 (per card), 604.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { JSDOM, VirtualConsole } from "jsdom";
import axe from "axe-core";
import createLoader from "./load-source.cjs";

const TRIP = "src/components/sections/TripCard.tsx";
const SHIP = "src/components/sections/ShipCard.tsx";
const VACATIONS = ["beach", "city", "couple", "event", "family", "ski"].map((name) => `src/content/dialogs/vacation-${name}.ts`);

test("TC-E1-514: the card files exist", () => {
  for (const file of [TRIP, SHIP, "src/content/dialogs/ships.ts", ...VACATIONS]) assert.ok(existsSync(file), file);
});

const load = createLoader();
const { TripCard } = load(TRIP);
const { ShipCard } = load(SHIP);
const { ships } = load("src/content/dialogs/ships.ts");
const trips = VACATIONS.flatMap((file) => load(file).dialog.cards);

/** One dialog-like document: h3 heading, then the h4 cards. */
function page(cards) {
  const body = renderToStaticMarkup(createElement("main", null,
    createElement("h1", null, "עמוד"), createElement("h2", null, "קטע"),
    createElement("section", { "aria-labelledby": "d" }, createElement("h3", { id: "d" }, "דיאלוג"), ...cards)));
  return new JSDOM(`<!doctype html><html lang="he" dir="rtl"><head><title>t</title></head><body>${body}</body></html>`,
    { runScripts: "outside-only", virtualConsole: new VirtualConsole() });
}

async function audit(dom) {
  dom.window.eval(axe.source);
  const result = await dom.window.axe.run(dom.window.document, {
    runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
    rules: { "color-contrast": { enabled: false } },
  });
  return result.violations.map(({ id, nodes }) => ({ id, elements: nodes.slice(0, 3).map((node) => node.html) }));
}

test("TC-E1-514: axe finds no violations in the 70 trip cards", async () => {
  assert.equal(trips.length, 70); // updated 2026-12-02 (client update): 76 without London, Tokyo, and Maldives and Bali (twice)
  const dom = page(trips.map((card) => createElement(TripCard, { key: card.id + card.titleHe, card })));
  try { const v = await audit(dom); assert.equal(v.length, 0, JSON.stringify(v)); } finally { dom.window.close(); }
});

test("TC-E1-514: axe finds no violations in the 23 ship cards", async () => {
  assert.equal(ships.length, 23);
  const dom = page(ships.map((ship) => createElement(ShipCard, { key: ship.id, ship })));
  try { const v = await audit(dom); assert.equal(v.length, 0, JSON.stringify(v)); } finally { dom.window.close(); }
});

const doc = (element) => new JSDOM(renderToStaticMarkup(element)).window.document;
const external = (a) => a.getAttribute("target") === "_blank" && a.getAttribute("rel") === "noopener noreferrer" && /נפתח בלשונית חדשה/.test(a.textContent);

test("TC-E1-333 / 604 / 511: ship card: alt = name, company in an LTR island, CTA to WhatsApp, official link", () => {
  for (const ship of ships) {
    const d = doc(createElement(ShipCard, { ship }));
    assert.equal(d.querySelector("img").getAttribute("alt"), ship.name);
    assert.equal(d.querySelector("h4").textContent, ship.name);
    assert.ok(d.querySelector("h4 bdi"));
    assert.equal(d.querySelector('p[lang="en"] > bdi[dir="ltr"]').textContent, ship.company);
    const links = [...d.querySelectorAll("a")];
    assert.ok(links.every(external), `${ship.id}: every link opens safely in a new tab`);
    const cta = links.find((a) => a.textContent.startsWith("להצעה לקרוז הזה בוואטסאפ"));
    assert.match(cta.getAttribute("href"), /^https:\/\/wa\.me\/972506684262\?text=/);
    assert.match(decodeURIComponent(cta.getAttribute("href")), new RegExp(`קרוז: ${ship.name}`));
    assert.equal(links.some((a) => a.textContent.startsWith("מידע רשמי מחברת השייט")), Boolean(ship.officialUrl));
  }
});

test("TC-E1-513 / 338 (owner, credits list): no credit on a ship card; the attribution lives on /legal#photo-credits", () => {
  for (const ship of ships) {
    const text = doc(createElement(ShipCard, { ship })).body.textContent;
    assert.doesNotMatch(text, /צילום:|Wikimedia Commons/, ship.id);
    assert.equal(text.includes(ship.image.credit.author), false, `${ship.id}: no author on the card`);
  }
});

test("TC-E1-512 / 513: trip card: h4, English name, <details> with host-name sources and no credit, CTA", () => {
  for (const card of trips) {
    const d = doc(createElement(TripCard, { card }));
    const nbsp = (text) => text.replace(/ · /g, " · "); // v2.5 Q2 separator rule
    assert.equal(d.querySelector("h4").textContent, nbsp(card.titleHe));
    assert.equal(d.querySelector("img").getAttribute("alt"), card.image.alt);
    if (card.titleEn) assert.equal(d.querySelector('p[lang="en"] > bdi[dir="ltr"]').textContent, nbsp(card.titleEn));
    if (card.more) {
      assert.equal(d.querySelector("details > summary").textContent, "עוד על החוויה");
      for (const source of card.more.sources ?? []) {
        const a = d.querySelector(`details a[href="${source.href}"]`);
        assert.ok(a && external(a), `${card.id}: ${source.href}`);
        assert.equal(a.querySelector("bdi").textContent, source.label);
      }
    }
    assert.doesNotMatch(d.body.textContent, /צילום:/, `${card.id}: no credit on the card (owner)`);
    const cta = [...d.querySelectorAll("a")].find((a) => a.textContent.startsWith("להצעה בוואטסאפ"));
    assert.ok(cta && external(cta));
    assert.match(cta.getAttribute("href"), /^https:\/\/wa\.me\/972506684262\?text=/);
  }
});

test("TC-E1-601: card photos are capped at their natural width and frame ratio", () => {
  // updated 2026-12-01: the dialog-photo work re-cropped photo-21 (800x275 -> 489px) to the 3:4 photo-21-portrait 495x660 -> 495px.
  const ship21 = ships.find((ship) => ship.image.src.endsWith("photo-21-portrait.webp"));
  const img = doc(createElement(ShipCard, { ship: ship21 })).querySelector("img");
  assert.match(img.getAttribute("style"), /max-inline-size:\s*495px/);
  // updated 2026-12-01 (owner, speed): sizes is the shown width - the screen on a phone, the cap above it.
  assert.equal(img.getAttribute("sizes"), "(max-width: 495px) 100vw, 495px");
  for (const card of trips) {
    const max = Math.min(720, card.image.width, Math.round(card.image.height * 1.5));
    assert.equal(doc(createElement(TripCard, { card })).querySelector("img").getAttribute("sizes"), `(max-width: ${max}px) 100vw, ${max}px`);
  }
});
