// TC-E1-324, 332, 334, 335, 336, 338, 353, 354, 371, 602: content modules match the demo data and the image files.
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import createLoader from "./load-source.cjs";
import sharedImageSize from "./image-size.mjs";
import { isRemovedImage, removedImages } from "./removed-images.mjs";

const load = createLoader();
const categories = ["city", "beach", "ski", "couple", "family", "event"];
const vacations = Object.fromEntries(categories.map((c) => [c, load(`src/content/dialogs/vacation-${c}.ts`).dialog]));
const { ships, cruiseDialogs } = load("src/content/dialogs/ships.ts");
const { regions, inspiration } = load("src/content/dialogs/regions.ts");
const { countries } = load("src/content/dialogs/countries.ts");
const pages = ["shared", "home", "vacations", "cruises", "destinations", "about", "contact"].map((p) => load(`src/content/${p}.ts`));
const everything = [vacations, ships, cruiseDialogs, regions, inspiration, countries, ...pages];

/** Natural size from the file header: WebP (VP8 / VP8L / VP8X) or PNG IHDR. */
function imageSize(file) {
  if (file.endsWith(".svg")) { const { width, height } = sharedImageSize(file); return [width, height]; } // cruise line logos
  const b = readFileSync(file);
  if (b.readUInt32BE(0) === 0x89504e47) return [b.readUInt32BE(16), b.readUInt32BE(20)];
  assert.equal(b.toString("ascii", 0, 4) + b.toString("ascii", 8, 12), "RIFFWEBP", `${file} is not WebP`);
  const chunk = b.toString("ascii", 12, 16);
  if (chunk === "VP8 ") return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (chunk === "VP8L") { const n = b.readUInt32LE(21); return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1]; }
  if (chunk === "VP8X") return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
  throw new Error(`${file}: unknown WebP chunk ${chunk}`);
}

function collect(value, images = [], strings = []) {
  if (typeof value === "string") strings.push(value);
  else if (Array.isArray(value)) value.forEach((v) => collect(v, images, strings));
  else if (value && typeof value === "object") {
    if (typeof value.src === "string") images.push(value);
    Object.values(value).forEach((v) => collect(v, images, strings));
  }
  return { images, strings };
}
const { images, strings } = collect(everything);

// updated 2026-12-02 (client update): the city dialog is the client's 11 destinations (London and Tokyo are out); Maldives and Bali left the beach and couples dialogs.
test("vacation dialogs: 6 categories, 70 cards (11/12/18/10/13/6), ski grouped into 9 countries", () => {
  assert.deepEqual(categories.map((c) => vacations[c].cards.length), [11, 12, 18, 10, 13, 6]);
  assert.equal(categories.reduce((n, c) => n + vacations[c].cards.length, 0), 70);
  for (const c of categories) {
    assert.equal(vacations[c].id, `vacation-${c}`);
    assert.ok(vacations[c].title && vacations[c].intro && vacations[c].request, c);
    assert.equal(new Set(vacations[c].cards.map((card) => card.id)).size, vacations[c].cards.length, `${c}: unique ids`);
  }
  assert.equal(new Set(vacations.ski.cards.map((card) => card.group)).size, 9);
  assert.ok(vacations.ski.cards.every((card) => card.group));
});

// updated 2026-12 (client request): + two text-only windows (organized, kosher): an intro, no ships and no seasons.
test("cruise dialogs: 6 styles with 3-4 ships each, 23 ships in total; 2 text-only windows", () => {
  const all = Object.values(cruiseDialogs);
  assert.equal(all.length, 8);
  const styles = all.filter((s) => s.ships.length > 0);
  assert.equal(styles.length, 6);
  assert.ok(styles.every((s) => s.ships.length >= 3 && s.ships.length <= 4 && s.intro && s.seasons));
  assert.deepEqual(all.filter((s) => s.ships.length === 0).map((s) => [s.id, s.seasons, s.intro.length > 40]), [["cruise-organized", "", true], ["cruise-kosher", "", true]]);
  assert.equal(styles.reduce((n, s) => n + s.ships.length, 0), 23);
  assert.equal(ships.length, 23);
  assert.equal(new Set(ships.map((s) => s.id)).size, 23);
  assert.ok(ships.every((s) => s.image.alt === s.name && s.company && s.description));
});

test("place dialogs: 6 regions, 6 inspiration ideas, 6 countries", () => {
  for (const group of [regions, inspiration, countries]) {
    assert.equal(Object.keys(group).length, 6);
    assert.ok(Object.values(group).every((p) => p.title && p.text && !p.text.includes("|")));
  }
});

test("every dialog id a tile or chip opens exists", () => {
  const ids = new Set([
    ...Object.values(vacations), ...Object.values(cruiseDialogs), ...Object.values(regions), ...Object.values(inspiration), ...Object.values(countries),
    ...Object.values(load("src/content/dialogs/vacation-israel.ts").israelDialogs),
  ].map((d) => d.id));
  const wanted = [];
  (function walk(v) { if (v && typeof v === "object") { if (typeof v.dialog === "string") wanted.push(v.dialog); Object.values(v).forEach(walk); } })(pages);
  assert.ok(wanted.length >= 30);
  for (const id of wanted) assert.ok(ids.has(id), id);
});

test("every ImageRef has a string alt, the real width/height and an existing lowercase file", () => {
  assert.ok(images.length > 150);
  for (const img of images) {
    assert.equal(typeof img.alt, "string", img.src);
    assert.match(img.src, /^\/images\/([a-z0-9/-]+\.(webp|png)|cruise-lines\/[a-z0-9-]+\.svg)$/, img.src); // SVG: the cruise line logos only
    if (isRemovedImage(img.src)) continue; // E9-B: in Storage only (tests/removed-images.mjs)
    const file = join("public", img.src);
    assert.ok(existsSync(file), `${file} missing`);
    assert.deepEqual([img.width, img.height], imageSize(file), img.src);
  }
});

test("every image under public/images/{hero,cards,countries,ships,vacation} is a lowercase WebP", () => {
  const files = [];
  const walk = (dir) => { for (const e of readdirSync(dir, { withFileTypes: true })) { if (e.isDirectory()) walk(join(dir, e.name)); else files.push(join(dir, e.name)); } };
  // E9-B: the cleanup can empty a whole folder (git keeps no empty folder), so a missing one counts as no files.
  for (const group of ["hero", "cards", "countries", "ships", "vacation"]) if (existsSync(join("public/images", group))) walk(join("public/images", group));
  // updated 2026-12-02 (client update): +1, the new Paris photo (vacation/city/paris-sunset.webp).
  // updated 2026-12-02 (client update): -1, the Hawaii route photo (cards/owner/route-hawaii.webp) left with its route.
  assert.equal(files.length, 190 - removedImages.filter((src) => /^\/images\/(hero|cards|countries|ships|vacation)\//.test(src)).length); // updated 2026-12-01: +6 owner trip-service tiles (cards/owner/service-*.webp); +6 right-place dialog photos (cards/rome, kyoto, capetown, fjord-norway, tokyo-night -portrait.webp, countries/florida-portrait.webp) replace wrong-place owner reuse; dialog photos: 5 countries/*.webp replaced by *-portrait.webp, 6 unreferenced cards/*.webp removed (regions use owner photos); owner photo set (+36 cards/owner/*.webp, +2 hero/*-owner.webp); +6 owner home-slide-1..6.webp (2026-11-30, the former slides stay for /contact and /vacations); +ships/world-cruise.webp (owner-picked world photo); cards/islands.webp removed: unreferenced (FIN-3); 5 owner-picked home-*.webp replace the 3 hero-v3 ones; unused hero-paris.webp deleted
  for (const file of files) { assert.match(file.replaceAll("\\", "/"), /^public\/images\/[a-z0-9/-]+\.webp$/); imageSize(file); }
});

test("every Wikimedia photo carries a credit with an author", () => {
  const wikimedia = [...categories.flatMap((c) => vacations[c].cards.map((card) => card.image)), ...ships.map((s) => s.image)];
  assert.equal(wikimedia.length, 93); // updated 2026-12-02 (client update): 99 without London, Tokyo, and Maldives and Bali (twice)
  for (const img of wikimedia) {
    assert.ok(img.credit?.author, `${img.src}: credit.author`);
    assert.equal(typeof img.credit.license, "string");
    assert.match(img.credit.sourceUrl ?? "", /^https:\/\/commons\.wikimedia\.org\//, img.src);
  }
  const unlicensed = ships.filter((s) => !s.image.credit.licenseUrl).map((s) => s.image.src);
  assert.deepEqual(unlicensed, []); // updated 2026-12-01: ships 1, 3, 8, 11, 15, 20 re-cropped from Commons; licenseUrl filled from the Commons API
});

test("every URL is https and no string carries HTML", () => {
  const urls = strings.filter((s) => /^[a-z][a-z0-9+.-]*:/i.test(s));
  assert.ok(urls.length > 150);
  for (const url of urls) assert.equal(new URL(url).protocol, "https:", url);
  for (const s of strings) assert.doesNotMatch(s, /<[a-z/!]/i, s.slice(0, 60));
});

test("cruise links and chips match the demo", () => {
  const { abroadMessage, alreadyAbroad, futureCruises, cruiseCompanies } = load("src/content/cruises.ts");
  // updated 2026-12-02 (client update): eight cities in her order; each opens WhatsApp with a message (the city without its port).
  assert.deepEqual(alreadyAbroad.cities, ["ברצלונה", "רומא", "מיאמי", "סינגפור", "ונקובר", "אתונה (פיראוס)", "אורלנדו (פורט קנברל)", "סיאטל"]);
  assert.equal(abroadMessage("ברצלונה"), "היי, נהיה בברצלונה ונשמח לבדוק שילוב של קרוז בטיול");
  assert.equal(abroadMessage("אתונה (פיראוס)"), "היי, נהיה באתונה ונשמח לבדוק שילוב של קרוז בטיול");
  assert.equal(abroadMessage("אורלנדו (פורט קנברל)"), "היי, נהיה באורלנדו ונשמח לבדוק שילוב של קרוז בטיול");
  assert.equal(futureCruises.items.length, 2);
  assert.ok(futureCruises.items.every((i) => i.link.href.startsWith("https://www.princess.com/news/")));
  assert.equal(cruiseCompanies.links.length, 8);
  assert.ok(cruiseCompanies.links.every((line) => line.description && line.description.length > 80), "client update 2026-12-02: a description per line");
});

test("about page: map and panorama alt text", () => {
  const { aboutIntro, aboutPanorama } = load("src/content/about.ts");
  assert.equal(aboutIntro.image.alt, "מפת העולם");
  assert.equal(aboutIntro.paragraphs.length, 2);
  assert.equal(aboutPanorama.alt, "איי יוון, רומא, פריז ואיים טרופיים");
});
