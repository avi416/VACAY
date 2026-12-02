// E6 U-A (architecture-E6 §2.2): the page content defaults equal the static values the site shows today, by reference,
// and carry no data: URL and no personal data.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import createLoader from "./load-source.cjs";

const load = createLoader();
const { pageDefaults: pages } = load("src/lib/content/pages-model.ts");
const shared = load("src/content/shared.ts");
const home = load("src/content/home.ts");
const vacations = load("src/content/vacations.ts");
const cruises = load("src/content/cruises.ts");
const contact = load("src/content/contact.ts");
const { faqTitle } = load("src/content/faq.ts");
const { testimonialsSection } = load("src/content/testimonials.ts");
const { inspirationTiles } = load("src/content/destinations.ts");
const { ships } = load("src/content/dialogs/ships.ts");
const { dialog: beach } = load("src/content/dialogs/vacation-beach.ts");
const { dialog: city } = load("src/content/dialogs/vacation-city.ts");
const { dialog: ski } = load("src/content/dialogs/vacation-ski.ts");
const { aboutPhoto, featurePhotos, heroPhoto } = load("src/lib/hires-media.ts");
const { site } = load("src/content/site.ts");

const bare = (items) => items.map(({ id, order, visible, ...rest }, index) => {
  assert.equal(order, index, `${id}: order`);
  assert.equal(visible, true, `${id}: visible`);
  assert.match(id, /^[a-z0-9-]{1,60}$/);
  return rest;
});
const uniqueIds = (items) => assert.equal(new Set(items.map((item) => item.id)).size, items.length);
const headingOf = ({ title, intro }) => (intro === undefined ? { title } : { title, intro });

test("homePage defaults equal the static home content", () => {
  const page = pages.homePage;
  for (const logo of ["vacay", "cruises"]) {
    const feature = home.homeFeatures.find((item) => item.logo === logo);
    assert.deepEqual(page.features[logo], { title: feature.title, action: feature.action.label, image: featurePhotos[logo] });
  }
  uniqueIds(page.services);
  assert.deepEqual(bare(page.services).map(({ icon, label, type, topic }) => ({ icon, label, href: shared.contactHref(type, topic) })), shared.services);
  assert.equal(page.explore.title, home.homeExplore.title);
  assert.equal(page.explore.intro, home.homeExplore.intro);
  assert.ok(page.explore.tiles.every((tile) => tile.image === undefined), "explore tiles keep homeTilePhotos");
  assert.deepEqual(
    bare(page.explore.tiles).map(({ type, topic, ...tile }) => ({ ...tile, href: shared.contactHref(type, topic) })),
    home.homeExplore.tiles.map(({ title, text, href }) => ({ title, text, href })),
  );
  assert.deepEqual(page.explore.tiles.map((tile) => tile.id), home.homeExplore.tiles.map((tile) => tile.id));
  // updated 2026-12-01: owner about photo (aboutPhoto in hires-media, rendered by page.tsx).
  assert.deepEqual(page.aboutImage, aboutPhoto);
  // updated 2026-12-01 (E6 U-D): page.tsx renders the managed copy (`homePage.aboutImage`, default aboutPhoto above).
  assert.match(readFileSync("src/app/page.tsx", "utf8"), /src=\{page\.aboutImage\.src\}/);
  assert.equal(page.whyAction, home.homeWhy.action.label);
  assert.equal(page.faqTitle, faqTitle);
  uniqueIds(page.benefits);
  assert.deepEqual(bare(page.benefits), shared.benefits);
});

test("vacationsPage defaults equal the static /vacations content", () => {
  const page = pages.vacationsPage;
  const { hero } = page;
  assert.deepEqual({ title: hero.title, intro: hero.intro, image: hero.image }, vacations.vacationsHero);
  assert.equal(hero.action, vacations.vacationsCta.action.label);
  // updated 2026-12-01 (E6 U-E1): VacationsHero.tsx takes the cards as props now; the six picks it had are pinned here.
  const dialogs = { city, beach, ski };
  const picks = [["city", "japan"], ["beach", "beach-mexico"], ["ski", "madonna"], ["beach", "beach-bahamas"], ["city", "austria"]]; // updated 2026-12-02 (client update): without Bali
  // updated 2026-12-02 (client update): Tokyo left the city dialog, so the "יפן" card has its own photo reference.
  assert.deepEqual(bare(hero.cards), picks.map(([d, id]) => {
    if (id === "japan") return { name: "יפן", image: vacations.heroJapanPhoto };
    const card = dialogs[d].cards.find((item) => item.id === id);
    return { name: card.titleHe.split(" · ")[0], image: card.image };
  }));
  assert.deepEqual(hero.cards.map((card) => card.id), picks.map(([, id]) => id));
  assert.deepEqual(page.headings, {
    categories: headingOf(vacations.vacationTiles),
    israel: headingOf(vacations.israelVacations),
    regions: headingOf(vacations.vacationRegions),
    inspiration: headingOf(inspirationTiles),
    testimonials: headingOf(testimonialsSection),
  });
  assert.equal(page.dialogNotice, shared.dialogCopy.vacationNotice);
  assert.deepEqual(page.cta, { title: vacations.vacationsCta.title, action: vacations.vacationsCta.action.label });
});

test("cruisesPage defaults equal the static /cruises content", () => {
  const page = pages.cruisesPage;
  const { hero } = page;
  assert.deepEqual({ title: hero.title, intro: hero.intro, image: hero.image }, cruises.cruisesHero);
  assert.equal(hero.action, cruises.cruisesCta.action.label);
  // updated 2026-12-01 (E6 U-E1): cruises/page.tsx reads the cards from cruisesPage now (no heroShips); the six licensed
  // ships it had are pinned here, with the licence check heroShips made.
  const ids = ["norwegian-bliss", "scarlet-lady", "celebrity-beyond", "viking-star", "celebrity-ascent", "explora-i"];
  for (const card of hero.cards) assert.ok(card.image.credit?.license.trim(), `${card.id}: a licensed ship photo`);
  assert.deepEqual(hero.cards.map((card) => card.id), ids);
  assert.deepEqual(bare(hero.cards), ids.map((id) => {
    const ship = ships.find((item) => item.id === id);
    return { name: ship.name, image: ship.image };
  }));
  assert.deepEqual(page.headings, {
    styles: headingOf(cruises.cruiseTiles),
    routes: headingOf(cruises.cruiseRoutes),
    alreadyAbroad: { title: cruises.alreadyAbroad.title },
    future: headingOf(cruises.futureCruises),
    companies: headingOf(cruises.cruiseCompanies),
    tips: headingOf(cruises.cruiseTips),
  });
  assert.equal(page.seasonsTitle, shared.dialogCopy.seasonsTitle);
  assert.equal(page.cruiseHelp, shared.dialogCopy.cruiseHelp);
  assert.deepEqual(page.cta, { title: cruises.cruisesCta.title, action: cruises.cruisesCta.action.label });
});

test("contactPage defaults equal the static /contact content", () => {
  const page = pages.contactPage;
  // updated 2026-12-01 (E6 U-E2): ContactHero now reads contactPage.hero, so the source pins moved to the rendered
  // check (tests/contact-managed.test.mjs); the defaults below still pin Lofoten and the Seychelles card.
  assert.deepEqual(page.hero, {
    title: contact.contactHero.title,
    intro: contact.contactHero.intro,
    image: heroPhoto("/images/hero/home-lofoten.webp"),
    cardImage: beach.cards.find((card) => card.id === "beach-seychelles").image,
  });
  assert.deepEqual(page.form, { title: contact.inquiry.title, intro: contact.inquiry.intro, submit: contact.inquiry.submit });
  const { aside } = page;
  uniqueIds(aside.items);
  assert.deepEqual(
    { title: aside.title, items: bare(aside.items).map((item) => item.text), action: aside.action, message: aside.message },
    { title: contact.contactAside.title, items: contact.contactAside.items, action: contact.contactAside.cta.label, message: contact.contactAside.cta.message },
  );
  const { quick } = page;
  uniqueIds(quick.topics);
  assert.deepEqual(
    { title: quick.title, intro: quick.intro, topics: bare(quick.topics).map((item) => item.label) },
    { title: contact.quickContact.title, intro: contact.quickContact.intro, topics: [...contact.quickContact.topics] },
  );
});

/** Every [key, string] pair in a value, at any depth. */
function* strings(value, key = "") {
  if (typeof value === "string") yield [key, value];
  else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) yield* strings(v, k);
}

test("no data: URL and no personal data in the page defaults", () => {
  const businessDigits = site.phone.e164.replace(/\D/g, "");
  const PERSONAL_KEYS = /^(email|e-?mail|phone|tel|mobile|address|uid|updatedBy|name[A-Z]\w*)$/i;
  for (const [key, page] of Object.entries(pages)) {
    const json = JSON.stringify(page);
    assert.ok(!/data:/i.test(json), `${key}: data: URL`);
    assert.ok(!/[\w.+-]+@[\w-]+\.[\w.]+/.test(json), `${key}: email address`);
    for (const [field, text] of strings(page)) {
      assert.ok(!PERSONAL_KEYS.test(field), `${key}: personal field ${field}`);
      if (/^(https?:\/\/|\/)/.test(text)) continue; // URLs and paths carry photo ids, not phones
      for (const match of text.match(/\+?\d[\d\s-]{7,}\d/g) ?? []) {
        const digits = match.replace(/\D/g, "");
        assert.ok(digits === businessDigits || `972${digits.slice(1)}` === businessDigits, `${key}: phone number ${match}`);
      }
    }
  }
});
