// E6 U-E1 (architecture-E6 §2.2, §4): /vacations and /cruises read the managed `vacationsPage` / `cruisesPage` content
// through the data layer the pages use (the local provider + getPublished): the hero with its rotating cards, the section
// headings, the dialog lines and the CTA band. The links stay in code.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { JSDOM } from "jsdom";
import createLoader from "./load-source.cjs";

const nextCache = { cacheTag: () => {}, cacheLife: () => {}, updateTag: () => {} };
const nextImage = { __esModule: true, default: ({ src, alt }) => createElement("img", { src, alt }) };
const nextLink = { __esModule: true, default: ({ href, children, ...rest }) => createElement("a", { href, ...rest }, children) };
const { defaults } = createLoader()("src/lib/content/defaults.ts");
const vacations = createLoader()("src/content/vacations.ts");
const cruises = createLoader()("src/content/cruises.ts");
const { dialogCopy } = createLoader()("src/content/shared.ts");
const { inspirationTiles } = createLoader()("src/content/destinations.ts");
const { testimonialsSection, testimonials } = createLoader()("src/content/testimonials.ts");
const { dialog: city } = createLoader()("src/content/dialogs/vacation-city.ts");
const { cruiseDialogs } = createLoader()("src/content/dialogs/ships.ts");

const text = (el) => el.textContent.replace(/\s+/g, " ").trim();
const dom = (element) => new JSDOM(renderToStaticMarkup(element)).window.document;

/** The content layer with `docs` ({ key: data }) published through the local provider. */
function contentLayer(docs) {
  const file = path.join(mkdtempSync(path.join(tmpdir(), "pages-managed-")), ".content-dev", "content.json");
  mkdirSync(path.dirname(file));
  const stored = Object.fromEntries(Object.entries(docs).map(([key, data]) => [key, { schemaVersion: 1, key, version: 1, published: { data, updatedAt: "2026-12-01T10:00:00.000Z" }, draft: null }]));
  writeFileSync(file, JSON.stringify(stored));
  const { createLocalProvider } = createLoader()("src/lib/content/local-provider.ts");
  return createLoader({ "next/cache": nextCache, "./local-provider": { createLocalProvider: () => createLocalProvider(file) } })("src/lib/content/index.ts");
}

/** Renders a page from the published `docs`; DialogTiles is stubbed and its `copy` props are captured (the dialog body
 *  is client-only and renders below through DialogBody). */
async function renderPage(route, docs = {}) {
  process.env.CONTENT_PROVIDER = "local";
  try {
    const copies = [];
    const page = createLoader({
      "@/lib/content": contentLayer(docs),
      "next/image": nextImage,
      "next/link": nextLink,
      "@/components/sections/DialogTiles": { DialogTiles: ({ copy }) => { copies.push(copy); return null; } },
    })(`src/app/${route}/page.tsx`);
    return { doc: dom(await page.default()), copies: copies.filter(Boolean) };
  } finally {
    delete process.env.CONTENT_PROVIDER;
  }
}

const hero = (doc) => doc.querySelector("section[data-framed-hero]");
const cardNames = (doc) => [...hero(doc).querySelectorAll("img")].slice(1).map((img) => img.getAttribute("alt"));
const heading = (doc, id) => text(doc.getElementById(id));
const introOf = (doc, id) => text(doc.getElementById(id).nextElementSibling);
const ctaTitle = (doc) => text(doc.getElementById("cta-title"));
const ctaLink = (doc) => doc.getElementById("cta-title").closest("section").querySelector("a");

test("/vacations defaults: the same hero, headings, dialog notice and CTA as the in-code copy", async () => {
  const { doc, copies } = await renderPage("vacations");
  assert.equal(heading(doc, "vacations-title"), vacations.vacationsHero.title);
  assert.equal(introOf(doc, "vacations-title"), vacations.vacationsHero.intro);
  assert.equal(hero(doc).querySelector("img").getAttribute("src"), vacations.vacationsHero.image.src);
  assert.deepEqual(cardNames(doc), defaults.vacationsPage.hero.cards.map((card) => card.image.alt));
  assert.equal(heading(doc, "categories-title"), vacations.vacationTiles.title);
  assert.equal(heading(doc, "israel-title"), vacations.israelVacations.title);
  assert.equal(introOf(doc, "israel-title"), vacations.israelVacations.intro);
  assert.equal(heading(doc, "regions-title"), vacations.vacationRegions.title);
  assert.equal(introOf(doc, "regions-title"), vacations.vacationRegions.intro);
  assert.equal(heading(doc, "inspiration-title"), inspirationTiles.title);
  assert.equal(introOf(doc, "inspiration-title"), inspirationTiles.intro);
  if (testimonials.length) assert.equal(heading(doc, "testimonials-title"), testimonialsSection.title);
  assert.equal(ctaTitle(doc), vacations.vacationsCta.title);
  assert.equal(text(ctaLink(doc)), vacations.vacationsCta.action.label);
  assert.deepEqual(copies, [{ vacationNotice: dialogCopy.vacationNotice }, { vacationNotice: dialogCopy.vacationNotice }]);
});

test("/cruises defaults: the same hero, ship cards, headings, dialog lines and CTA as the in-code copy", async () => {
  const { doc, copies } = await renderPage("cruises");
  assert.equal(heading(doc, "cruises-title"), cruises.cruisesHero.title);
  assert.equal(introOf(doc, "cruises-title"), cruises.cruisesHero.intro);
  assert.deepEqual(cardNames(doc), defaults.cruisesPage.hero.cards.map((card) => card.image.alt));
  for (const [id, source] of [["styles-title", cruises.cruiseTiles], ["routes-title", cruises.cruiseRoutes], ["companies-title", cruises.cruiseCompanies], ["tips-title", cruises.cruiseTips]]) {
    assert.equal(heading(doc, id), source.title);
    assert.equal(introOf(doc, id), source.intro);
  }
  assert.equal(heading(doc, "abroad-title"), cruises.alreadyAbroad.title);
  assert.equal(introOf(doc, "abroad-title"), cruises.alreadyAbroad.text);
  assert.equal(introOf(doc, "future-title"), cruises.futureCruises.intro);
  assert.equal(ctaTitle(doc), cruises.cruisesCta.title);
  assert.deepEqual(copies, [{ seasonsTitle: dialogCopy.seasonsTitle, cruiseHelp: dialogCopy.cruiseHelp }]);
});

test("a changed vacationsPage changes the hero, cards, headings, notice and CTA; the links stay in code", async () => {
  const base = defaults.vacationsPage;
  const data = {
    ...base,
    hero: { ...base.hero, title: "חופשות חדשות", intro: "פתיח חדש", image: base.hero.cards[0].image, action: "לתכנון", cards: [{ ...base.hero.cards[1], name: "יעד חדש" }] },
    headings: { ...base.headings, israel: { title: "בארץ" }, regions: { title: "אזורים", intro: "פתיח אזורים" }, inspiration: { title: "השראה חדשה", intro: "עוד" } },
    dialogNotice: "הערה חדשה",
    cta: { title: "מדברים?", action: "בואו" },
  };
  const { doc, copies } = await renderPage("vacations", { vacationsPage: data });
  assert.equal(heading(doc, "vacations-title"), "חופשות חדשות");
  assert.equal(introOf(doc, "vacations-title"), "פתיח חדש");
  assert.equal(hero(doc).querySelector("img").getAttribute("src"), base.hero.cards[0].image.src);
  assert.match(text(hero(doc)), /יעד חדש/);
  assert.match(text(hero(doc)), /לתכנון/);
  assert.equal(heading(doc, "israel-title"), "בארץ");
  assert.equal(doc.getElementById("israel-title").nextElementSibling, null, "no intro: no empty paragraph");
  assert.equal(introOf(doc, "regions-title"), "פתיח אזורים");
  assert.equal(heading(doc, "inspiration-title"), "השראה חדשה");
  assert.equal(ctaTitle(doc), "מדברים?");
  assert.equal(text(ctaLink(doc)), "בואו");
  assert.equal(ctaLink(doc).getAttribute("href"), vacations.vacationsCta.action.href);
  assert.deepEqual(copies[0], { vacationNotice: "הערה חדשה" });
});

test("a changed cruisesPage changes the hero, headings, dialog lines and CTA", async () => {
  const base = defaults.cruisesPage;
  const data = {
    ...base,
    hero: { ...base.hero, title: "קרוזים חדשים" },
    headings: { ...base.headings, routes: { title: "מסלולים", intro: "פתיח מסלולים" }, alreadyAbroad: { title: "בחו״ל?", intro: "פתיח חדש" }, tips: { title: "טיפים" } },
    seasonsTitle: "עונות",
    cruiseHelp: "עזרה",
    cta: { title: "יוצאים להפלגה?", action: "דברו איתנו" },
  };
  const { doc, copies } = await renderPage("cruises", { cruisesPage: data });
  assert.equal(heading(doc, "cruises-title"), "קרוזים חדשים");
  assert.equal(introOf(doc, "routes-title"), "פתיח מסלולים");
  assert.equal(heading(doc, "abroad-title"), "בחו״ל?");
  assert.equal(introOf(doc, "abroad-title"), "פתיח חדש");
  assert.equal(doc.getElementById("tips-title").nextElementSibling, null);
  assert.equal(ctaTitle(doc), "יוצאים להפלגה?");
  assert.deepEqual(copies, [{ seasonsTitle: "עונות", cruiseHelp: "עזרה" }]);
});

test("a hidden hero card is not rendered and the cards follow `order`", async () => {
  const base = defaults.vacationsPage;
  const [a, b, c] = base.hero.cards;
  const cards = [{ ...a, order: 2 }, { ...b, order: 0 }, { ...c, order: 1, visible: false, name: "מוסתר" }];
  const { doc } = await renderPage("vacations", { vacationsPage: { ...base, hero: { ...base.hero, cards } } });
  assert.deepEqual(cardNames(doc), [b.image.alt, a.image.alt]);
  assert.doesNotMatch(text(hero(doc)), /מוסתר/);
});

test("DialogBody: the page's copy replaces the dialog lines; without it the in-code text stays", () => {
  const { DialogBody } = createLoader()("src/components/sections/DialogTiles.tsx");
  const body = (content, copy) => text(dom(createElement(DialogBody, { content, label: "x", titleId: "t", copy })).body);
  const vacation = { kind: "vacation", data: city };
  const cruise = { kind: "cruise", data: Object.values(cruiseDialogs)[0] };
  assert.match(body(vacation), new RegExp(dialogCopy.vacationNotice));
  assert.match(body(vacation, { vacationNotice: "הערה חדשה" }), /הערה חדשה/);
  assert.doesNotMatch(body(vacation, { vacationNotice: "הערה חדשה" }), new RegExp(dialogCopy.vacationNotice));
  assert.ok(body(cruise).includes(dialogCopy.seasonsTitle) && body(cruise).includes(dialogCopy.cruiseHelp));
  const changed = body(cruise, { seasonsTitle: "עונות", cruiseHelp: "עזרה" });
  assert.ok(changed.includes("עונות") && changed.includes("עזרה") && !changed.includes(dialogCopy.cruiseHelp));
});
