// E6 PR-2 U-K: "find a sentence" in the admin. findText on the real defaults (Hebrew normalization, paths that resolve),
// the empty and too-short paths, and the search form in JSDOM (label, live count, results as buttons, jump to a nested field).
import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { JSDOM } from "jsdom";
import createLoader from "./load-source.cjs";

const ADMIN = "src/components/admin";
const router = { push() {}, replace() {}, refresh() {}, back() {}, prefetch() {} };
const load = createLoader({ "next/navigation": { useRouter: () => router, usePathname: () => "/admin" }, "server-only": {} });
const { findText, normalize } = load(`${ADMIN}/search.ts`);
const { getAt } = load(`${ADMIN}/model.ts`);
const { defaults } = load("src/lib/content/defaults.ts");

const FAQ = "כבר מטיילים בחו״ל. אפשר להוסיף הפלגה?";

test("findText finds a Hebrew sentence with and without niqqud, and with ״ or \"", () => {
  for (const query of ["מטיילים בחו״ל", "מְטַיְּילִים֑ בחו\"ל", "  מטיילים   בחו'ל ", "בחו׳ל"]) {
    const hit = findText(defaults, query).find((result) => result.label === FAQ);
    assert.ok(hit, `no result for ${JSON.stringify(query)}`);
    assert.equal(hit.tab, "home");
    assert.equal(hit.key, "home");
    assert.equal(getAt(defaults, hit.path), FAQ, "the path resolves to the string in the data");
  }
  // niqqud in the data: "נִיסִי ביץ׳" is found by plain letters.
  assert.ok(findText(defaults, "ניסי ביץ'").some((result) => result.tab === "vacations"));
  assert.equal(normalize("ABC  ד"), "abc ד");
});

test("findText: no match and a too-short query give an empty array", () => {
  assert.deepEqual(findText(defaults, "זהטקסטשלאקייםבאתר"), []);
  assert.deepEqual(findText(defaults, "ב"), []);
  assert.deepEqual(findText(defaults, "  "), []);
  // ids and photo paths are not text to edit
  assert.ok(findText(defaults, "/images/").every((result) => !["src", "id"].includes(result.path.at(-1))));
});

async function inDom(run) {
  const window = new JSDOM('<!doctype html><html lang="he" dir="rtl"><body><div id="root"></div></body></html>', { pretendToBeVisual: true }).window;
  const globals = { window, document: window.document, navigator: window.navigator, HTMLElement: window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true };
  const saved = Object.fromEntries(Object.keys(globals).map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  for (const [key, value] of Object.entries(globals)) Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  try {
    const { act } = await import("react");
    const { createRoot } = await import("react-dom/client");
    const root = createRoot(window.document.getElementById("root"));
    const type = async (input, value) => act(async () => {
      Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set.call(input, value);
      input.dispatchEvent(new window.Event("input", { bubbles: true }));
    });
    await run({ window, document: window.document, act, root, type });
    await act(async () => root.unmount());
  } finally {
    for (const [key, descriptor] of Object.entries(saved)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key];
    }
  }
}

test("the search form: a <label>, a live Hebrew count, the hint, the empty message and results as buttons", async () => {
  const { AdminSearch } = load(`${ADMIN}/AdminSearch.tsx`);
  await inDom(async ({ document, act, root, type }) => {
    await act(async () => root.render(createElement(AdminSearch, { data: defaults, onJump() {} })));
    const form = document.querySelector('form[role="search"]');
    const input = form.querySelector("input");
    assert.equal(document.querySelector(`label[for="${input.id}"]`)?.textContent, "רוצים לשנות משפט שראיתם באתר?");
    const live = form.querySelector('[aria-live="polite"]');
    assert.equal(live.textContent, "");
    await type(input, "ב");
    assert.equal(live.textContent, "כותבים לפחות 2 אותיות.");
    await type(input, "זהטקסטשלאקייםבאתר");
    assert.equal(live.textContent, "לא נמצא טקסט כזה. נסו מילה אחרת מתוך המשפט.");
    assert.equal(form.querySelectorAll("li").length, 0);
    await type(input, "מטיילים בחו\"ל");
    assert.match(live.textContent, /^נמצאה תוצאה אחת\.|^נמצאו \d+ תוצאות\.$/);
    const result = form.querySelector("ul > li > button");
    assert.equal(result?.getAttribute("type"), "button");
    assert.match(result.textContent, /בחו״ל/);
    // No editor on the page: the field cannot be reached, and the user is told so in Hebrew.
    await act(async () => result.click());
    for (let i = 0; i < 20 && !form.querySelector('[role="alert"]'); i++) await act(() => new Promise((resolve) => setTimeout(resolve, 5)));
    assert.match(form.querySelector('[role="alert"]')?.textContent ?? "", /^אי אפשר לפתוח את השדה הזה מכאן\. הוא נמצא באזור "עמוד הבית"/);
  });
});

test("a result opens its tab, list items and Drill level, then focuses the field", async () => {
  const { AdminScreen } = load(`${ADMIN}/AdminScreen.tsx`);
  await inDom(async ({ document, act, root, type }) => {
    await act(async () => root.render(createElement(AdminScreen, { initial: defaults })));
    await type(document.querySelector('form[role="search"] input'), "צ׳כיה · פראג");
    const button = [...document.querySelectorAll('form[role="search"] li button')].find((item) => /חופשות/.test(item.textContent));
    assert.ok(button, "a vacations result");
    await act(async () => button.click());
    for (let i = 0; i < 20 && !document.activeElement?.name; i++) await act(() => new Promise((resolve) => setTimeout(resolve, 5)));
    const focused = document.activeElement;
    assert.match(focused.name ?? "", /^vacationCategories\[0\]\.dialog\.groups\[0\]\.entries\[5\]\./);
    assert.equal(focused.value, "צ׳כיה · פראג");
    assert.equal(focused.closest("[hidden]"), null);
    assert.ok(focused.parentElement.classList.contains("found"), "the field is highlighted");
    assert.equal(document.querySelector('form[role="search"] [role="alert"]'), null);
  });
});
