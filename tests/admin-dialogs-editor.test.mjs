// E6 U-G: the dialogs editor. Add, move and duplicate on groups and items keep a document the server accepts;
// a duplicate starts hidden with fresh ids (E6-D3); a non-https source fails on the client; no `request` (E6-D5).
import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { JSDOM } from "jsdom";
import createLoader from "./load-source.cjs";

const ADMIN = "src/components/admin";
const load = createLoader({ "server-only": {} });
const { checkKey, cloneWithNewIds, moveBetween, renumber } = load(`${ADMIN}/model.ts`);
const { newEntry, newGroup, newVacationTile, newShip, VacationsPanel, CruisesPanel } = load(`${ADMIN}/Panels.tsx`);
const { EditorContext } = load(`${ADMIN}/Fields.tsx`);
const { defaults } = load("src/lib/content/defaults.ts");

const photo = defaults.vacationCategories[0].dialog.groups[0].entries[0].image;
const filled = (entry, name) => ({ ...entry, titleHe: name, summary: `${name}: תיאור קצר`, image: photo });
// The same copy ListEditor makes (E6-D3): new ids at every depth, hidden.
const duplicate = (item) => ({ ...cloneWithNewIds(item), visible: false });
const ids = (value) => JSON.stringify(value).match(/"id":"[^"]+"/g) ?? [];

function withWindow(change) {
  const [first, ...rest] = defaults.vacationCategories;
  return [{ ...first, dialog: change(first.dialog) }, ...rest];
}

test("add a group and an item, move the item between groups: the server check passes", () => {
  const tiles = withWindow((dialog) => {
    const added = { ...newGroup(), title: "קבוצה חדשה", entries: [filled(newEntry(), "יעד חדש")] };
    const groups = renumber([...dialog.groups, added]).map((group, index) => ({ ...group, title: group.title || `קבוצה ${index + 1}` }));
    const moved = moveBetween(groups, "entries", groups.length - 1, 0, 0);
    assert.equal(moved.at(-1).entries.length, 0);
    assert.equal(moved[0].entries.at(-1).titleHe, "יעד חדש");
    return { ...dialog, groups: moved };
  });
  assert.deepEqual(checkKey("vacationCategories", tiles), []);
});

test("a new tile (one group, one item) passes, and its window has no `request`", () => {
  for (const [key, prefix] of [["vacationCategories", "trip"], ["israelVacations", "il"]]) {
    const tile = newVacationTile(prefix);
    assert.equal("request" in tile.dialog, false);
    assert.equal("cards" in tile.dialog, false);
    const group = tile.dialog.groups[0];
    const ready = { ...tile, title: "חדש", dialog: { ...tile.dialog, title: "חלון", intro: "פתיחה", groups: [{ ...group, entries: [filled(newEntry(), "יעד")] }] } };
    assert.deepEqual(checkKey(key, [...defaults[key], ready]), [], key);
  }
  const withRequest = withWindow((dialog) => ({ ...dialog, request: "נושא" }));
  assert.ok(checkKey("vacationCategories", withRequest).some((issue) => /\.request$/.test(issue.path)), "the server rejects a dialog-level request");
});

test("duplicating a group and an item: hidden, fresh ids at every depth, and the check passes", () => {
  const tiles = withWindow((dialog) => {
    const [group] = dialog.groups;
    const groupCopy = duplicate(group);
    assert.equal(groupCopy.visible, false);
    const before = new Set(ids(group));
    for (const id of ids(groupCopy)) assert.ok(!before.has(id), `fresh id ${id}`);
    const entryCopy = duplicate(group.entries[0]);
    assert.equal(entryCopy.visible, false);
    assert.notEqual(entryCopy.id, group.entries[0].id);
    const first = { ...group, entries: renumber([group.entries[0], entryCopy, ...group.entries.slice(1)]) };
    const copyTitle = { ...groupCopy, title: `${group.title || "קבוצה"} (עותק)` };
    return { ...dialog, groups: renumber([first, copyTitle, ...dialog.groups.slice(1)]) };
  });
  assert.deepEqual(checkKey("vacationCategories", tiles), []);
});

test("a ship can be hidden and duplicated; the copy is hidden and the check passes", () => {
  const [first, ...rest] = defaults.cruiseCategories;
  const ships = first.dialog.ships;
  const copy = duplicate(ships[0]);
  assert.notEqual(copy.id, ships[0].id);
  const next = renumber([ships[0], copy, ...ships.slice(1)]);
  assert.deepEqual(checkKey("cruiseCategories", [{ ...first, dialog: { ...first.dialog, ships: next } }, ...rest]), []);
  assert.equal(typeof newShip().visible, "boolean");
});

test("a non-https source is rejected on the client, an https one passes", () => {
  const withSource = (href) => withWindow((dialog) => {
    const [group, ...others] = dialog.groups;
    const [entry, ...entries] = group.entries;
    return { ...dialog, groups: [{ ...group, entries: [{ ...entry, more: { text: "עוד", sources: [{ label: "אתר", href }] } }, ...entries] }, ...others] };
  });
  for (const href of ["http://example.com", "javascript:alert(1)", "ftp://example.com"]) {
    const issues = checkKey("vacationCategories", withSource(href));
    assert.ok(issues.some((issue) => /sources\[0\]\.href$/.test(issue.path)), href);
  }
  assert.deepEqual(checkKey("vacationCategories", withSource("https://example.com/page")), []);
});

test("the vacations panel edits `extra` and tile photos, and has no `request` or `cards` field", () => {
  const editor = { data: defaults, set() {}, issues: new Map([["vacationCategories[0].dialog.groups[0].title", ["x"]], ["israelVacations[0].title", ["x"]]]),
    confirm: async () => false, upload: async () => ({ error: "" }), discardUpload() {}, previews: new Map() };
  const html = renderToStaticMarkup(createElement(EditorContext, { value: editor }, createElement(VacationsPanel), createElement(CruisesPanel)));
  const doc = new JSDOM(`<!doctype html><html lang="he" dir="rtl"><body>${html}</body></html>`).window.document;
  const names = [...doc.querySelectorAll("[name]")].map((field) => field.getAttribute("name"));
  assert.ok(names.includes("vacationCategories[0].dialog.extra"));
  assert.ok(names.some((name) => /^vacationCategories\[0\]\.dialog\.groups\[0\]\.title$/.test(name)), "groups are editable");
  assert.ok(!names.some((name) => /\.request$|\.cards\b/.test(name)), names.filter((name) => /request|cards/.test(name)).join());
  assert.match(html, /עריכת הפריטים/);
  assert.match(html, /אם אין תמונה, מוצגת התמונה הקבועה/);
  for (const button of doc.querySelectorAll("button")) assert.ok(button.getAttribute("type"), "every button has a type");
});
