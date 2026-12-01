// E6 review fixes (2026-12-01): H1 a duplicated tile keeps its own window id, H2 tile grids never crash and an empty
// list hides its section, F1 the size cap runs before upgrade, F2 upgrade never pollutes Object.prototype, M1 upgrade
// cuts an over-long v1 summary to SUMMARY_MAX (idempotent).
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { JSDOM } from "jsdom";
import createLoader from "./load-source.cjs";

const load = createLoader({ "server-only": {} });
const { checkKey, cloneWithNewIds, renumber } = load("src/components/admin/model.ts");
const { defaults } = load("src/lib/content/defaults.ts");
const { DOC_MAX_BYTES, SUMMARY_MAX } = load("src/lib/content/schema.ts");
const { upgrade, readDoc } = load("src/lib/content/repository.ts");
const fixture = JSON.parse(readFileSync("tests/fixtures/content-v1.json", "utf8"));
const repoWith = (stored) => ({ name: "local", writable: true, get: async () => structuredClone(stored), put: async () => 1 });

test("H1: a duplicated tile (hidden, E6-D3) owns a window named after its new id, and the list still validates", () => {
  for (const key of ["vacationCategories", "israelVacations", "cruiseCategories", "places"]) {
    const list = defaults[key];
    const source = list[0];
    const copy = { ...cloneWithNewIds(source), visible: false }; // what ListEditor.duplicate makes
    assert.notEqual(copy.id, source.id, key);
    assert.equal(copy.visible, false, key);
    assert.equal(copy.dialog.id, `${source.dialog.id.slice(0, -source.id.length)}${copy.id}`, key);
    assert.deepEqual(checkKey(key, renumber([source, copy, ...list.slice(1)])), [], key);
  }
});

const nextCache = { cacheTag: () => {}, cacheLife: () => {}, updateTag: () => {} };
const nextUi = {
  "next/image": { __esModule: true, default: ({ src, alt }) => createElement("img", { src, alt }) },
  "next/link": { __esModule: true, default: ({ href, children, ...rest }) => createElement("a", { ...rest, href: String(href) }, children) },
};

/** Renders `src/app/<route>/page.tsx` over the local provider with `docs` ({ key: data }) published. */
async function renderPage(route, docs) {
  const file = path.join(mkdtempSync(path.join(tmpdir(), "e6-review-")), ".content-dev", "content.json");
  mkdirSync(path.dirname(file));
  const stored = Object.fromEntries(Object.entries(docs).map(([key, data]) => [key, { schemaVersion: 1, key, version: 1, published: { data, updatedAt: "2026-12-01T10:00:00.000Z" }, draft: null }]));
  writeFileSync(file, JSON.stringify(stored));
  process.env.CONTENT_PROVIDER = "local";
  try {
    const { createLocalProvider } = createLoader()("src/lib/content/local-provider.ts");
    const content = createLoader({ "next/cache": nextCache, "./local-provider": { createLocalProvider: () => createLocalProvider(file) } })("src/lib/content/index.ts");
    const page = createLoader({ ...nextUi, "@/lib/content": content })(route ? `src/app/${route}/page.tsx` : "src/app/page.tsx");
    return new JSDOM(renderToStaticMarkup(await page.default())).window.document;
  } finally {
    delete process.env.CONTENT_PROVIDER;
  }
}

const hidden = (list) => list.map((item) => ({ ...item, visible: false }));
const exploreOf = (count) => {
  const home = structuredClone(defaults.homePage);
  const base = home.explore.tiles;
  home.explore.tiles = Array.from({ length: count }, (_, i) => ({ ...base[i % base.length], id: `t${i}`, order: i, visible: true }));
  return home;
};

test("H2: the home explore row renders 1, 6, 7 and 12 visible tiles without throwing", async () => {
  for (const count of [1, 6, 7, 12]) {
    const doc = await renderPage("", { homePage: exploreOf(count) });
    assert.equal(doc.querySelectorAll('section[aria-labelledby="explore-title"] li').length, count, `${count}`);
  }
});

test("H2: an emptied list hides its whole section on /vacations and /cruises, heading included", async () => {
  const vacations = await renderPage("vacations", { israelVacations: hidden(defaults.israelVacations), places: [] });
  for (const id of ["israel-title", "regions-title", "inspiration-title"]) assert.equal(vacations.getElementById(id), null, id);
  assert.ok(vacations.getElementById("categories-title"), "a non-empty list keeps its section");
  const cruises = await renderPage("cruises", { cruiseExtras: { ...defaults.cruiseExtras, routes: [] } });
  assert.equal(cruises.getElementById("routes-title"), null);
  assert.ok(cruises.getElementById("styles-title"));
});

const big = () => ({ ...structuredClone(fixture.vacationCategories), pad: "x".repeat(DOC_MAX_BYTES) });

test("F1: an oversized stored v1 doc is not upgraded (same object back) and the read rejects it", async () => {
  const raw = big();
  assert.equal(upgrade("vacationCategories", raw), raw);
  await assert.rejects(readDoc(repoWith(raw), "vacationCategories"), { code: "invalid" });
});

test("F2: __proto__ / constructor keys in a stored v1 doc never reach Object.prototype", async () => {
  const text = JSON.stringify(fixture.vacationCategories).replace('"cards":[{', '"__proto__":{"polluted":1},"constructor":{"prototype":{"polluted":1}},"cards":[{"__proto__":{"polluted":1},"constructor":{"prototype":{"polluted":1}},');
  assert.notEqual(text, JSON.stringify(fixture.vacationCategories), "the hostile keys were injected");
  const raw = JSON.parse(text);
  const upgraded = upgrade("vacationCategories", raw);
  assert.equal(upgraded.schemaVersion, 2);
  assert.equal({}.polluted, undefined);
  assert.equal(Object.prototype.polluted, undefined);
  await assert.rejects(readDoc(repoWith(raw), "vacationCategories"), { code: "invalid" });
  assert.equal({}.polluted, undefined);
});

test("M1: upgrade cuts an over-long v1 summary to SUMMARY_MAX, the doc reads as valid, and upgrade is idempotent", async () => {
  const raw = structuredClone(fixture.vacationCategories);
  raw.published.data[0].dialog.cards[0].summary = "א".repeat(1200);
  raw.published.data[0].dialog.cards[1].summary = `${"ב".repeat(SUMMARY_MAX - 1)}😀`; // the cut lands inside the emoji
  const once = upgrade("vacationCategories", raw);
  assert.deepEqual(upgrade("vacationCategories", once), once);
  const entries = once.published.data[0].dialog.groups.flatMap((group) => group.entries);
  assert.equal(entries.find((e) => e.id === raw.published.data[0].dialog.cards[0].id).summary, "א".repeat(SUMMARY_MAX));
  assert.equal(entries.find((e) => e.id === raw.published.data[0].dialog.cards[1].id).summary, "ב".repeat(SUMMARY_MAX - 1));
  const doc = await readDoc(repoWith(raw), "vacationCategories");
  assert.equal(doc.schemaVersion, 2);
});
