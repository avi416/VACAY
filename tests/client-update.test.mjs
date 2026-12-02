// The client's content update of 2026-12-02: the destinations, their order and what left the site.
import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";
import createLoader from "./load-source.cjs";

const require = createRequire(import.meta.url);

const load = createLoader({});

test("city dialog: the client's 11 destinations in their order, with their texts and sources", () => {
  const { dialog } = load("src/content/dialogs/vacation-city.ts");
  assert.deepEqual(dialog.cards.map((card) => card.titleHe), [
    "יוון · אתונה וסלוניקי", "צרפת · פריז", "ספרד · ברצלונה ומדריד", "איטליה · רומא, מילאנו ופירנצה", "הונגריה · בודפשט", "צ׳כיה · פראג",
    "אוסטריה · וינה", "פולין · ורשה וקרקוב", "גרמניה · ברלין ומינכן", "איחוד האמירויות · אבו דאבי ודובאי", "ארצות הברית · ניו יורק",
  ]);
  for (const card of dialog.cards) {
    assert.ok(card.summary && card.more.text, card.titleHe);
    assert.ok(card.more.sources.length >= 1, `${card.titleHe}: the sources stay`);
    assert.equal(card.image.alt, card.titleHe);
  }
  assert.equal(dialog.cards[0].summary, "יוון מציעה חופשה עירונית שמחברת בין עבר עשיר לקצב חיים פתוח ושמח.");
});

test("beach dialog: the client's 12 destinations in their order", () => {
  const { dialog } = load("src/content/dialogs/vacation-beach.ts");
  assert.deepEqual(dialog.cards.map((card) => card.titleHe), [
    "ארצות הברית · הוואי", "הפיליפינים · פלאוואן ובורקאי", "איי הבהאמה", "הרפובליקה הדומיניקנית · פונטה קאנה", "סיישל", "מאוריציוס", "טנזניה · זנזיבר",
    "קפריסין · פאפוס, איה נאפה ולרנקה", "ספרד · איביזה, מיורקה והאיים הקנריים", "תאילנד · פוקט, קוסמוי וקראבי",
    "יוון · כרתים, רודוס, קורפו, מיקונוס וסנטוריני", "מקסיקו · קנקון והריביירה מאיה",
  ]);
  assert.ok(dialog.cards.every((card) => card.summary.length > 100 && card.more.text), "the client's summaries; the details stay");
});

test("Maldives and Bali are nowhere on the site (the content defaults of every key)", () => {
  const { defaults } = load("src/lib/content/defaults.ts");
  const hits = [];
  const walk = (value, path) => {
    if (typeof value === "string") { if (/מלדיב|באלי|אינדונזיה/.test(value.replaceAll("באליים", ""))) hits.push(`${path}: ${value}`); }
    else if (value && typeof value === "object") for (const key of Object.keys(value)) walk(value[key], `${path}.${key}`);
  };
  walk(defaults, "content");
  assert.deepEqual(hits, []);
});

test("family dialog: the same 13 destinations, in the client's order, with her summaries", () => {
  const { dialog } = load("src/content/dialogs/vacation-family.ts");
  assert.deepEqual(dialog.cards.map((card) => card.titleHe), [
    "סלובניה", "סינגפור", "קוסטה דוראדה, ספרד", "קפריסין", "כרתים ורודוס, יוון", "תאילנד", "דובאי ואבו דאבי, איחוד האמירויות", "אגם גארדה, איטליה",
    "טירול וזלצבורג, אוסטריה", "הולנד", "פריז, צרפת", "אורלנדו, ארצות הברית", "היער השחור, גרמניה",
  ]);
  assert.equal(dialog.cards[0].summary, "פנינת טבע ירוקה וקומפקטית שבה הכול קרוב — אגם בלד הקסום, מערות נטיפים עצומות, קניונים מרשימים ומסלולי הליכה קלילים ומהנים למשפחות.");
  assert.ok(dialog.note && dialog.noteTitle, "the dialog's own note stays");
});

test("cruise styles: the client's intro opens each style's window; the short line on the tile is unchanged", () => {
  const { cruiseDialogs } = load("src/content/dialogs/ships.ts");
  const { cruiseTiles } = load("src/content/cruises.ts");
  assert.equal(cruiseDialogs.friends.intro, "אווירה תוססת, בריכות, מסיבות סיפון, ברים, מופעים וקזינו, עם המון אטרקציות משותפות ביום ופינוקים בערב — בלי צורך לתכנן כל נסיעה וכל ארוחה לבד.");
  for (const id of ["friends", "nature", "kids", "luxury", "couple", "quiet"]) assert.ok(cruiseDialogs[id].intro.length > 100, id);
  assert.match(cruiseDialogs.kids.intro, /Legend of the Seas/);
  // updated 2026-12 (organized and kosher cruises): eight styles.
  assert.deepEqual(cruiseTiles.tiles.map((tile) => tile.text.length < 40), [true, true, true, true, true, true, true, true], "the tile keeps its short line");
});

test("cruises page: the client's headings and intros; no 'DRAFT copy' note is left on her texts", () => {
  const { alreadyAbroad, cruiseCompanies, cruiseRoutes, futureCruises } = load("src/content/cruises.ts");
  assert.equal(alreadyAbroad.text, "אפשר לשלב הפלגה כחלק מהחופשה הקיימת — בלי להוסיף טיסות מיותרות. ספרו לנו באיזו עיר תהיו ומתי, ונאתר עבורכם נמל יציאה קרוב ומסלול שמתאים בדיוק להמשך הטיול.");
  assert.match(alreadyAbroad.title, /^כבר מתכננים טיול לחו.ל\?$/);
  assert.equal(futureCruises.intro, "מסלולים שכבר פורסמו לשנים הקרובות — הזדמנות לשריין מראש חדרים מבוקשים, סוויטות ומחירי השקה מוקדמים לאירועים מיוחדים, חגים או טיולים גדולים.");
  assert.equal(cruiseCompanies.intro, "התרשמתם מחברה או מסלול? דברו איתנו ונתאים לכם את ההפלגה, החדר והמחיר המשתלם ביותר");
  assert.equal(cruiseRoutes.tiles.some((tile) => tile.id === "hawaii"), false);
  const { readFileSync } = require("node:fs");
  const source = readFileSync("src/content/cruises.ts", "utf8");
  const block = (from, to) => source.slice(source.indexOf(from), source.indexOf(to));
  for (const [from, to] of [["export const cruiseRoutes", "export const cruiseTips"], ["export const alreadyAbroad", "export const cruisesCta"]]) assert.doesNotMatch(block(from, to), /DRAFT copy/);
});

test("cruiseExtras: a company's description is optional in the schema and limited like any text", () => {
  const { defaults } = load("src/lib/content/defaults.ts");
  const { validateDoc } = load("src/lib/content/schema.ts");
  const doc = (data) => ({ schemaVersion: 1, key: "cruiseExtras", version: 1, published: { data, updatedAt: "2026-12-01T10:00:00.000Z" }, draft: null });
  const extras = defaults.cruiseExtras;
  assert.equal(extras.companies.length, 8);
  assert.ok(extras.companies.every((line) => line.description), "every line has the client's description");
  assert.equal(validateDoc("cruiseExtras", doc(extras)).ok, true);
  const without = { ...extras, companies: extras.companies.map((line) => Object.fromEntries(Object.entries(line).filter(([name]) => name !== "description"))) };
  assert.equal(validateDoc("cruiseExtras", doc(without)).ok, true, "a document stored before the field stays valid");
  const long = { ...extras, companies: extras.companies.map((line, i) => (i ? line : { ...line, description: "א".repeat(1201) })) };
  assert.equal(validateDoc("cruiseExtras", doc(long)).ok, false);
});
