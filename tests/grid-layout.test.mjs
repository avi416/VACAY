// updated 2026-11-30: owner wants the moving service band back instead of the tiles
// DF2b (design-spec v2.2 M1, M2, M3, S2, S3): grid column counts from the declared rules, and card structure.
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { JSDOM } from "jsdom";
import createLoader from "./load-source.cjs";

const stubs = {
  "next/image": { __esModule: true, default: (props) => createElement("img", props) },
  "next/link": { __esModule: true, default: ({ href, ...props }) => createElement("a", { ...props, href: String(href) }) },
};
const load = createLoader(stubs);
const read = (file) => readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const render = (file, name, props) => new JSDOM(renderToStaticMarkup(createElement(load(file)[name], props))).window.document;

const REM = 16;
const WIDTHS = Array.from({ length: 1920 - 320 + 1 }, (_, i) => 320 + i);
// --grid-gap is --space-m (24→36px), --grid-gap-tight is --space-2xs; cover every gap the tokens can produce.
const GAPS = [4, 8, 12, 16, 24, 30, 36];

/** The <min> of a "six items" rule: repeat(auto-fit, minmax(min(100%, max(<min>rem, (100% - 2 * gap) / 3)), 1fr)). */
function sixRuleMin(css, selector) {
  const rule = css.match(new RegExp(`\\.${selector}\\s*\\{[^}]*grid-template-columns:\\s*([^;]+);`))?.[1];
  const match = rule?.match(/^repeat\(auto-fit, minmax\(min\(100%, max\(([0-9.]+)rem, \(100% - 2 \* var\(--grid-gap(?:-tight)?\)\) \/ 3\)\), 1fr\)\)$/);
  assert.ok(match, `.${selector} keeps the six-item rule: ${rule}`);
  return Number(match[1]) * REM;
}

/** auto-fit column count (CSS Grid §7.2.3.2) for a track of min(W, max(min, (W - 2g) / 3)). */
function autoFitColumns(width, gap, min) {
  const track = Math.min(width, Math.max(min, (width - 2 * gap) / 3));
  return Math.max(1, Math.floor((width + gap) / (track + gap) + 1e-9));
}

const columnsAt = (fn) => [320, 768, 1024, 1440, 1920].map(fn);

test("six-item grids: 1, 2 or 3 columns at every container width 320–1920, so 6 items never leave an orphan row", () => {
  const grids = [
    ["tiles (categories, cruise styles, regions)", sixRuleMin(read("src/components/sections/tile-grid.module.css"), "six")],
    ["inspiration (thumb cards)", sixRuleMin(read("src/components/sections/tile-grid.module.css"), "thumbs")],
    ["destination chips", sixRuleMin(read("src/components/ui/chip-list.module.css"), "six")],
  ];
  assert.deepEqual(grids.map(([, min]) => min), [18 * REM, 20 * REM, 7.25 * REM]); // chips: v2.5 Q5
  for (const [name, min] of grids) {
    for (const gap of GAPS) {
      for (const width of WIDTHS) {
        const columns = autoFitColumns(width, gap, min);
        assert.ok([1, 2, 3].includes(columns) && 6 % columns === 0, `${name}: ${columns} columns at ${width}px, gap ${gap}`);
      }
    }
  }
  // Spot values (gap 24px): the column counts the report lists.
  assert.deepEqual(columnsAt((w) => autoFitColumns(w, 24, 18 * REM)), [1, 2, 3, 3, 3]);
  assert.deepEqual(columnsAt((w) => autoFitColumns(w, 24, 20 * REM)), [1, 2, 3, 3, 3]);
});

const globals = read("src/app/globals.css");

/** Container query thresholds (rem) in a module, mapped to the declared column count. */
function containerSteps(css, selector) {
  const steps = [...css.matchAll(/@container [\w-]+ \(min-width: ([0-9.]+)rem\)\s*\{([\s\S]*?)\n\}/g)]
    .map(([, rem, body]) => [Number(rem) * REM, body.match(new RegExp(`\\.${selector}\\s*\\{\\s*grid-template-columns:\\s*repeat\\((\\d+),`))?.[1]])
    .filter(([, count]) => count).map(([px, count]) => [px, Number(count)]);
  const base = css.match(new RegExp(`\\.${selector}\\s*\\{[^}]*grid-template-columns:\\s*([^;]+);`))[1];
  const first = base === "minmax(0, 1fr)" ? 1 : Number(base.match(/^repeat\((\d+),/)[1]);
  return (width) => steps.reduce((columns, [px, count]) => (width >= px ? count : columns), first);
}

test("five home tiles (v2.4 R2, style-v4 §5): 1, then 2 + 3 on 6 tracks from 40rem, then a 4-track bento from 72rem", () => {
  const css = read("src/components/sections/tile-grid.module.css");
  const columns = containerSteps(css, "five");
  assert.deepEqual(columnsAt(columns), [1, 6, 6, 4, 4]);
  // Narrow screens: one column, every tile its own row (site-cubes-spec §4).
  assert.match(css, /\.five \{ grid-template-columns: minmax\(0, 1fr\); gap: var\(--cube-gap\); \}/);
  const mid = css.match(/@container tiles \(min-width: 40rem\)\s*\{([^@]*)\}/)[1];
  assert.match(mid, /\.five > li \{ grid-column: span 2; \}/);
  assert.match(mid, /\.five > :nth-child\(-n \+ 2\) \{ grid-column: span 3; \}/);
  // Bento: the reset comes first, then the first tile takes 2 columns and 2 rows; 4 + 4 × 1 = 8 cells = 2 full rows.
  const wide = css.match(/@container tiles \(min-width: 72rem\)\s*\{([^@]*)\}/)[1];
  assert.match(wide, /\.five > li, \.five > :nth-child\(-n \+ 2\) \{ grid-column: auto; \}\s*\.five > :first-child \{ grid-column: span 2; grid-row: span 2; \}/);
  assert.match(css, /\.grid \{[^}]*grid-auto-rows: 1fr;/, "equal rows, so the big tile is exactly two small ones high");
  // 2 × span 3 = 6 and 3 × span 2 = 6 tracks: both rows are full, no orphan.
  assert.doesNotMatch(css, /\.five[^{]*>\s*article/, "the horizontal first tile is gone");
});

test("eight cruise lines: 2 columns, 4 from 50rem; four benefits: 2 from 16rem, 4 from 60rem", () => {
  const eight = containerSteps(read("src/components/ui/chip-list.module.css"), "eight");
  assert.deepEqual(columnsAt(eight), [2, 2, 4, 4, 4]);
  const benefits = containerSteps(read("src/components/sections/benefits-strip.module.css"), "list");
  assert.deepEqual(columnsAt(benefits), [2, 2, 4, 4, 4]);
  for (const width of WIDTHS) {
    assert.equal(8 % eight(width), 0);
    assert.equal(4 % benefits(width), 0);
  }
});

test("five city chips wrap centred; dialog card lists are at most 2 columns and a last odd card spans", () => {
  const chips = read("src/components/ui/chip-list.module.css");
  assert.match(chips, /\.flow \{ display: flex; flex-wrap: wrap; justify-content: center; \}/);
  const cruises = readFileSync("src/app/cruises/page.tsx", "utf8");
  // updated 2026-11-30: E4-04, the city chips are the published cruiseExtras.alreadyAbroad.cities.
  assert.match(cruises, /<ChipList layout="flow" items=\{extras\.alreadyAbroad\.cities\.map\(/);
  assert.match(cruises, /<ul className=\{styles\.lines\}>/, "cruise lines: logo cards, 2 then 4 columns");
  const dialog = read("src/components/sections/dialog-cards.module.css");
  // updated 2026-12-01 (E5b): portrait photo cards, 1 → 2 → 3 → 4 columns by the dialog body's width.
  assert.match(dialog, /\.list \{[^}]*grid-template-columns: minmax\(0, 1fr\);/);
  for (const [rem, cols] of [["18", 2], ["40", 3], ["56", 4]]) {
    assert.match(dialog, new RegExp(`@container dialog-cards \\(min-width: ${rem}rem\\) \\{ \\.list \\{ grid-template-columns: repeat\\(${cols}, minmax\\(0, 1fr\\)\\); \\} \\}`));
  }
  assert.doesNotMatch(dialog, /grid-column: 1 \/ -1/, "photo tiles keep one even grid: no spanning last card");
  assert.doesNotMatch(readFileSync("src/components/sections/DialogTiles.tsx", "utf8"), /auto-fill/);
});

test("every card fills its track: 1fr tracks, equal rows, no auto-fill 17.25rem exception (M3)", () => {
  const grid = read("src/components/sections/tile-grid.module.css");
  assert.match(grid, /\.grid \{[^}]*grid-auto-rows: 1fr;/);
  assert.doesNotMatch(readFileSync("src/components/sections/TileGrid.tsx", "utf8"), /17\.25rem|auto-fill/);
  assert.match(read("src/components/ui/tile-card.module.css"), /\.card \{[^}]*block-size: 100%;/);
});

// Mat and thumb fixtures: the region and inspiration dialog images (the /destinations tiles were these before they became photo rows).
const dialogTiles = (record) => ({ tiles: Object.entries(record).map(([id, d]) => ({ id, title: d.title, dialog: d.id, image: d.image })) });
const { regions, inspiration } = load("src/content/dialogs/regions.ts");
// updated 2026-12-01: the region tiles take their photo from the explicit owner mapping (hires-media regionPhotos), as
// /vacations renders them; the region dialogs now hold right-place Commons photos, which are not the tile photos.
const { regionPhotos } = load("src/lib/hires-media.ts");
const regionTiles = { tiles: dialogTiles(regions).tiles.map((tile) => ({ ...tile, image: regionPhotos[tile.id] })) };
const inspirationTiles = dialogTiles(inspiration);

test("passe-partout: every region image sits on a navy-800 mat at the grid's narrowest cap (M1)", () => {
  const doc = render("src/components/sections/TileGrid.tsx", "TileGrid", { tiles: regionTiles.tiles, onOpen: () => {} });
  const caps = regionTiles.tiles.map(({ image }) => Math.min(image.width, Math.round(image.height * 3)));
  // updated 2026-12-01: the region dialogs now use the owner's 1086x1448 photos (was middle-east 282x91 -> 273px)
  assert.equal(Math.min(...caps), 1086, "owner 1086x1448 photos cap at their width");
  assert.match(doc.querySelector("ul").getAttribute("style"), /--grid-media-max:\s*1086px/);
  const cards = [...doc.querySelectorAll("ul > li > article")];
  assert.equal(cards.length, 6);
  for (const card of cards) {
    const img = card.querySelector(".mat > img.image");
    assert.ok(img, "the image is inside the mat");
    const width = Number(img.getAttribute("width"));
    assert.match(img.getAttribute("style"), new RegExp(`max-inline-size:\\s*${Math.min(width, Math.round(Number(img.getAttribute("height")) * 3))}px`));
  }
  const css = read("src/components/ui/tile-card.module.css");
  assert.match(css, /\.mat \{[^}]*place-items: center;[^}]*background: var\(--color-navy-800\);/);
  assert.match(css, /\.image \{[^}]*inline-size: min\(100%, var\(--grid-media-max, 100%\)\);[^}]*aspect-ratio: 3 \/ 1;/);
});

test("thumb variant: horizontal cards with a uniform 128px 3:2 thumbnail (S3)", () => {
  const doc = render("src/components/sections/TileGrid.tsx", "TileGrid", { tiles: inspirationTiles.tiles, variant: "thumb", onOpen: () => {} });
  assert.ok(doc.querySelector("ul.thumbs"));
  for (const card of doc.querySelectorAll("ul > li > article.horizontal")) {
    const img = card.querySelector(":scope > img.thumb");
    assert.ok(img);
    const cap = Number(img.getAttribute("style").match(/max-inline-size:\s*([0-9.]+)px/)[1]);
    assert.ok(cap <= 128 && cap <= Number(img.getAttribute("width")), `${img.getAttribute("src")}: ${cap}px`);
  }
  assert.equal(doc.querySelectorAll("article.horizontal").length, 6);
  const css = read("src/components/ui/tile-card.module.css");
  assert.match(css, /\.horizontal \{[^}]*grid-template-columns: auto 1fr;/);
  assert.match(css, /\.thumb \{[^}]*inline-size: 8rem;[^}]*aspect-ratio: 3 \/ 2;/);
});

test("feature cards: the owner-picked world photos without a credit, 16:9 vertical, horizontal from 48rem (S2)", () => {
  const { homeFeatures } = load("src/content/home.ts");
  // The mapping lives in one place (lib/hires-media); the page uses it.
  const photos = load("src/lib/hires-media.ts").featurePhotos;
  assert.deepEqual([photos.vacay.src, photos.cruises.src], ["/images/hero/home-maldives-villas.webp", "/images/ships/world-cruise.webp"]);
  const home = readFileSync("src/app/page.tsx", "utf8");
  // Hero v5: the two worlds moved into the home hero (same photos from featurePhotos); the duplicate section left the page.
  assert.doesNotMatch(home, /<FeatureCards/);
  // updated 2026-12-01 (E6 U-D): HomeHero renders the managed `homePage.features`, whose default image is featurePhotos[logo].
  assert.match(readFileSync("src/components/sections/HomeHero.tsx", "utf8"), /\.\.\.features\[logo\]/);
  assert.deepEqual(load("src/lib/content/pages-model.ts").pageDefaults.homePage.features.vacay.image, photos.vacay);

  const items = homeFeatures.map((item) => ({ ...item, image: photos[item.logo] }));
  const doc = render("src/components/ui/FeatureCard.tsx", "FeatureCards", { items });
  const cards = [...doc.querySelectorAll("ul > li > article")];
  assert.equal(cards.length, 2);
  for (const [i, card] of cards.entries()) {
    const photo = card.querySelector(".media > img");
    assert.equal(photo.getAttribute("src"), items[i].image.src);
    // Owner: no credit on the photo; the attribution is on /legal#photo-credits (photo-credits.test).
    assert.equal(card.querySelector(".media").children.length, 1, "the photo only");
    assert.doesNotMatch(card.textContent, /צילום:/);
    // 16:9 cap never wider than the natural width.
    const cap = Math.min(items[i].image.width, Math.round(items[i].image.height * 16 / 9));
    assert.match(photo.getAttribute("style"), new RegExp(`max-inline-size:\\s*${cap}px`));
  }
  const css = read("src/components/ui/feature-card.module.css");
  // v2.4 DF3-3: one column, two from the 55em features container (replaces the 26rem auto-fit track).
  assert.match(css, /\.grid \{[^}]*grid-template-columns: minmax\(0, 1fr\);/);
  assert.match(css, /@container features \(min-width: 55em\) \{\s*\.grid \{ grid-template-columns: repeat\(2, minmax\(0, 1fr\)\); \}/);
  assert.match(css, /\.card \{[^}]*container: feature \/ inline-size;/);
  assert.match(css, /\.image \{[^}]*aspect-ratio: 16 \/ 9;/);
  assert.match(css, /@container feature \(min-width: 48rem\)\s*\{\s*\.layout \{\s*grid-template-columns: minmax\(0, 1fr\) minmax\(0, 1\.2fr\);/);
  assert.match(css, /\.action \{ white-space: nowrap; \}/, "FC-1: the button label never wraps");
});

test("L1: benefit items balance their lines and stretch to one height; the round-3 headings balance too", () => {
  const css = read("src/components/sections/benefits-strip.module.css");
  assert.match(css, /\.list \{[^}]*align-items: stretch;/);
  assert.match(css, /\.text \{ text-wrap: balance; min-block-size: 2lh; \}/);
  assert.match(readFileSync("src/components/sections/BenefitsStrip.tsx", "utf8"), /className=\{styles\.text\}/);
  assert.match(readFileSync("src/components/sections/DialogTiles.tsx", "utf8"), /const titleClass = "text-h2[^"]*text-balance"/);
});

// updated 2026-12-01: E6, hiding tiles in the admin leaves 1 to 6; every count renders (fluid grid), outside throws.
// updated 2026-12-01 (E6 review H2): never throws; 0 renders nothing, 7 and more the fluid grid that wraps.
test("REV-2 / E6: TileGrid renders any count in every variant: none renders nothing, five the bento, else the fluid grid", () => {
  const grid = (tiles, props = {}) => render("src/components/sections/TileGrid.tsx", "TileGrid", { tiles, onOpen: () => {}, ...props });
  const tilesOf = (count) => Array.from({ length: count }, (_, i) => ({ ...regionTiles.tiles[i % 6], id: `t${i}` }));
  assert.equal(renderToStaticMarkup(createElement(load("src/components/sections/TileGrid.tsx").TileGrid, { tiles: [] })), "");
  for (const count of [1, 2, 3, 4, 5, 6, 7, 12]) {
    for (const props of [{}, { variant: "photo" }, { variant: "thumb" }, { variant: "photo", layout: "row" }]) {
      const doc = grid(tilesOf(count), props);
      assert.equal(doc.querySelectorAll("li").length, count, `${count} ${JSON.stringify(props)}`);
      if (props.variant === "photo" && !props.layout) assert.ok(doc.querySelector(count === 5 ? "ul.five" : "ul.six"), `${count}: fluid grid`);
    }
  }
});

test("photo cubes: a white title (and text) sits on a >= 70% blue fade, with or without text", () => {
  const { homeExplore } = load("src/content/home.ts");
  const { vacationTiles } = load("src/content/vacations.ts");
  const hires = load("src/lib/hires-media.ts");
  const home = render("src/components/sections/TileGrid.tsx", "TileGrid", { tiles: hires.withPhotos(homeExplore.tiles, hires.homeTilePhotos), variant: "photo", onOpen: () => {} });
  const cards = [...home.querySelectorAll("ul.six > li > article.photoCard.overlay")];
  assert.equal(cards.length, 6);
  for (const card of cards) {
    const link = card.querySelector(".body > .title > a.action, .body > .title > button.action");
    assert.ok(link, "one real action per tile");
    assert.ok(card.querySelector(".body > p.text"), "owner 2026-11-30: every home tile has a subtitle");
    assert.equal(link.querySelector(".arrow > svg").getAttribute("aria-hidden"), "true");
  }
  const withText = render("src/components/sections/TileGrid.tsx", "TileGrid", { tiles: hires.withPhotos(vacationTiles.tiles, hires.categoryPhotos), variant: "photo", onOpen: () => {} });
  assert.equal(withText.querySelectorAll("article.overlay > .body > p.text").length, 6, "the category text sits on the fade too");
  assert.equal(withText.querySelectorAll("article.photoCard button.action[aria-haspopup=dialog] > .arrow").length, 6);

  const css = read("src/components/ui/tile-card.module.css");
  const body = css.match(/\.overlay \.body \{([^}]*)\}/)[1];
  assert.match(body, /position: absolute;/);
  assert.match(body, /inset-block-end: 0;/);
  // >= 70% deep blue under the white text (exact-match-delta §3, 5.29:1 over a white pixel), never white on a milky fade.
  // updated 2026-12-01: owner - tile text scales with the card: the fade height is --tile-fade (cqi), the text starts where the solid 70% starts.
  assert.match(body, /linear-gradient\(to top, color-mix\(in srgb, var\(--color-cream\) 70%, transparent\) 0, color-mix\(in srgb, var\(--color-cream\) 70%, transparent\) calc\(100% - var\(--tile-fade\)\), transparent 100%\)/);
  assert.match(body, /padding: var\(--tile-fade\) /, "the text block starts below the transparent ramp");
  // updated 2026-12-01: owner - tile text scales with the card (a cqi font-size precedes the colour).
  assert.match(css, /\.overlay \.title \{[^}]*color: var\(--color-white\); \}/);
  assert.match(css, /\.overlay \.text \{[^}]*color: var\(--color-white\); \}/);
  assert.match(globals, /--color-cream: #013250;/, "cream is the deep blue of the fade");
  // 70% #013250 over white: the worst pixel under the text.
  const lin = (c) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const mix = [0x01, 0x32, 0x50].map((c) => 0.7 * c + 0.3 * 255);
  const L = 0.2126 * lin(mix[0]) + 0.7152 * lin(mix[1]) + 0.0722 * lin(mix[2]);
  assert.ok(1.05 / (L + 0.05) >= 4.5, `white on the worst fade pixel: ${(1.05 / (L + 0.05)).toFixed(2)}`);
  assert.match(css, /\.overlay \.photo \{ block-size: 100%; \}/, "the photo fills a 2 × 2 bento tile");
  assert.doesNotMatch(css, /backdrop-filter/);
});

test("photo tiles: the card is a size container; title, text, padding and fade scale in cqi within token clamps", () => {
  const css = read("src/components/ui/tile-card.module.css");
  const overlay = css.match(/\.overlay \{([^}]*)\}/)[1];
  assert.match(overlay, /container-type: inline-size;/);
  const token = (name) => globals.match(new RegExp(`${name}: clamp\\(([0-9.]+)rem, .+, ([0-9.]+)rem\\);`)).slice(1).map(Number);
  const cqiClamp = (selector, prop) => {
    const body = css.match(new RegExp(`${selector.replace(/\./g, "\\.")} \\{([^}]*)\\}`))[1];
    const m = body.match(new RegExp(`${prop}: clamp\\(var\\((--[a-z0-9-]+)\\), ([0-9.]+)cqi, var\\((--[a-z0-9-]+)\\)\\);`));
    assert.ok(m, `${selector} ${prop} is clamp(token, N cqi, token)`);
    const [min, max] = [token(m[1])[0], token(m[3])[1]];
    assert.ok(min < max, `${selector} ${prop}: ${m[1]} < ${m[3]}`);
    return { min, max, cqi: Number(m[2]) };
  };
  const title = cqiClamp(".overlay .title", "font-size");
  const text = cqiClamp(".overlay .text", "font-size");
  cqiClamp(".overlay", "--tile-fade");
  cqiClamp(".overlay", "--tile-pad");
  assert.ok(title.min >= 0.875 && title.max <= 1.3125, "title between --text-small and --text-h4");
  // updated 2026-12-01: owner - tile descriptions one step smaller (--text-caption 13-14px) so they fit one line.
  assert.ok(text.min >= 0.8125 && text.max <= 0.9375 && text.cqi < title.cqi, "text smaller than the title");
  assert.doesNotMatch(css, /@media[^{]*min-width/, "no viewport breakpoints for the tile text");
});

test("home explore row: layout=row puts the six photo tiles in one 3/4 row at the hero's inline gap; other grids keep .six", () => {
  const { homeExplore } = load("src/content/home.ts");
  const hires = load("src/lib/hires-media.ts");
  const tiles = hires.withPhotos(homeExplore.tiles, hires.homeTilePhotos);
  // Owner 2026-11-30: the home row is the /vacations row; all six tiles link to /contact prefilled, no sheets.
  const row = render("src/components/sections/TileGrid.tsx", "TileGrid", { tiles, variant: "photo", layout: "row" });
  assert.equal(row.querySelectorAll("div.frame.bleed > ul.row > li > article.photoCard").length, 6);
  assert.equal(row.querySelectorAll("ul.row button").length, 0);
  const hrefs = [...row.querySelectorAll("ul.row a.action")].map((a) => a.getAttribute("href"));
  assert.equal(hrefs.length, 6);
  assert.ok(hrefs.every((href) => href.startsWith("/contact?type=") && href.includes("&topic=")), hrefs.join(" "));
  assert.equal(row.querySelectorAll("ul.six").length, 0);
  const plain = render("src/components/sections/TileGrid.tsx", "TileGrid", { tiles, variant: "photo", onOpen: () => {} });
  assert.equal(plain.querySelectorAll("div.frame.bleed, ul.row").length, 0, "the default stays the bento");
  // Owner 2026-11-30: the photo category tiles (/vacations, /cruises) are the same row, six across; mats and thumbs are not.
  const { vacationTiles } = load("src/content/vacations.ts");
  const cats = render("src/components/sections/DialogTiles.tsx", "DialogTiles", { tiles: hires.withPhotos(vacationTiles.tiles, hires.categoryPhotos), variant: "photo" });
  assert.equal(cats.querySelectorAll("div.frame.bleed > ul.row > li > article.photoCard.overlay button[aria-haspopup=dialog]").length, 6);
  const mats = render("src/components/sections/DialogTiles.tsx", "DialogTiles", { tiles: regionTiles.tiles, variant: "tile" });
  assert.equal(mats.querySelectorAll("ul.row").length, 0, "region mats keep their grid");
  const css = read("src/components/sections/tile-grid.module.css");
  assert.match(css, /\.bleed \{ margin-inline: calc\(var\(--space-2xs\) - var\(--page-gutter\)\); \}/);
  assert.match(css, /\.row > li \{ aspect-ratio: 3 \/ 4;/);
  assert.match(css, /@container tiles \(min-width: 60rem\)\s*\{\s*\.row \{[^}]*grid-auto-columns: minmax\(0, 1fr\);[^}]*gap: calc\(0\.75 \* var\(--u\)\);[^}]*margin-inline: calc\(0\.75 \* var\(--u\)\);/, "row edges on the hero stage edges, hero card gap");
  assert.match(css, /\.row > li > article \{ border-radius: calc\(1\.12 \* var\(--u\)\); \}/, "hero world card corners");
  // updated 2026-11-30: the owner dropped the hero-wide .band (why-VACAY now sits beside the FAQ), so no CtaBand is framed.
  assert.doesNotMatch(css, /\.band\b/);
  const plainBand = render("src/components/sections/Blocks.tsx", "CtaBand", { title: "למה" });
  assert.equal(plainBand.querySelectorAll(".bleed, .band").length, 0, "the band is never in the explore row's frame");
});
