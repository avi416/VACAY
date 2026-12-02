// P-D7 + U-M (2026-12-01): the parallel admin's look and flow on our content layer. The start screen (search card, area
// tiles, no leads/campaigns/UI strings/legal), a section view and back, rows that open, the bottom bar's status line,
// a blocked publish that lists its issues in plain Hebrew, and "גרסאות קודמות" with restore and its failures.
// updated 2026-12-02 (the WordPress-like layout): the start screen became the dashboard (boxes; the areas are links in
// "עריכה מהירה"), "חזרה למסך הראשי" became the side menu, and the status line lives in the "פרסום" box.
import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { JSDOM } from "jsdom";
import createLoader from "./load-source.cjs";

const ADMIN = "src/components/admin";
const router = { push() {}, replace() {}, refresh() {}, back() {}, prefetch() {} };
const load = createLoader({ "next/navigation": { useRouter: () => router, usePathname: () => "/admin" }, "server-only": {} });
const { AdminScreen } = load(`${ADMIN}/AdminScreen.tsx`);
const { AdminShell } = load(`${ADMIN}/AdminHeader.tsx`);
const { stubActions, ERROR_TEXT } = load(`${ADMIN}/contract.ts`);
const { plainPath } = load(`${ADMIN}/plain.ts`);
const { defaults } = load("src/lib/content/defaults.ts");

async function inBrowser(element, run) {
  const window = new JSDOM('<!doctype html><html lang="he" dir="rtl"><body><div id="root"></div></body></html>', { pretendToBeVisual: true }).window;
  window.HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
  window.HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); this.dispatchEvent(new window.Event("close")); };
  window.scrollTo = () => {};
  const globals = { window, document: window.document, navigator: window.navigator, HTMLElement: window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true, requestAnimationFrame: (cb) => setTimeout(cb, 0) };
  const saved = Object.fromEntries(Object.keys(globals).map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  for (const [key, value] of Object.entries(globals)) Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  try {
    const { act } = await import("react");
    const { createRoot } = await import("react-dom/client");
    const root = createRoot(window.document.getElementById("root"));
    await act(async () => root.render(element));
    await run(window.document, act, window);
    await act(async () => root.unmount());
  } finally {
    window.close();
    for (const [key, descriptor] of Object.entries(saved)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key];
    }
  }
}

const outside = (doc, text) => [...doc.querySelectorAll("button")].find((b) => !b.closest("dialog") && b.textContent.startsWith(text));
const inDialog = (doc, text) => [...doc.querySelectorAll("dialog button")].find((b) => b.textContent === text);
// updated 2026-12-02: the areas are links (`#area`) in the dashboard's "עריכה מהירה" box; the status line is marked.
const quick = (doc) => [...doc.querySelectorAll('li > a[href^="#"]')].filter((a) => !a.closest("nav") && a.querySelector("span span"));
const tiles = (doc) => quick(doc).map((a) => a.querySelector("span span").textContent);
const tile = (doc, label) => quick(doc).find((a) => a.querySelector("span span").textContent === label);
const menu = (doc, label) => [...doc.querySelectorAll('nav[aria-label="ניווט ניהול"] a')].find((a) => a.textContent === label);
const bar = (doc) => doc.querySelector("p[data-save-status]");
const status = (doc) => bar(doc).textContent;
const settle = async (act) => { for (let i = 0; i < 4; i++) await act(() => new Promise((resolve) => setTimeout(resolve, 0))); };

test("the dashboard: one h1, the five boxes, the search, the six areas with an about line, no leads/landings/legal/UI areas", async () => {
  await inBrowser(createElement(AdminScreen, { initial: defaults, actions: stubActions }), async (doc) => {
    assert.deepEqual([...doc.querySelectorAll("h1")].map((h) => h.textContent), ["לוח בקרה"]);
    const boxes = [...doc.querySelectorAll("section[aria-labelledby] > h2, section[aria-labelledby] > div > h2")].map((h) => h.textContent);
    assert.deepEqual(boxes, ["מצב האתר", "עריכה מהירה", "חיפוש מהיר", "פעילות אחרונה", "קישורים"]);
    for (const h2 of doc.querySelectorAll("section > h2[id], section > div > h2[id]")) assert.equal(h2.closest("section").getAttribute("aria-labelledby"), h2.id, h2.textContent);
    const outside = [...doc.querySelectorAll('a[target="_blank"]')];
    assert.deepEqual(outside.map((a) => a.getAttribute("rel")), outside.map(() => "noopener noreferrer"));
    assert.ok(outside.some((a) => a.getAttribute("href").endsWith("/legal")) && outside.some((a) => a.getAttribute("href").startsWith("https://wa.me/")));
    const search = doc.querySelector('form[role="search"]');
    assert.ok(search, "the search card");
    assert.equal(doc.querySelector(`label[for="${search.querySelector("input").id}"]`)?.textContent, "רוצים לשנות משפט שראיתם באתר?");
    assert.deepEqual(tiles(doc), ["עמוד הבית", "חופשות בארץ ובעולם", "קרוזים", "צור קשר", "תמונות", "פרטי העסק"]);
    for (const label of tiles(doc)) assert.ok(tile(doc, label).textContent.length > label.length + 10, `${label}: an about line`);
    assert.doesNotMatch(doc.body.textContent, /פניות|לידים|קמפיין|נחיתה|תנאי השימוש|מדיניות הפרטיות|הצהרת הנגישות|מילים קטנות/);
  });
});

test("entering an area and going back: h1, the hint, the page link in a new tab; the search hint after a jump", async () => {
  await inBrowser(createElement(AdminShell, { logout: async () => {} }, createElement(AdminScreen, { initial: defaults, actions: stubActions })), async (doc, act) => {
    await act(async () => tile(doc, "קרוזים").click());
    assert.equal(menu(doc, "קרוזים").getAttribute("aria-current"), "page");
    assert.deepEqual([...doc.querySelectorAll("h1")].map((h) => h.textContent), ["קרוזים"]);
    assert.match(doc.body.textContent, /לוחצים על שורה כדי לפתוח אותה ולערוך\./);
    const link = [...doc.querySelectorAll("a")].find((a) => a.textContent.startsWith("לראות את העמוד באתר"));
    assert.match(link.getAttribute("href"), /\/cruises$/);
    assert.equal(link.getAttribute("target"), "_blank");
    assert.equal(link.getAttribute("rel"), "noopener noreferrer");
    await act(async () => menu(doc, "לוח בקרה").click());
    assert.equal(doc.querySelector("h1").textContent, "לוח בקרה");
    assert.equal(menu(doc, "קרוזים").hasAttribute("aria-current"), false);
    await act(async () => menu(doc, "תמונות").click());
    assert.equal([...doc.querySelectorAll("a")].some((a) => a.textContent.startsWith("לראות את העמוד באתר")), false, "no page for the photos");
  });
});

test("a row opens on click: aria-expanded and the fields under it", async () => {
  await inBrowser(createElement(AdminScreen, { initial: defaults, actions: stubActions, initialView: "home" }), async (doc, act) => {
    const row = doc.querySelector("h3 > button[aria-expanded]");
    assert.equal(row.getAttribute("aria-expanded"), "false");
    const body = doc.getElementById(row.getAttribute("aria-controls"));
    assert.equal(body.hidden, true);
    await act(async () => row.click());
    assert.equal(row.getAttribute("aria-expanded"), "true");
    assert.equal(body.hidden, false);
    assert.ok(body.querySelector("input, textarea"), "the row's fields");
  });
});

test("the bottom bar's status line: up to date with the he-IL date, saved but not published, not saved", async () => {
  await inBrowser(createElement(AdminScreen, { initial: defaults, actions: stubActions, publishedAt: "2026-11-30T08:05:00.000Z", initialView: "home" }), async (doc, act, window) => {
    assert.equal(bar(doc).getAttribute("aria-live"), "polite");
    assert.equal(status(doc), "האתר מעודכן. פורסם לאחרונה ב־30.11.2026, 10:05");
    const input = doc.querySelector('input[name="home.hero.subtitle"]');
    Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set.call(input, "כותרת חדשה");
    await act(async () => input.dispatchEvent(new window.Event("input", { bubbles: true })));
    assert.equal(status(doc), "יש שינויים שעוד לא נשמרו");
    await act(async () => outside(doc, "שמירה בלי לפרסם").click());
    await settle(act);
    assert.equal(status(doc), "יש שינויים שמורים שעוד לא פורסמו באתר");
    assert.match(doc.body.textContent, /נשמר\. האתר עצמו עדיין לא השתנה/);
  });
});

test("publish asks first, and an invalid publish shows its issues with a plain-Hebrew path", async () => {
  const actions = { ...stubActions, publish: async () => ({ ok: false, error: "invalid", issues: [{ path: "hero.image.alt", message: "חסר תיאור לתמונה." }] }) };
  await inBrowser(createElement(AdminScreen, { initial: defaults, actions, unpublished: ["home"] }), async (doc, act) => {
    await act(async () => outside(doc, "פרסום באתר").click());
    const dialog = doc.querySelector("dialog");
    assert.ok(dialog.hasAttribute("open"), "our confirm dialog, not window.confirm");
    assert.equal(dialog.querySelector("h2").textContent, "לפרסם את השינויים?");
    await act(async () => inDialog(doc, "פרסום באתר").click());
    await settle(act);
    const alert = doc.querySelector('[role="alert"] ul')?.closest('[role="alert"]');
    assert.ok(alert, "the issues are in an alert");
    assert.match(alert.textContent, /^עוד לא פורסם\. צריך קודם לתקן את הדברים הבאים:/);
    assert.equal(alert.querySelector("li").textContent, "עמוד הבית › הפתיחה › תמונה › תיאור התמונה: חסר תיאור לתמונה.");
  });
});

test("plainPath names list items by their title and drops containers", () => {
  const path = "vacationCategories[0].dialog.groups[0].entries[0].image.alt";
  const group = defaults.vacationCategories[0];
  const expected = ["סוגי חופשות", group.title, "החלון", group.dialog.groups[0].title || "פריט 1", group.dialog.groups[0].entries[0].titleHe, "תמונה", "תיאור התמונה"];
  assert.equal(plainPath(path, defaults), expected.join(" › "));
});

const historyActions = (restoreVersion) => ({
  ...stubActions,
  listVersions: async (key) => ({ ok: true, versions: key === "home" ? [{ version: 3, date: "2026-11-20T10:00:00.000Z" }] : [] }),
  restoreVersion,
});

async function openHistory(doc, act) {
  const row = [...doc.querySelectorAll("h3 > button")].find((b) => b.textContent === "גרסאות קודמות");
  await act(async () => row.click());
  await settle(act);
  return doc.getElementById(row.getAttribute("aria-controls"));
}

test("history: the versions with he-IL dates, 'אין גרסאות קודמות' for a key with none, restore after a danger confirm", async () => {
  const calls = [];
  const actions = historyActions(async (key, version, base) => { calls.push([key, version, base]); return { ok: true, version: base + 1 }; });
  await inBrowser(createElement(AdminScreen, { initial: defaults, actions, versions: { home: 7 }, initialView: "home" }), async (doc, act) => {
    const body = await openHistory(doc, act);
    assert.match(body.textContent, /פורסם ב־20\.11\.2026, 12:00/);
    assert.match(body.textContent, /אין גרסאות קודמות/);
    await act(async () => [...body.querySelectorAll("button")].find((b) => b.textContent.startsWith("שחזור לטיוטה")).click());
    const dialog = doc.querySelector("dialog");
    assert.ok(dialog.hasAttribute("open"));
    assert.equal(doc.activeElement.textContent, "ביטול", "a danger confirm starts on the safe button");
    await act(async () => inDialog(doc, "שחזור לטיוטה").click());
    await settle(act);
    assert.deepEqual(calls, [["home", 3, 7]]);
    assert.match(body.textContent, /שוחזר לטיוטה\. כדי שזה יופיע באתר צריך לפרסם/);
  });
});

for (const code of ["conflict", "not_found", "read_only"]) {
  test(`history: a restore answered \`${code}\` shows its Hebrew message`, async () => {
    const actions = historyActions(async () => ({ ok: false, error: code }));
    await inBrowser(createElement(AdminScreen, { initial: defaults, actions, initialView: "home" }), async (doc, act) => {
      const body = await openHistory(doc, act);
      await act(async () => [...body.querySelectorAll("button")].find((b) => b.textContent.startsWith("שחזור לטיוטה")).click());
      await act(async () => inDialog(doc, "שחזור לטיוטה").click());
      await settle(act);
      assert.equal(body.querySelector('[role="alert"]')?.textContent, ERROR_TEXT[code]);
      assert.match(ERROR_TEXT[code], /[א-ת]/);
    });
  });
}
