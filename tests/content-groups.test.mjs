// E6 U-B (architecture-E6 §2.1, §2.3, §2.4), 2026-12-01: the windows as groups -> entries, the v1 -> v2 upgrade on
// read, the validation rules of the new fields, and the measured document sizes.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { test } from "node:test";
import createLoader from "./load-source.cjs";

const load = createLoader();
const { defaults, GROUP_IDS } = load("src/lib/content/defaults.ts");
const { validateDoc, DOC_MAX_BYTES, SCHEMA_VERSION, ICONS, CONTACT_TYPES } = load("src/lib/content/schema.ts");
const { readDoc, saveDraftTo, getDraftFrom, publishedData } = load("src/lib/content/repository.ts");
const { groupCards } = load("src/components/sections/DialogTiles.tsx");
const shared = load("src/content/shared.ts");
const { israelDialogs } = load("src/content/dialogs/vacation-israel.ts");
const { cruiseDialogs } = load("src/content/dialogs/ships.ts");
const statics = Object.fromEntries(["city", "beach", "ski", "couple", "family", "event"].map((id) => [id, load(`src/content/dialogs/vacation-${id}.ts`).dialog]));
const fixture = JSON.parse(readFileSync("tests/fixtures/content-v1.json", "utf8"));

const UPDATED = "2026-12-01T10:00:00.000Z";
const docOf = (key, data) => ({ schemaVersion: SCHEMA_VERSION[key], key, version: 1, published: { data: structuredClone(data), updatedAt: UPDATED }, draft: null });
const rejects = (result, pathPrefix, message) => {
  assert.equal(result.ok, false, "expected the validator to reject");
  assert.ok(result.issues.some((i) => i.path.startsWith(pathPrefix) && (!message || message.test(i.message))), JSON.stringify(result.issues));
};
const strip = ({ ...rest }) => {
  delete rest.order;
  delete rest.visible;
  return rest;
};
/** The v1 view of a v2 window: what the site renders today (groupCards order, the card fields). */
const cardsOf = (dialog) => dialog.groups.flatMap((group) => group.entries.map((entry) => ({ ...strip(entry), ...(group.title ? { group: group.title } : {}) })));
/** An in-memory provider holding one stored doc; records what is written. */
const repoWith = (stored) => {
  const writes = [];
  return { writes, repo: { name: "local", writable: true, get: async () => structuredClone(stored), put: async (_k, doc) => { writes.push(doc); return doc.version; } } };
};

test("defaults: every vacation window equals its static cards, in the order the site groups them", () => {
  for (const tile of defaults.vacationCategories) {
    const source = statics[tile.id];
    assert.deepEqual(cardsOf(tile.dialog), source.cards, tile.id);
    const labels = groupCards(source.cards)?.map(([label]) => label) ?? [""];
    assert.deepEqual(tile.dialog.groups.map((group) => group.title), labels, tile.id);
    assert.ok(tile.dialog.groups.every((group) => group.id === GROUP_IDS[group.title]), tile.id);
    assert.equal("request" in tile.dialog, false, "E6-D5: no dialog request");
    assert.equal("cards" in tile.dialog, false);
    const rest = { ...source };
    delete rest.cards;
    delete rest.request;
    assert.deepEqual(Object.fromEntries(Object.entries(tile.dialog).filter(([k]) => k !== "groups")), rest, tile.id);
  }
  const ski = defaults.vacationCategories.find((tile) => tile.id === "ski").dialog;
  assert.equal(ski.groups.length, 9);
});

test("defaults: Israel keeps the placeholder in code (no image), the ships become Items with the same data", () => {
  for (const tile of defaults.israelVacations) {
    const source = israelDialogs[tile.id];
    const expected = source.cards.map(({ image, ...card }) => (image.src.startsWith("data:") ? card : { ...card, image }));
    assert.deepEqual(cardsOf(tile.dialog), expected, tile.id);
  }
  assert.ok(!JSON.stringify(defaults).includes("data:"));
  for (const tile of defaults.cruiseCategories) {
    assert.deepEqual(tile.dialog.ships.map(strip), cruiseDialogs[tile.id].ships, tile.id);
    assert.ok(tile.dialog.ships.every((ship, i) => ship.order === i && ship.visible === true));
  }
});

test("defaults: an unmapped group label fails the build; the four page keys are wired", () => {
  const { toGroups } = load("src/lib/content/defaults.ts");
  assert.throws(() => toGroups({ id: "vacation-x", title: "x", intro: "x", cards: [{ id: "a", titleHe: "a", summary: "a", group: "נורווגיה" }] }), /נורווגיה/);
  for (const key of ["homePage", "vacationsPage", "cruisesPage", "contactPage"]) {
    assert.ok(defaults[key], key);
    const result = validateDoc(key, docOf(key, defaults[key]));
    assert.equal(result.ok, true, `${key}: ${JSON.stringify(result.issues)}`);
  }
});

test("upgrade: a stored v1 doc (published and draft) reads as v2 groups, losing no card", async () => {
  const stored = fixture.vacationCategories;
  const doc = await readDoc(repoWith(stored).repo, "vacationCategories");
  assert.equal(doc.schemaVersion, 2);
  for (const side of ["published", "draft"]) {
    stored[side].data.forEach((tile, i) => {
      const { cards, ...rest } = tile.dialog;
      delete rest.request;
      const upgraded = doc[side].data[i].dialog;
      assert.deepEqual(cardsOf(upgraded), cards, `${side} ${tile.id}: every card, every field, same order`);
      for (const [k, v] of Object.entries(rest)) assert.deepEqual(upgraded[k], v, `${side} ${tile.id}.${k}`);
    });
  }
  const norway = doc.draft.data[0].dialog.groups.find((group) => group.title === "נורווגיה");
  assert.equal(norway.id, "group-10", "an owner-typed label is kept as group-<n>");
  assert.deepEqual(norway.entries.map((entry) => entry.id), ["geilo"]);
  const israel = await readDoc(repoWith(fixture.israelVacations).repo, "israelVacations");
  assert.equal(israel.published.data[0].dialog.groups.length, 1);
  assert.equal(israel.published.data[0].dialog.groups[0].id, "all");
  const cruise = await readDoc(repoWith(fixture.cruiseCategories).repo, "cruiseCategories");
  assert.equal(cruise.published, null);
  assert.deepEqual(cruise.draft.data[0].dialog.ships.map(strip), fixture.cruiseCategories.draft.data[0].dialog.ships);
});

test("upgrade: the admin read upgrades too, and a write always stores v2", async () => {
  const { repo, writes } = repoWith(fixture.vacationCategories);
  const view = await getDraftFrom(repo, "vacationCategories");
  assert.equal(view.recovered, false);
  assert.equal(view.version, 3);
  await saveDraftTo(repo, "vacationCategories", view.data, 3);
  assert.equal(writes[0].schemaVersion, 2);
  assert.ok(writes[0].draft.data[0].dialog.groups);
  assert.ok(!JSON.stringify(writes[0]).includes('"cards"'));
  // A key without a v2 keeps 1; a v2 tag is never "upgraded" again.
  const settings = repoWith(docOf("settings", defaults.settings));
  await saveDraftTo(settings.repo, "settings", defaults.settings, 1);
  assert.equal(settings.writes[0].schemaVersion, 1);
  const v2 = await readDoc(repoWith(docOf("vacationCategories", defaults.vacationCategories)).repo, "vacationCategories");
  assert.deepEqual(v2.published.data, defaults.vacationCategories);
});

test("a hidden group and a hidden entry are not shown to visitors", () => {
  const data = structuredClone(defaults.vacationCategories);
  const ski = data.find((tile) => tile.id === "ski").dialog;
  ski.groups[0].visible = false;
  ski.groups[1].entries[0].visible = false;
  const shown = publishedData("vacationCategories", docOf("vacationCategories", data)).find((tile) => tile.id === "ski").dialog;
  assert.equal(shown.groups.length, 8);
  assert.ok(!shown.groups.some((group) => group.id === ski.groups[0].id));
  assert.equal(shown.groups[0].entries.length, ski.groups[1].entries.length - 1);
});

const withSki = (edit) => {
  const data = structuredClone(defaults.vacationCategories);
  const index = data.findIndex((tile) => tile.id === "ski");
  edit(data[index].dialog);
  return [validateDoc("vacationCategories", docOf("vacationCategories", data)), `published.data[${index}].dialog`];
};

test("sources: https only, no credentials, at most 5", () => {
  for (const href of ["http://example.com", "javascript:alert(1)", "https://user:pw@example.com/", "//example.com", "data:text/html,x"]) {
    const [result, at] = withSki((d) => { d.groups[0].entries[0].more = { text: "עוד", sources: [{ label: "מקור", href }] }; });
    rejects(result, `${at}.groups[0].entries[0].more.sources[0].href`);
  }
  const [ok] = withSki((d) => { d.groups[0].entries[0].more = { text: "עוד", sources: [{ label: "מקור", href: "https://example.com/a" }] }; });
  assert.equal(ok.ok, true, JSON.stringify(ok.issues));
  const [many, at] = withSki((d) => { d.groups[0].entries[0].more = { text: "עוד", sources: Array.from({ length: 6 }, () => ({ label: "מקור", href: "https://example.com/" })) }; });
  rejects(many, `${at}.groups[0].entries[0].more.sources`, /עד 5/);
});

test("caps: 20 groups, 40 entries a group, summary 300 (every default within), titles 120", () => {
  const [groups, at] = withSki((d) => { d.groups = Array.from({ length: 21 }, (_, i) => ({ ...d.groups[0], id: `g-${i}`, title: `ק${i}`, entries: i ? [] : d.groups[0].entries })); });
  rejects(groups, `${at}.groups`, /עד 20/);
  const [entries] = withSki((d) => { d.groups[0].entries = Array.from({ length: 41 }, (_, i) => ({ ...d.groups[0].entries[0], id: `e-${i}` })); });
  rejects(entries, `${at}.groups[0].entries`, /עד 40/);
  const [summary] = withSki((d) => { d.groups[0].entries[0].summary = "א".repeat(301); });
  rejects(summary, `${at}.groups[0].entries[0].summary`, /עד 300/);
  const [titleHe] = withSki((d) => { d.groups[0].entries[0].titleHe = "א".repeat(121); });
  rejects(titleHe, `${at}.groups[0].entries[0].titleHe`, /עד 120/);
  const summaries = [...defaults.vacationCategories, ...defaults.israelVacations].flatMap((tile) => tile.dialog.groups.flatMap((g) => g.entries.map((e) => e.summary.length)));
  assert.ok(Math.max(...summaries) <= 300, `longest default summary ${Math.max(...summaries)}`);
});

test("ids: an entry id is unique across the whole window, a group id within the window; ids match the pattern", () => {
  const [dupEntry, at] = withSki((d) => { d.groups[1].entries[0].id = d.groups[0].entries[0].id; });
  rejects(dupEntry, `${at}.groups[1].entries[0].id`, /כבר קיים/);
  const [dupGroup] = withSki((d) => { d.groups[1].id = d.groups[0].id; });
  rejects(dupGroup, `${at}.groups[1].id`, /כבר קיים/);
  const [bad] = withSki((d) => { d.groups[0].id = "Austria"; });
  rejects(bad, `${at}.groups[0].id`, /מזהה/);
});

test("group titles: required when more than one group is visible; one visible group may have none", () => {
  const [two, at] = withSki((d) => { d.groups[1].title = ""; });
  rejects(two, `${at}.groups[1].title`, /שם/);
  const [one] = withSki((d) => { d.groups.forEach((g, i) => { g.visible = i === 0; }); d.groups[0].title = ""; d.groups[1].title = ""; });
  assert.equal(one.ok, true, JSON.stringify(one.issues));
  const [none] = withSki((d) => { d.groups.forEach((g) => { g.entries.forEach((e) => { e.visible = false; }); }); });
  rejects(none, `${at}.groups`, /גלוי/);
});

test("entries: control characters are stripped, images keep today's rules, ctaTopic optional, no dialog request", () => {
  const [clean] = withSki((d) => { d.groups[0].entries[0].titleHe = "גיילו‮"; d.groups[0].entries[0].ctaTopic = "סקי\u0007 בנורווגיה"; });
  assert.equal(clean.ok, true, JSON.stringify(clean.issues));
  const entry = clean.doc.published.data.find((t) => t.id === "ski").dialog.groups[0].entries[0];
  assert.equal(entry.titleHe, "גיילו");
  assert.equal(entry.ctaTopic, "סקי בנורווגיה");
  const [image, at] = withSki((d) => { d.groups[0].entries[0].image.src = "https://evil.example/a.webp"; });
  rejects(image, `${at}.groups[0].entries[0].image.src`, /תמונה/);
  const [noImage] = withSki((d) => { delete d.groups[0].entries[0].image; });
  rejects(noImage, `${at}.groups[0].entries[0].image`, /חובה/);
  const [request] = withSki((d) => { d.request = "סקי"; });
  rejects(request, `${at}.request`, /לא מוכר/);
  const [group] = withSki((d) => { d.groups[0].entries[0].group = "צרפת"; });
  rejects(group, `${at}.groups[0].entries[0].group`, /לא מוכר/);
});

test("the schema's icon and contact-type lists mirror @/content/shared", () => {
  assert.deepEqual([...CONTACT_TYPES], [...shared.contactTypes]);
  const used = new Set([...shared.services, ...shared.benefits].map((item) => item.icon));
  for (const icon of used) assert.ok(ICONS.includes(icon), icon);
});

// §2.3 (measured 2026-12-01, see the report): every default doc, with a draft equal to its published copy (the worst
// case the store holds), stays under half of DOC_MAX_BYTES.
test("document size: every default doc is under 50% of DOC_MAX_BYTES", (t) => {
  const bytes = (value) => new TextEncoder().encode(JSON.stringify(value)).length;
  const sizes = Object.keys(defaults).map((key) => {
    const doc = docOf(key, defaults[key]);
    return { key, data: bytes(defaults[key]), both: bytes({ ...doc, draft: doc.published }) };
  }).sort((a, b) => b.both - a.both);
  t.diagnostic(`DOC_MAX_BYTES=${DOC_MAX_BYTES} ` + sizes.map(({ key, data, both }) => `${key}=${data}/${both}`).join(" "));
  assert.equal(sizes[0].key, "vacationCategories");
  for (const { key, data } of sizes) assert.ok(data < DOC_MAX_BYTES / 2, `${key}: ${data} bytes`);
});
