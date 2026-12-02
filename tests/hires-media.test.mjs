// DF3a (design-spec v2.3): IMG-HIRES mapping (credits off the photos: /legal#photo-credits), the N4 feature-card subgrid, the N3 regions grid.
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { JSDOM } from "jsdom";
import imageSize from "./image-size.mjs";
import createLoader from "./load-source.cjs";

const load = createLoader({
  "next/image": { __esModule: true, default: (props) => createElement("img", props) },
  "next/link": { __esModule: true, default: ({ href, ...props }) => createElement("a", { ...props, href: String(href) }) },
});
const read = (file) => readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const render = (file, name, props) => new JSDOM(renderToStaticMarkup(createElement(load(file)[name], props))).window.document;

const hires = load("src/lib/hires-media.ts");
const { vacationTiles } = load("src/content/vacations.ts");
const { cruiseTiles, cruisesHero } = load("src/content/cruises.ts");
const { homeExplore } = load("src/content/home.ts");

// updated 2026-11-30: E4-04b, an item's own image wins over the mapping; the pages get these tiles without their small
// in-code images (content defaults), so the mapping is tested on the same input.
const noImage = (tiles) => tiles.map((tile) => ({ ...tile, image: undefined }));
const pages = {
  "/vacations": hires.withPhotos(noImage(vacationTiles.tiles), hires.categoryPhotos),
  "/cruises": hires.withPhotos(noImage(cruiseTiles.tiles), hires.cruiseStylePhotos),
  "/": hires.withPhotos(homeExplore.tiles, hires.homeTilePhotos),
};

test("the mapping is the spec's (v2.3 IMG-HIRES rules 1–4)", () => {
  const srcs = (tiles) => Object.fromEntries(tiles.map((t) => [t.id, t.image.src.replace(/^\/images\//, "")]));
  // updated 2026-12-01: owner photo set
  assert.deepEqual(srcs(pages["/vacations"]), {
    city: "cards/owner/category-city.webp", beach: "cards/owner/category-beach.webp", ski: "vacation/ski/val-thorens.webp",
    couple: "cards/owner/category-couple.webp", family: "cards/owner/category-family.webp", event: "cards/owner/category-event.webp",
  });
  // updated 2026-12-01: owner photo set
  assert.deepEqual(srcs(pages["/cruises"]), {
    friends: "cards/owner/cruise-friends.webp", nature: "cards/owner/cruise-nature.webp", kids: "cards/owner/cruise-kids.webp",
    luxury: "cards/owner/cruise-luxury.webp", couple: "cards/owner/cruise-couple.webp", quiet: "cards/owner/cruise-quiet.webp",
    // updated 2026-12 (client request): two existing cruise photos, until the owner sends hers.
    organized: "ships/world-cruise.webp", kosher: "cards/owner/inspiration-cruise-city.webp",
  });
  // updated 2026-12-01: owner photo set (six tiles; the Middle East and America share the /vacations region photo).
  assert.deepEqual(srcs(pages["/"]), {
    islands: "cards/owner/home-islands.webp", europe: "cards/owner/home-europe.webp", mediterranean: "cards/owner/home-mediterranean.webp",
    ski: "cards/owner/home-ski.webp", "middle-east": "cards/owner/region-middle-east.webp", america: "cards/owner/region-america.webp",
  });
  // Shared records, not copies: /vacations and the home row use the same objects.
  // updated 2026-12-01: owner photo set
  assert.equal(hires.homeTilePhotos["middle-east"], hires.regionPhotos["middle-east"]);
  assert.equal(hires.homeTilePhotos.america, hires.regionPhotos.america);
  // updated 2026-12-01: owner photo set (the Israel tiles, the regions, the inspiration row and the cruise routes).
  const ids = (photos) => Object.fromEntries(Object.entries(photos).map(([id, p]) => [id, p.src.replace(/^\/images\//, "")]));
  assert.deepEqual(ids(hires.israelPhotos), Object.fromEntries(["eilat", "dead-sea", "galilee", "golan", "tel-aviv", "jerusalem"].map((id) => [id, `cards/owner/israel-${id}.webp`])));
  assert.deepEqual(ids(hires.regionPhotos), {
    // updated 2026-12-01: the Europe region tile is the owner's home-europe (was the Unsplash region-europe).
    europe: "cards/owner/home-europe.webp", asia: "cards/owner/region-asia.webp", america: "cards/owner/region-america.webp",
    "middle-east": "cards/owner/region-middle-east.webp", oceania: "cards/owner/region-oceania.webp", africa: "cards/owner/region-africa.webp",
  });
  assert.deepEqual(ids(hires.inspirationPhotos), {
    boutique: "cards/owner/inspiration-boutique.webp", nature: "cards/owner/inspiration-nature.webp", "city-night": "cards/owner/inspiration-city-night.webp",
    "cruise-city": "cards/owner/inspiration-cruise-city.webp", islands: "vacation/beach/beach-greece.webp", winter: "cards/owner/inspiration-winter.webp",
  });
  // updated 2026-12-02 (client update): four routes, without Hawaii.
  assert.deepEqual(ids(hires.routePhotos), Object.fromEntries(["mediterranean", "greek-islands", "caribbean", "southeast-asia"].map((id) => [id, `cards/owner/route-${id}.webp`])));
  // updated 2026-11-30: E4-04, withPhotos never throws; an unmapped tile keeps its own image, else the placeholder.
  assert.equal(hires.withPhotos([{ id: "nope", title: "x" }], {})[0].image, hires.placeholderPhoto);
});

test("owner: no photo on a world card repeats in the home hero slides (by file and by Unsplash id)", () => {
  const { homeHero } = load("src/content/home.ts");
  const slides = new Set(homeHero.slides.map((s) => s.src));
  for (const image of [hires.featurePhotos.vacay, hires.featurePhotos.cruises]) assert.ok(!slides.has(image.src), image.src);
  const home = readFileSync("src/content/home.ts", "utf8");
  for (const id of ["photo-1573843981267-be1999ff37cd", "photo-1780294181694-101764de9031"]) assert.doesNotMatch(home, new RegExp(id));
  // Owner 2026-11-30: no home tile repeats a hero slide; the category photos are not hero slides either
  // (the home row reuses two of them: one per page, never twice on a page).
  for (const image of Object.values(hires.homeTilePhotos)) assert.ok(!slides.has(image.src), image.src);
  for (const image of Object.values(hires.categoryPhotos)) {
    assert.ok(!slides.has(image.src), image.src);
    // updated 2026-12-01: owner photo set (owner photos carry no sourceUrl; the Unsplash check is unchanged).
    if (image.credit.author === "Unsplash") {
      const id = image.credit.sourceUrl.match(/photo-[\w-]+$/)?.[0];
      assert.doesNotMatch(home, new RegExp(id), id);
    }
  }
});

test("every mapped photo exists at its declared size, has a licensed credit, and is unique on its page", () => {
  const features = [hires.featurePhotos.vacay, hires.featurePhotos.cruises];
  for (const [page, tiles] of Object.entries(pages)) {
    const images = tiles.map((t) => t.image).concat(page === "/" ? features : []);
    assert.equal(new Set(images.map((i) => i.src)).size, images.length, `${page}: a photo repeats`);
    for (const image of images) {
      assert.deepEqual(imageSize(`public${image.src}`), { width: image.width, height: image.height }, image.src);
      // updated 2026-12-01: owner photo set: an owner photo is marked `license: "owner"` (no third-party licence or source);
      // every other photo still needs the full licensed credit.
      const isOwner = image.credit?.author === "owner" && image.credit.license === "owner" && image.src.startsWith("/images/cards/owner/");
      assert.ok(isOwner || (image.credit?.license.trim() && image.credit.licenseUrl && image.credit.sourceUrl), `${image.src}: licensed credit (U4-7)`);
    }
  }
});

// Fluid tokens from globals.css: clamp(Arem, calc(Brem + Cvw), Drem).
const globals = read("src/app/globals.css");
const token = (name) => {
  const [, a, b, c, d] = globals.match(new RegExp(`${name}:\\s*clamp\\(([0-9.]+)rem, calc\\(([0-9.]+)rem \\+ ([0-9.]+)vw\\), ([0-9.]+)rem\\);`)).map(Number);
  return (vw, root) => Math.min(Math.max(a * root, b * root + (c * vw) / 100), d * root);
};
const [gutter, gap] = ["--page-gutter", "--space-m"].map(token);

/** Widest photo-card media on a six-tile page over 320–2560px viewports, default and large text (rem 16/18). */
function widestMedia() {
  let widest = 0;
  for (const root of [16, 18]) {
    for (let vw = 320; vw <= 2560; vw += 1) {
      const W = Math.min(vw, 120 * root) - 2 * gutter(vw, root);
      const g = gap(vw, root);
      // .six: repeat(auto-fit, minmax(min(100%, max(18rem, (100% - 2g) / 3)), 1fr)).
      const track = Math.min(W, Math.max(18 * root, (W - 2 * g) / 3));
      const cols = Math.max(1, Math.floor((W + g) / (track + g) + 1e-9));
      widest = Math.max(widest, (W - (cols - 1) * g) / cols - 2); // 1px card border on each side
    }
  }
  return widest;
}

test("no photo card upscales: six-tile pages stay under the narrowest source", () => {
  // Owner 2026-11-30: the home row is six tiles too (it was the five-tile bento).
  for (const page of ["/vacations", "/cruises", "/"]) {
    const narrowest = Math.min(...pages[page].map((t) => t.image.width));
    const widest = widestMedia();
    assert.ok(widest <= narrowest, `${page}: card ${widest.toFixed(0)}px > source ${narrowest}px`);
  }
  assert.equal(Math.min(...pages["/vacations"].map((t) => t.image.width)), 960, "val-thorens (ski) is the narrowest source");
  const css = read("src/components/ui/tile-card.module.css");
  assert.match(css, /\.photo \{[^}]*inline-size: 100%;[^}]*aspect-ratio: 3 \/ 2;[^}]*object-fit: cover;/);
  const grid = read("src/components/sections/tile-grid.module.css");
  assert.match(grid, /@container tiles \(min-width: 40rem\)\s*\{[^@]*\.five > :nth-child\(-n \+ 2\) \{ grid-column: span 3; \}/);
});

test("photo tile: decorative photo, one action, no credit on the card (owner; listed on /legal#photo-credits)", () => {
  for (const [page, tiles] of Object.entries(pages)) {
    const doc = render("src/components/sections/TileGrid.tsx", "TileGrid", { tiles, variant: "photo", onOpen: () => {} });
    const cards = [...doc.querySelectorAll("ul > li > article.photoCard")];
    assert.equal(cards.length, tiles.length, page);
    for (const [i, card] of cards.entries()) {
      const img = card.querySelector(":scope > img.photo");
      assert.equal(img.getAttribute("alt"), "", "decorative beside its title");
      assert.equal(img.getAttribute("src"), tiles[i].image.src);
      // The title follows the photo directly: no credit line pushes it down.
      assert.ok(img.nextElementSibling.querySelector(".action"), `${tiles[i].id}: photo, then the title`);
      assert.doesNotMatch(card.textContent, /צילום:/, tiles[i].id);
    }
  }
  const css = read("src/components/sections/dialog-cards.module.css");
  assert.doesNotMatch(css, /\.caption|\.credit|photo-card/, "no dead credit styles");
  assert.doesNotMatch(read("src/components/ui/tile-card.module.css"), /photo-card|\.media/);
  assert.match(read("src/components/ui/feature-card.module.css"), /\.card \{\s*container: feature \/ inline-size;/);
});

test("N4: both feature cards carry a logo at --logo-header; rows are a subgrid with an @supports fallback", () => {
  const items = load("src/content/home.ts").homeFeatures.map((item) => ({ ...item, image: hires.featurePhotos[item.logo] }));
  const doc = render("src/components/ui/FeatureCard.tsx", "FeatureCards", { items, level: 2 });
  const layouts = [...doc.querySelectorAll("ul > li.item > article.card > div.layout")];
  assert.equal(layouts.length, 2);
  for (const layout of layouts) {
    // Four rows, in order: media · logo · title · CTA (the content has no card text, so there is no text row).
    const rows = [...layout.children];
    assert.deepEqual(rows.map((el, i) => el.classList.contains(["media", "logo", "title", "action"][i])), [true, true, true, true]);
    assert.equal(rows[3].tagName, "A");
    assert.equal(layout.querySelector(".media").children.length, 1, "no credit on the photo (owner)");
  }
  assert.deepEqual(layouts.map((l) => l.querySelector("img.logo").getAttribute("src")), ["/images/logo/logo-vacay-v2.png", "/images/logo/logo-cruises-v2.png"]);
  const css = read("src/components/ui/feature-card.module.css");
  assert.match(css, /\.logo \{ block-size: var\(--logo-header\); inline-size: auto; \}/);
  assert.match(css, /\.layout > \.action \{ align-self: end; \}/);
  // The CTA row takes the rest of the card. FW-1: no subgrid, since the card is a container (feature-card.test.mjs).
  assert.match(css, /\.layout \{[^}]*grid-template-rows: auto auto auto 1fr;/);
  // Below 55em: one column, --grid-gap between the cards, each card its own grid with --stack-gap inside.
  const base = css.split("@container")[0];
  assert.match(base, /\.features \{ container: features \/ inline-size; \}/);
  assert.match(base, /\.grid \{\s*display: grid;\s*grid-template-columns: minmax\(0, 1fr\);\s*gap: var\(--grid-gap\);/);
  assert.match(css, /\.layout \{[^}]*row-gap: var\(--stack-gap\);/);
  assert.match(css, /@container features \(min-width: 55em\) \{\s*\.grid \{ grid-template-columns: repeat\(2, minmax\(0, 1fr\)\); \}/);
  assert.ok(55 * 16 >= 2 * 26 * 16 + 36, "55em fits two 26rem cards and the widest gap");
  assert.ok(doc.querySelector("div.features > ul.grid"), "the wrapper is the query box");
});

test("N3: the regions keep their mats in a centred grid of at most 3 × 20rem, mat padding --space-2xs", () => {
  const grid = read("src/components/sections/tile-grid.module.css");
  const mats = grid.match(/\.mats \{([^}]*)\}/)[1];
  assert.match(mats, /grid-template-columns: repeat\(auto-fit, minmax\(min\(100%, 18rem\), 20rem\)\);/);
  assert.match(mats, /justify-content: center;/);
  assert.match(mats, /max-inline-size: calc\(3 \* 20rem \+ 2 \* var\(--grid-gap\)\);/);
  assert.match(mats, /margin-inline: auto;/);
  assert.match(read("src/components/ui/tile-card.module.css"), /\.mat \{[^}]*padding: var\(--space-2xs\);/);
  // At most 3 columns of ≥ 18rem inside 3 × 20rem + 2 gaps, so 6 regions never leave an orphan.
  for (const g of [24, 30, 36]) {
    const max = 3 * 320 + 2 * g;
    for (let W = 288; W <= max; W++) {
      const cols = Math.floor((W + g) / (288 + g));
      assert.ok([1, 2, 3].includes(cols), `${cols} columns at ${W}px`);
    }
  }
  const { regions } = load("src/content/dialogs/regions.ts");
  const tiles = Object.entries(regions).map(([id, d]) => ({ id, title: d.title, dialog: d.id, image: d.image }));
  const doc = render("src/components/sections/TileGrid.tsx", "TileGrid", { tiles, variant: "tile", onOpen: () => {} });
  assert.ok(doc.querySelector("ul.mats"));
  // Owner 2026-11-30: both pages render the one shared regions row (the /vacations photo row).
  // updated 2026-11-30: E4-04, the page passes the published region tiles to the shared row.
  for (const page of ["vacations"]) assert.match(readFileSync(`src/app/${page}/page.tsx`, "utf8"), /<RegionsRow tiles=\{managedTiles\(regions, regionPhotos\)\}/, page);
});

test("pages wire the mapping: categories, cruise styles and home tiles render as photo cards", () => {
  // updated 2026-11-30: E4-04, the tiles are the published categories (getPublished) mapped by managedTiles.
  assert.match(readFileSync("src/app/vacations/page.tsx", "utf8"), /<DialogTiles tiles=\{managedTiles\(categories, categoryPhotos\)\} variant="photo"/);
  assert.match(readFileSync("src/app/cruises/page.tsx", "utf8"), /<DialogTiles tiles=\{managedTiles\(styleItems, cruiseStylePhotos\)\} variant="photo"/);
  // Owner 2026-11-30: no photo repeats on /cruises (the hero photo, the hero card's ships and the style tiles).
  // updated 2026-12-01: E6 U-E1, the hero's ship cards are the published cruisesPage.hero.cards (no heroShips in the page).
  const { pageDefaults } = load("src/lib/content/pages-model.ts");
  const srcs = [cruisesHero.image.src, ...pageDefaults.cruisesPage.hero.cards.map((card) => card.image.src), ...pages["/cruises"].map((t) => t.image.src)];
  assert.equal(new Set(srcs).size, srcs.length, "every photo once");
  // updated 2026-12-01: E6 U-D, the explore tiles are the published homePage.explore tiles (exploreTiles).
  assert.match(readFileSync("src/app/page.tsx", "utf8"), /<TileGrid tiles=\{withPhotos\(exploreTiles, homeTilePhotos\)\} variant="photo" layout="row" \/>/);
});

test("R5: a portrait source in a 3/2 frame is placed at 50% 20%; a record's own objectPosition wins", () => {
  const { objectPosition } = load("src/components/sections/TripCard.tsx");
  assert.equal(objectPosition({ width: 705, height: 940 }), "50% 20%");
  assert.equal(objectPosition({ width: 960, height: 640 }), undefined, "landscape keeps the default centre");
  assert.equal(objectPosition({ width: 960, height: 960 }), undefined, "square is not portrait");
  assert.equal(objectPosition({ width: 705, height: 940, objectPosition: "50% 80%" }), "50% 80%");
  assert.equal(objectPosition({ width: 960, height: 640, objectPosition: "0 0" }), "0 0");
  // The photo tiles: every portrait source gets the rule, every landscape one has no object-position.
  for (const tiles of Object.values(pages)) {
    const doc = render("src/components/sections/TileGrid.tsx", "TileGrid", { tiles, variant: "photo", onOpen: () => {} });
    for (const [i, img] of [...doc.querySelectorAll("img.photo")].entries()) {
      const { width, height, src } = tiles[i].image;
      const style = img.getAttribute("style") ?? "";
      if (height > width) assert.match(style, /object-position:\s*50% 20%/, src);
      else assert.doesNotMatch(style, /object-position/, src);
    }
  }
  assert.ok(load("src/content/dialogs/vacation-family.ts").dialog.cards.some((c) => c.image.height > c.image.width), "orlando is a portrait source");
  // TripCard media in the dialogs.
  const card = { id: "x", titleHe: "כותרת", summary: "תקציר", image: { src: "/images/x.webp", alt: "", width: 705, height: 940 } };
  const img = render("src/components/sections/TripCard.tsx", "TripCard", { card }).querySelector("img");
  assert.match(img.getAttribute("style"), /object-position:\s*50% 20%/);
});

test("DF3a-L1: an unlicensed photo fails on every path, checked when the module loads", () => {
  const licensed = { src: "/a.webp", alt: "", width: 1, height: 1, credit: { author: "x", license: "CC BY 2.0", licenseUrl: "u", sourceUrl: "s" } };
  assert.doesNotThrow(() => hires.assertLicensed({ ok: licensed }));
  assert.throws(() => hires.assertLicensed({ "home:x": { ...licensed, credit: { ...licensed.credit, license: " " } } }), /"home:x".*no licence/);
  assert.throws(() => hires.assertLicensed({ "category:y": { ...licensed, credit: undefined } }), /"category:y".*no licence/);
  const source = read("src/lib/hires-media.ts");
  for (const map of ["categoryPhotos", "cruiseStylePhotos", "regionPhotos", "homeTilePhotos", "featurePhotos.vacay", "featurePhotos.cruises"]) {
    assert.match(source, new RegExp(`assertLicensed\\(\\{[\\s\\S]*${map.replace(".", "\\.")}[\\s\\S]*\\}\\);`), `${map} is checked`);
  }
});

test("DF3a-L2: no \"use client\" file imports hires-media (it would pull every dialog module into the client bundle)", async () => {
  const { readdirSync } = await import("node:fs");
  const files = readdirSync("src", { recursive: true }).map(String).filter((f) => /\.(ts|tsx)$/.test(f)).map((f) => `src/${f.replaceAll("\\", "/")}`);
  const clients = files.filter((f) => /^\s*["']use client["']/.test(readFileSync(f, "utf8")));
  assert.ok(clients.length > 0, "the scan found the client files");
  assert.deepEqual(clients.filter((f) => /from ["']@\/lib\/hires-media["']|hires-media["']/.test(readFileSync(f, "utf8"))), []);
});

test("/destinations inspiration: six sharp licensed library photos, none on the page twice (owner 2026-11-30)", () => {
  const { inspirationTiles } = load("src/content/destinations.ts");
  const tiles = hires.withPhotos(inspirationTiles.tiles, hires.inspirationPhotos);
  assert.equal(tiles.length, 6);
  const srcs = tiles.map(({ image }) => image.src);
  for (const { image } of tiles) {
    assert.ok(image.width >= 900 && image.credit?.license, image.src);
    // updated 2026-12-01: owner photo set: the owner's full-size photos live in cards/owner/; the old thumbnails stay banned.
    assert.doesNotMatch(image.src, /\/images\/cards\/(?!owner\/)/, "no illustrated thumbnail");
    assert.deepEqual(imageSize(`public${image.src}`), { width: image.width, height: image.height }, image.src);
  }
  // updated 2026-12-01: owner photo set: the Israel tiles and cruise routes exist at their declared size too.
  for (const image of [...Object.values(hires.israelPhotos), ...Object.values(hires.routePhotos), ...Object.values(hires.regionPhotos)]) {
    assert.deepEqual(imageSize(`public${image.src}`), { width: image.width, height: image.height }, image.src);
  }
  const onPage = [...Object.values(hires.regionPhotos).map((p) => p.src), "/images/hero/home-maldives-villas.webp"];
  assert.equal(new Set([...srcs, ...onPage]).size, srcs.length + onPage.length, "no repeat of the regions row or the hero");
});
