// E4-04: the public pages read published content. Tested at the data layer the pages use (getPublished + the
// hires-media mappers), not with a build: `next build` runs with NODE_ENV=production, where the local provider throws.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import createLoader from "./load-source.cjs";

const nextCache = { cacheTag: () => {}, cacheLife: () => {}, updateTag: () => {} };
const { defaults } = createLoader()("src/lib/content/defaults.ts");
const media = createLoader()("src/lib/hires-media.ts");
const doc = (key, data) => ({ schemaVersion: 1, key, version: 1, published: { data, updatedAt: "2026-11-30T10:00:00.000Z" }, draft: null });

/** index.ts with CONTENT_PROVIDER=local over a `.content-dev/content.json` fixture in a temp folder. */
function publishedFrom(fixture) {
  const file = path.join(mkdtempSync(path.join(tmpdir(), "public-content-")), ".content-dev", "content.json");
  mkdirSync(path.dirname(file));
  writeFileSync(file, JSON.stringify(fixture));
  process.env.CONTENT_PROVIDER = "local";
  const { createLocalProvider } = createLoader()("src/lib/content/local-provider.ts");
  const load = createLoader({ "next/cache": nextCache, "./local-provider": { createLocalProvider: () => createLocalProvider(file) } });
  return load("src/lib/content/index.ts").getPublished;
}

test("a hidden vacation category never reaches the tiles, and the tiles follow `order`", async () => {
  const data = defaults.vacationCategories.map((item) => ({ ...item, visible: item.id !== "ski", order: item.id === "city" ? 10 : item.order }));
  const getPublished = publishedFrom({ vacationCategories: doc("vacationCategories", data) });
  try {
    const tiles = media.managedTiles(await getPublished("vacationCategories"), media.categoryPhotos);
    assert.equal(tiles.some((tile) => tile.id === "ski" || tile.dialog === "vacation-ski"), false);
    assert.deepEqual(tiles.map((tile) => tile.id), ["beach", "couple", "family", "event", "city"]);
    // The tile carries the dialog id only, never the dialog body (the client grid loads it).
    assert.equal(typeof tiles[0].dialog, "string");
  } finally {
    delete process.env.CONTENT_PROVIDER;
  }
});

test("an edited dialog is sent inline; unchanged ones keep their lazy chunk", async () => {
  const data = defaults.vacationCategories.map((item) => (item.id === "city" ? { ...item, dialog: { ...item.dialog, intro: "פתיח חדש" } } : item));
  const getPublished = publishedFrom({ vacationCategories: doc("vacationCategories", data) });
  try {
    const { contents } = media.changedDialogs("vacation", await getPublished("vacationCategories"), defaults.vacationCategories);
    assert.deepEqual(Object.keys(contents), ["vacation-city"]);
    assert.equal(contents["vacation-city"].data.intro, "פתיח חדש");
  } finally {
    delete process.env.CONTENT_PROVIDER;
  }
  assert.deepEqual(media.changedDialogs("vacation", defaults.vacationCategories, defaults.vacationCategories), {});
});

test("with the default provider the page data is the in-code content (dialog ids as before)", async () => {
  delete process.env.CONTENT_PROVIDER;
  const { getPublished } = createLoader({ "next/cache": nextCache })("src/lib/content/index.ts");
  const tiles = media.managedTiles(await getPublished("vacationCategories"), media.categoryPhotos);
  assert.deepEqual(tiles.map((tile) => tile.dialog), ["vacation-city", "vacation-beach", "vacation-ski", "vacation-couple", "vacation-family", "vacation-event"]);
  assert.deepEqual(tiles.map((tile) => tile.image), Object.values(media.categoryPhotos));
  const places = await getPublished("places");
  assert.ok(places.filter((place) => place.kind === "region").every((place) => place.dialog.id === `region-${place.id}`));
});

// updated 2026-11-30: E4-04b, the item's own image (an owner upload) wins over the mapping.
test("withPhotos never throws: own image, else mapped photo, else the placeholder", () => {
  const own = { src: "/images/own.webp", alt: "", width: 10, height: 10 };
  const tiles = media.withPhotos([{ id: "city", title: "א" }, { id: "new-a", title: "ב", image: own }, { id: "new-b", title: "ג" }], media.categoryPhotos);
  assert.deepEqual(tiles.map((tile) => tile.image), [media.categoryPhotos.city, own, media.placeholderPhoto]);
  assert.doesNotThrow(() => media.withPhotos([{ id: "unknown", title: "ד" }]));
});

test("E4-04b an uploaded image on a mapped category shows; without one the mapping; neither, the placeholder", () => {
  const upload = { src: "/uploads-dev/0123456789abcdef0123456789abcdef.webp", alt: "העלאה של הבעלים", width: 1200, height: 800 };
  const items = defaults.vacationCategories.map((item) => (item.id === "city" ? { ...item, image: upload } : item));
  const tiles = media.managedTiles([...items, { id: "new-cat", title: "חדש", dialog: { id: "vacation-new" } }], media.categoryPhotos);
  const byId = Object.fromEntries(tiles.map((tile) => [tile.id, tile.image]));
  assert.equal(byId.city, upload, "the owner's upload wins over the mapping");
  assert.equal(byId.beach, media.categoryPhotos.beach, "no own image: the mapping");
  assert.equal(byId["new-cat"], media.placeholderPhoto, "neither: the placeholder");
  // The defaults carry no small duplicate where a mapping exists, so they render the mapped photos exactly.
  for (const [list, photos] of [[defaults.vacationCategories, media.categoryPhotos], [defaults.cruiseCategories, media.cruiseStylePhotos]]) {
    for (const item of list) if (Object.hasOwn(photos, item.id)) assert.equal(item.image, undefined, item.id);
  }
});

test("the public pages read managed content through getPublished, not from src/content lists", () => {
  for (const file of ["src/app/page.tsx", "src/app/vacations/page.tsx", "src/app/cruises/page.tsx"]) {
    const source = readFileSync(file, "utf8");
    assert.match(source, /await (Promise\.all\(\[\s*)?getPublished\(/, file);
    assert.doesNotMatch(source, /\b(vacationTiles|cruiseTiles|cruiseRoutes|inspirationTiles|faqItems|testimonials|aboutIntro)\.(tiles|items|links|chips|paragraphs)\b/, file);
  }
});

test("E4-R1c the home hero title: the owner's one break gives two lines; without one, one balanced line", async () => {
  const { createElement } = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const stub = (tag) => ({ __esModule: true, default: ({ src, href, alt, children, className }) => createElement(tag, { src, href, alt, className }, children) });
  const { HomeHero } = createLoader({ "next/image": stub("img"), "next/link": stub("a") })("src/components/sections/HomeHero.tsx");
  // updated 2026-12-01: E6 U-D, HomeHero also takes the managed world cards (homePage.features).
  const h1 = (title) => renderToStaticMarkup(createElement(HomeHero, { hero: { ...defaults.home.hero, title }, features: defaults.homePage.features })).match(/<h1[^>]*>.*?<\/h1>/)[0];
  // renderToStaticMarkup omits the <!-- --> text separator that the streamed build HTML carries; the built h1 is compared separately.
  assert.equal(h1(defaults.home.hero.title), '<h1 id="hero-title" class="headline"><span class="line">מתכננים יחד את </span><span class="line">החופשה הבאה</span></h1>');
  assert.equal(h1("שורה א\nשורה ב").match(/class="line"/g).length, 2, "an edited title keeps its break");
  assert.equal(h1("כותרת חדשה בשורה אחת"), '<h1 id="hero-title" class="headline text-balance">כותרת חדשה בשורה אחת</h1>');
});
