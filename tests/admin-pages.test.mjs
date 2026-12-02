// E6 U-H: the page content editors (homePage / vacationsPage / cruisesPage / contactPage) in the admin tabs. Renders the
// real components with the real defaults in JSDOM; the save goes through a stub action and the real validator.
import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { JSDOM } from "jsdom";
import createLoader from "./load-source.cjs";

const ADMIN = "src/components/admin";
const router = { push() {}, replace() {}, refresh() {}, back() {}, prefetch() {} };
const load = createLoader({ "next/navigation": { useRouter: () => router, usePathname: () => "/admin" }, "server-only": {} });
const { AdminScreen } = load(`${ADMIN}/AdminScreen.tsx`);
const { AdminShell } = load(`${ADMIN}/AdminHeader.tsx`);
const PagePanels = load(`${ADMIN}/PagePanels.tsx`);
const { EditorContext } = load(`${ADMIN}/Fields.tsx`);
const { stubActions } = load(`${ADMIN}/contract.ts`);
const { defaults } = load("src/lib/content/defaults.ts");
const { validateDoc } = load("src/lib/content/schema.ts");

/** The stored doc around `data`, as checkKey (model.ts) wraps it. */
const check = (key, data) => validateDoc(key, { schemaVersion: 1, key, version: 0, published: null, draft: { data, updatedAt: new Date().toISOString() } }, { provider: "local" });
const PANELS = { homePage: "HomePagePanel", vacationsPage: "VacationsPagePanel", cruisesPage: "CruisesPagePanel", contactPage: "ContactPagePanel" };
const TABS = { homePage: "עמוד הבית", vacationsPage: "חופשות בארץ ובעולם", cruisesPage: "קרוזים", contactPage: "צור קשר" };
const dom = (html) => new JSDOM(`<!doctype html><html lang="he" dir="rtl"><body>${html}</body></html>`).window.document;
const editor = { data: defaults, set() {}, issues: new Map(), confirm: async () => false, upload: async () => ({ error: "" }), discardUpload() {}, previews: new Map() };
const panel = (name) => dom(renderToStaticMarkup(createElement(EditorContext, { value: editor }, createElement(PagePanels[name]))));

/** `homePage.services[2].label` -> ["homePage", "services", 2, "label"]. */
const parse = (name) => name.split(/\.|\[(\d+)\]/).filter(Boolean).map((part) => (/^\d+$/.test(part) ? Number(part) : part));
const has = (value, path) => path.every((key) => {
  if (value === null || typeof value !== "object" || !Object.hasOwn(value, key)) return false;
  value = value[key];
  return true;
});

test("every field of every page editor is a path of the page model (no field outside the model)", () => {
  for (const [key, name] of Object.entries(PANELS)) {
    const names = [...panel(name).querySelectorAll("input[name], textarea[name], select[name]")].map((field) => field.getAttribute("name"));
    assert.ok(names.length > 3, `${name} renders fields`);
    for (const field of names) {
      const path = parse(field);
      assert.equal(path[0], key, `${field} belongs to ${key}`);
      // Optional fields (an intro, a tile's text) may be absent in the defaults; their parent must exist.
      assert.ok(has(defaults, path) || has(defaults, path.slice(0, -1)), `${field} is in the ${key} model`);
    }
  }
});

test("every group links to the public page in a new tab with rel=noopener noreferrer", () => {
  for (const name of Object.values(PANELS)) {
    const doc = panel(name);
    const links = [...doc.querySelectorAll("a")].filter((a) => a.textContent.startsWith("איפה זה באתר"));
    assert.equal(links.length >= doc.querySelectorAll("section > h3").length, true, `${name}: a link per group`);
    for (const link of links) {
      assert.equal(link.getAttribute("target"), "_blank");
      assert.equal(link.getAttribute("rel"), "noopener noreferrer");
      assert.match(link.getAttribute("href"), /^\/(vacations|cruises|contact)?(#[a-z-]+)?$/);
    }
  }
});

/** Renders `element` with react-dom/client in a JSDOM window (same adapter as admin-ui.test.mjs). */
async function inBrowser(element, run) {
  const window = new JSDOM('<!doctype html><html lang="he" dir="rtl"><body><div id="root"></div></body></html>', { pretendToBeVisual: true }).window;
  window.HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
  window.HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); this.dispatchEvent(new window.Event("close")); };
  window.scrollTo = () => {}; // 2026-12-02: a new view scrolls to the top
  const globals = { window, document: window.document, navigator: window.navigator, HTMLElement: window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true, requestAnimationFrame: (cb) => setTimeout(cb, 0) };
  const saved = Object.fromEntries(Object.keys(globals).map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  for (const [key, value] of Object.entries(globals)) Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  try {
    const { act } = await import("react");
    const { createRoot } = await import("react-dom/client");
    const root = createRoot(window.document.getElementById("root"));
    await act(async () => root.render(element));
    await run(window, act);
    await act(async () => root.unmount());
  } finally {
    for (const [key, descriptor] of Object.entries(saved)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key];
    }
  }
}

const buttons = (doc, text) => [...doc.querySelectorAll("button")].filter((button) => !button.closest("dialog") && button.textContent.startsWith(text));

// updated 2026-12-01 (P-D7): the tabs became area tiles on a start screen; "חזרה למסך הראשי" goes back.
// updated 2026-12-02 (the WordPress-like layout): the areas are links in the dashboard's "עריכה מהירה" and in the side menu.
const tile = (doc, label) => [...doc.querySelectorAll('li > a[href^="#"]')].find((a) => a.querySelector("span span")?.textContent === label);
const menu = (doc, label) => [...doc.querySelectorAll('nav[aria-label="ניווט ניהול"] a')].find((a) => a.textContent === label);

test("each page key has its editor mounted in its area", async () => {
  await inBrowser(createElement(AdminShell, { logout: async () => {} }, createElement(AdminScreen, { initial: defaults, actions: stubActions })), async (window, act) => {
    const doc = window.document;
    for (const [key, area] of Object.entries(TABS)) {
      const button = menu(doc, area);
      assert.ok(button, `a "${area}" menu link`);
      await act(async () => button.click());
      assert.equal(doc.querySelector("h1").textContent, area);
      assert.ok(doc.querySelector(`[name^="${key}."]`), `the ${key} editor is in the "${area}" area`);
    }
  });
});

test("adding, editing and hiding a topic saves a contactPage doc that passes the schema, the hidden item kept", async () => {
  const calls = [];
  const actions = { ...stubActions, saveDraft: async (key, value, base) => { calls.push([key, value]); return { ok: true, version: base + 1 }; } };
  await inBrowser(createElement(AdminScreen, { initial: defaults, actions }), async (window, act) => {
    const doc = window.document;
    await act(async () => tile(doc, "צור קשר").click());
    await act(async () => buttons(doc, "הוספת נושא")[0].click());
    const topics = defaults.contactPage.quick.topics.length;
    const input = doc.querySelector(`[name="contactPage.quick.topics[${topics}].label"]`);
    assert.ok(input, "the new topic opens with its field");
    const setValue = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
    await act(async () => { setValue.call(input, "ירח דבש"); input.dispatchEvent(new window.Event("input", { bubbles: true })); });
    // updated 2026-12-01 (P-D7): hiding is a "הסתרה מהאתר" checkbox inside the opened row.
    const first = defaults.contactPage.quick.topics[0].label;
    await act(async () => buttons(doc, `1. ${first}`)[0].click());
    const hide = [...doc.querySelectorAll("label")].find((label) => label.textContent === `הסתרה מהאתר: ${first}`);
    await act(async () => doc.getElementById(hide.htmlFor).click());
    await act(async () => buttons(doc, "שמירה בלי לפרסם")[0].click());
  });
  assert.equal(calls.length, 1);
  const [key, value] = calls[0];
  assert.equal(key, "contactPage");
  const result = check(key, value);
  assert.equal(result.ok, true, JSON.stringify(result.issues));
  assert.deepEqual(result.doc.draft.data, value, "the validator dropped nothing: no field outside the model");
  const added = value.quick.topics.at(-1);
  assert.equal(added.label, "ירח דבש");
  assert.equal(added.visible, true);
  const hidden = value.quick.topics.find((topic) => topic.id === defaults.contactPage.quick.topics[0].id);
  assert.equal(hidden?.visible, false, "a hidden item stays in the doc with visible:false");
});

test("the defaults of every page key pass the schema unchanged", () => {
  for (const key of Object.keys(PANELS)) {
    const result = check(key, defaults[key]);
    assert.equal(result.ok, true, `${key}: ${JSON.stringify(result.issues)}`);
  }
});
