// Client request 2026-12: visitors should know she also offers organized cruises and kosher cruises.
// The two styles, the mention in the opening line, the contact topics, the form types and the admin search.
// The texts are PROPOSED (pending the owner's approval): nothing here may name a guide, a company, a price or a certificate.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import { JSDOM } from "jsdom";

const require = createRequire(import.meta.url);
const load = require("./load-source.cjs")();
const { cruiseTiles, cruisesHero } = load("src/content/cruises.ts");
const { cruiseDialogs, ships } = load("src/content/dialogs/ships.ts");
const { contactTypes, contactHref } = load("src/content/shared.ts");
const { quickContact } = load("src/content/contact.ts");
const { defaults } = load("src/lib/content/defaults.ts");
const schema = load("src/lib/content/schema.ts");
const { findText } = load("src/components/admin/search.ts");

const NEW = [
  ["organized", "קרוזים מאורגנים", "הפלגה בקבוצה מאורגנת: מסלול, טיסות, העברות וליווי מסודרים מראש, כדי שתוכלו פשוט ליהנות מהדרך."],
  ["kosher", "קרוזים כשרים", "הפלגות עם אוכל כשר ומסגרת שמתאימה לשומרי כשרות ושבת. ספרו לנו מה חשוב לכם ונתאים את ההפלגה."],
];

test("two new styles, each with a tile, a photo and a text-only window; the proposed texts word for word", () => {
  assert.deepEqual(cruiseTiles.tiles.map((tile) => tile.id), ["friends", "nature", "kids", "luxury", "couple", "quiet", "organized", "kosher"]);
  for (const [id, title, intro] of NEW) {
    const tile = cruiseTiles.tiles.find((item) => item.id === id);
    assert.equal(tile.title, title);
    assert.equal(tile.dialog, `cruise-${id}`);
    assert.deepEqual(cruiseDialogs[id], { id: `cruise-${id}`, intro, seasons: "", ships: [] });
    const managed = defaults.cruiseCategories.find((item) => item.id === id);
    assert.deepEqual([managed.title, managed.visible, managed.dialog.intro, managed.dialog.ships.length], [title, true, intro, 0]);
  }
});

test("nothing the client did not approve: no ship, company, price or certificate in the new texts", () => {
  const companies = new Set(ships.flatMap((ship) => [ship.name, ship.company]));
  for (const [id] of NEW) {
    const tile = cruiseTiles.tiles.find((item) => item.id === id);
    const text = `${tile.title} ${tile.text} ${cruiseDialogs[id].intro}`;
    assert.doesNotMatch(text, /[A-Za-z0-9₪$€]|תעוד|הכשר|בד״ץ|רבנות|מחיר|מלווה|מדריך|החל מ/, id);
    for (const name of companies) assert.ok(!text.includes(name), `${id}: ${name}`);
  }
});

test("the schema accepts a text-only cruise window, and still checks its fields", () => {
  const doc = (data) => ({ schemaVersion: 2, key: "cruiseCategories", version: 1, published: { data, updatedAt: "2026-12-02T10:00:00.000Z" }, draft: null });
  assert.equal(schema.validateDoc("cruiseCategories", doc(defaults.cruiseCategories)).ok, true);
  const kosher = defaults.cruiseCategories.find((item) => item.id === "kosher");
  const without = (change) => defaults.cruiseCategories.map((item) => (item.id === "kosher" ? change(structuredClone(kosher)) : item));
  assert.equal(schema.validateDoc("cruiseCategories", doc(without((item) => { item.dialog.intro = ""; return item; }))).ok, false, "the opening text is required");
  assert.equal(schema.validateDoc("cruiseCategories", doc(without((item) => { item.dialog.id = "cruise-other"; return item; }))).ok, false);
  assert.equal(schema.validateDoc("cruiseCategories", doc(without((item) => { item.dialog.price = "100"; return item; }))).ok, false, "an unknown field is refused");
});

test("the opening line of the cruises page mentions both", () => {
  assert.equal(cruisesHero.intro, "חוויית שייט בהתאמה אישית, בכל רחבי העולם, כולל קרוזים מאורגנים וקרוזים כשרים");
  assert.equal(defaults.cruisesPage.hero.intro, cruisesHero.intro);
});

test("contact: the two topics in the quick row and the two types in the form, treated as cruises", () => {
  assert.deepEqual(quickContact.topics.filter((topic) => topic.includes("קרוז")), ["קרוז", "קרוז מאורגן", "קרוז כשר"]);
  assert.deepEqual(defaults.contactPage.quick.topics.map((topic) => topic.label).filter((label) => label.includes("קרוז")), ["קרוז", "קרוז מאורגן", "קרוז כשר"]);
  assert.deepEqual([...contactTypes], ["חופשה בחו״ל", "קרוז", "קרוז מאורגן", "קרוז כשר", "קרוז בשילוב טיול קיים"]);
  assert.deepEqual([...schema.CONTACT_TYPES], [...contactTypes]);
  // The form accepts the type from a link, and shows the cruise fields (port, cabin) for it.
  const { readPrefill } = load("src/lib/contact-validation.ts");
  const whatsapp = readFileSync("src/lib/whatsapp.ts", "utf8");
  assert.match(whatsapp, /type\.startsWith\("קרוז"\)/);
  for (const type of ["קרוז מאורגן", "קרוז כשר"]) {
    const query = new URL(contactHref(type), "https://x.test").searchParams;
    assert.equal(query.get("type"), type);
    if (readPrefill) assert.equal(readPrefill({ type, topic: "" }).type, type);
  }
});

test("the built pages: eight style buttons on /cruises; the two topics open WhatsApp from /contact", () => {
  const cruises = new JSDOM(readFileSync(".next/server/app/cruises.html", "utf8")).window.document;
  const styles = [...cruises.getElementById("styles-title").closest("section").querySelectorAll('button[aria-haspopup="dialog"]')];
  assert.equal(styles.length, 8);
  for (const [, title] of NEW) assert.ok(styles.some((button) => button.textContent.includes(title)), title);
  assert.ok(cruises.querySelector("h1").parentElement.textContent.includes("כולל קרוזים מאורגנים וקרוזים כשרים"));
  const contact = new JSDOM(readFileSync(".next/server/app/contact.html", "utf8")).window.document;
  const links = [...contact.querySelectorAll('a[href^="https://wa.me/"]')];
  for (const topic of ["קרוז מאורגן", "קרוז כשר"]) {
    const link = links.find((a) => a.textContent.trim() === topic);
    assert.ok(link, topic);
    assert.ok(new URL(link.href).searchParams.get("text").includes(`נושא: ${topic}`), topic);
    assert.ok([...contact.querySelectorAll("select option")].some((option) => option.value === topic), `${topic} in the form`);
  }
});

test("the admin search finds the new texts", () => {
  const found = (query) => findText(defaults, query).map((result) => `${result.tab}:${result.key}`);
  assert.ok(found("קרוזים כשרים").includes("cruises:cruiseCategories"));
  assert.ok(found("קרוזים כשרים").includes("cruises:cruisesPage"), "the opening line");
  assert.ok(found("קבוצה מאורגנת").includes("cruises:cruiseCategories"), "the window text");
  assert.ok(found("שומרי כשרות ושבת").includes("cruises:cruiseCategories"));
  assert.ok(found("קרוז כשר").includes("contact:contactPage"));
  assert.ok(found("קרוז מאורגן").includes("contact:contactPage"));
  // A video description is found too; its file address and type are not text.
  const withVideo = structuredClone(defaults);
  withVideo.cruisesPage.hero.media = "video";
  withVideo.cruisesPage.hero.video = { file: "/uploads-dev/0123456789ab.mp4", type: "mp4", width: 1280, height: 720, description: "אוניית קרוזים חוצה מפרץ בשקיעה" };
  assert.deepEqual(findText(withVideo, "חוצה מפרץ").map((result) => result.path.join(".")), ["cruisesPage.hero.video.description"]);
  assert.deepEqual(findText(withVideo, "0123456789ab"), []);
  assert.deepEqual(findText(withVideo, "video"), []);
});
