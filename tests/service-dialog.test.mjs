// Client update 2026-12-02 (update.md part 5): four of the "כל מה שצריך לחופשה" tiles open a window with the client's
// title and text and the button "בקשו הצעה מותאמת"; the tile is a <button>, and closing returns the focus to it.
import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { JSDOM } from "jsdom";
import axe from "axe-core";
import createLoader from "./load-source.cjs";

const load = createLoader({});
const { homeServices } = load("src/content/home.ts");
const { contactHref, dialogCopy } = load("src/content/shared.ts");
const { defaults } = load("src/lib/content/defaults.ts");
const { validateDoc } = load("src/lib/content/schema.ts");
const { withAddedSections } = createLoader({ "server-only": {} })("src/lib/content/repository.ts");

const doc = (data, draft = null) => ({ schemaVersion: 1, key: "homePage", version: 3, published: { data, updatedAt: "2026-12-01T10:00:00.000Z" }, draft });

test("the client's texts: the new intro, and a window title and text for flights, hotels, car rental and transfers only", () => {
  assert.equal(homeServices.intro, "אפשר להזמין כל שירות בנפרד — או לחבר טיסות, מלונות, רכב והעברות לחבילה אחת מסודרת ותפורה אישית.");
  assert.deepEqual(homeServices.tiles.map((tile) => [tile.id, tile.dialogTitle ?? null]), [
    ["flights", "טיסות שמותאמות בדיוק לקצב שלכם"], ["hotels", "לינה שנבחרה בקפידה — בדיוק במיקום הנכון"], ["car-rental", "חופש תנועה מלא בראש שקט"],
    ["transfers", "מהנחיתה ועד פתח המלון — בלי דאגות"], ["events", null], ["ski", null],
  ]);
  for (const tile of homeServices.tiles.slice(0, 4)) assert.ok(tile.dialogText.length > 150, tile.id);
  assert.equal(dialogCopy.serviceCta, "בקשו הצעה מותאמת");
});

test("homePage: the section is managed, optional in the schema, and its window fields are optional per tile", () => {
  const { tripServices, ...before } = defaults.homePage;
  assert.equal(tripServices.tiles.length, 6);
  assert.deepEqual(tripServices.tiles.map((tile) => Boolean(tile.dialogTitle && tile.dialogText)), [true, true, true, true, false, false]);
  assert.equal(validateDoc("homePage", doc(defaults.homePage)).ok, true, "with the section");
  assert.equal(validateDoc("homePage", doc(before)).ok, true, "a document stored before the section stays valid");
  const long = { ...tripServices, tiles: tripServices.tiles.map((tile, i) => (i ? tile : { ...tile, dialogText: "א".repeat(1201) })) };
  const result = validateDoc("homePage", doc({ ...before, tripServices: long }));
  assert.equal(result.ok, false);
  assert.match(result.issues[0].path, /tripServices\.tiles\[0\]\.dialogText$/);
});

test("a document stored before the section gets it from the defaults on read; a saved section is never touched", () => {
  const { tripServices, ...before } = defaults.homePage;
  const stored = doc(before, { data: before, updatedAt: "2026-12-01T11:00:00.000Z" });
  const filled = withAddedSections("homePage", stored);
  assert.deepEqual(filled.published.data.tripServices, tripServices);
  assert.deepEqual(filled.draft.data.tripServices, tripServices);
  assert.equal(stored.published.data.tripServices, undefined, "pure: the stored object is not changed");
  assert.equal(validateDoc("homePage", filled).ok, true);
  const edited = { ...tripServices, title: "כותרת של הבעלים", tiles: tripServices.tiles.slice(0, 1) };
  assert.deepEqual(withAddedSections("homePage", doc({ ...before, tripServices: edited })).published.data.tripServices, edited);
  assert.equal(withAddedSections("homePage", null), null);
  assert.deepEqual(withAddedSections("settings", doc(defaults.settings)), doc(defaults.settings), "other keys pass through");
});

/** A jsdom window with React DOM; jsdom has no showModal, so it is stubbed (as in dialog.test.mjs). */
async function mountDom() {
  const page = '<!doctype html><html lang="he" dir="rtl"><head><title>t</title></head><body><main><h1>עמוד</h1><h2>קטע</h2><div id="root"></div></main></body></html>';
  const dom = new JSDOM(page, { pretendToBeVisual: true, runScripts: "outside-only" });
  const { window } = dom;
  const keys = ["window", "document", "HTMLElement", "Node", "navigator"];
  const saved = Object.fromEntries(keys.map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  for (const key of keys) Object.defineProperty(globalThis, key, { value: key === "window" ? window : window[key], configurable: true, writable: true });
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  window.HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
  window.HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); this.dispatchEvent(new window.Event("close")); };
  const { act } = await import("react");
  const { createRoot } = await import("react-dom/client");
  const root = createRoot(window.document.getElementById("root"));
  const restore = () => {
    act(() => root.unmount());
    for (const key of keys) { if (saved[key]) Object.defineProperty(globalThis, key, saved[key]); else delete globalThis[key]; }
  };
  return { window, root, act, restore };
}

async function audit(window) {
  window.eval(axe.source);
  const result = await window.axe.run(window.document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] }, rules: { "color-contrast": { enabled: false } } });
  // As text: the result arrays belong to the jsdom window, so deepEqual against a Node array would fail on the prototype.
  return JSON.stringify(result.violations.map(({ id, nodes }) => ({ id, elements: nodes.slice(0, 3).map((node) => node.html) })));
}

test("a service tile is a <button> that opens its window: the title (h3), the text and the button to the prefilled form; focus returns", async () => {
  const { window, root, act, restore } = await mountDom();
  try {
    const stubs = {
      "next/image": { __esModule: true, default: (props) => createElement("img", { src: props.src, alt: props.alt, width: props.width, height: props.height }) },
      "next/link": { __esModule: true, default: ({ href, ...props }) => createElement("a", { ...props, href: String(href) }) },
    };
    const { DialogTiles } = createLoader(stubs)("src/components/sections/DialogTiles.tsx");
    const image = { src: "/images/cards/owner/service-flights.webp", alt: "", width: 900, height: 1200 };
    const contents = {};
    const tiles = defaults.homePage.tripServices.tiles.map(({ id, title, text, type, topic, dialogTitle, dialogText }) => {
      const href = contactHref(type, topic);
      if (!dialogTitle || !dialogText) return { id, title, text, image, href };
      contents[`service-${id}`] = { kind: "service", data: { title: dialogTitle, text: dialogText, href } };
      return { id, title, text, image, dialog: `service-${id}` };
    });
    await act(async () => root.render(createElement(DialogTiles, { tiles, variant: "photo", contents })));
    const document = window.document;
    const buttons = [...document.querySelectorAll('article h3 > button[aria-haspopup="dialog"]')];
    assert.deepEqual(buttons.map((b) => b.textContent.trim()), ["טיסות", "מלונות", "השכרת רכב", "העברות"]);
    assert.equal(document.querySelectorAll("article h3 > a[href]").length, 2, "the two tiles without a window stay links");
    assert.equal(await audit(window), "[]", "axe: the row of tiles");

    for (const [index, id] of ["flights", "hotels", "car-rental", "transfers"].entries()) {
      const tile = homeServices.tiles.find((item) => item.id === id);
      buttons[index].focus();
      await act(async () => buttons[index].click());
      const dialog = document.querySelector("dialog[open]");
      assert.ok(dialog, `${id}: the window opens`);
      const heading = document.getElementById(dialog.getAttribute("aria-labelledby"));
      assert.equal(heading.tagName, "H3");
      assert.equal(heading.textContent, tile.dialogTitle);
      assert.ok([...dialog.querySelectorAll("p")].some((p) => p.textContent === tile.dialogText), `${id}: the text`);
      const links = [...dialog.querySelectorAll("a[href]")];
      assert.deepEqual(links.map((a) => [a.textContent, a.getAttribute("href")]), [["בקשו הצעה מותאמת", tile.href]], `${id}: one button, to the tile's own link`);
      assert.equal(links[0].hasAttribute("target"), false, "an internal link, same tab");
      assert.equal(await audit(window), "[]", `axe: the open ${id} window`);
      await act(async () => dialog.close());
      assert.equal(document.querySelector("dialog[open]"), null);
      assert.equal(document.activeElement, buttons[index], `${id}: the focus returns to the tile`);
    }
  } finally {
    restore();
  }
});
