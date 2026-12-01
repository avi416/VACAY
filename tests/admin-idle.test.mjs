// E4-R4 N1: typing keeps the 30-minute session alive (keepAlive at most every 5 minutes, never on a timer alone), a
// warning from 25 minutes, and edits cut off by an expired session survive re-login through sessionStorage.
import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { createElement } from "react";
import { JSDOM } from "jsdom";
import createLoader from "./load-source.cjs";

const ADMIN = "src/components/admin";
const router = { push() {}, replace() {}, refresh() {}, back() {}, prefetch() {} };
const load = createLoader({ "next/navigation": { useRouter: () => router, usePathname: () => "/admin" }, "server-only": {} });
const { AdminScreen } = load(`${ADMIN}/AdminScreen.tsx`);
const { stubActions } = load(`${ADMIN}/contract.ts`);
const { defaults } = load("src/lib/content/defaults.ts");
const MINUTE = 60 * 1000;

/** A JSDOM window with a real origin (sessionStorage) as the globals; `run(window, act, mount)`; mount renders a fresh screen. */
async function inBrowser(run) {
  const window = new JSDOM('<!doctype html><html lang="he" dir="rtl"><body></body></html>', { url: "https://admin.example.com/admin", pretendToBeVisual: true }).window;
  window.HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
  const globals = { window, document: window.document, navigator: window.navigator, HTMLElement: window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true, requestAnimationFrame: (cb) => setTimeout(cb, 0) };
  const saved = Object.fromEntries(Object.keys(globals).map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  for (const [key, value] of Object.entries(globals)) Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  const roots = [];
  try {
    const { act } = await import("react");
    const { createRoot } = await import("react-dom/client");
    const mount = async (actions) => {
      for (const root of roots.splice(0)) await act(async () => root.unmount());
      window.document.body.innerHTML = '<div id="root"></div>';
      const root = createRoot(window.document.getElementById("root"));
      roots.push(root);
      await act(async () => root.render(createElement(AdminScreen, { initial: defaults, actions, initialView: "home" }))); // 2026-12-01 P-D7: the home area
    };
    try {
      await run(window, act, mount);
    } finally {
      for (const root of roots) await act(async () => root.unmount());
    }
  } finally {
    window.close(); // pretendToBeVisual keeps a frame timer alive otherwise
    for (const [key, descriptor] of Object.entries(saved)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key];
    }
  }
}

const field = (window) => window.document.querySelector('input[name="home.hero.subtitle"]');
async function type(window, act, value) {
  const input = field(window);
  Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set.call(input, value);
  await act(async () => input.dispatchEvent(new window.Event("input", { bubbles: true })));
}
const button = (window, text) => [...window.document.querySelectorAll("button")].find((element) => element.textContent === text);
const counting = (result = { ok: true }) => {
  const calls = [];
  return { calls, actions: { ...stubActions, keepAlive: async () => { calls.push(Date.now()); return result; } } };
};

test("typing calls keepAlive at most once every 5 minutes; no edits, no calls, even after 40 minutes", async (t) => {
  t.after(() => mock.timers.reset());
  mock.timers.enable({ apis: ["Date", "setInterval"], now: 1_000_000 });
  await inBrowser(async (window, act, mount) => {
    const idle = counting();
    await mount(idle.actions);
    await act(async () => mock.timers.tick(40 * MINUTE));
    assert.equal(idle.calls.length, 0, "an unattended screen never calls keepAlive");

    const busy = counting();
    await mount(busy.actions);
    await type(window, act, "כותרת א");
    await act(async () => mock.timers.tick(4 * MINUTE));
    await type(window, act, "כותרת ב");
    assert.equal(busy.calls.length, 1, "two edits within 5 minutes -> one call");
    await act(async () => mock.timers.tick(1 * MINUTE));
    await type(window, act, "כותרת ג");
    assert.equal(busy.calls.length, 2, "an edit 5 minutes after the last call refreshes again");
  });
});

test("from 25 minutes without activity a role=status warning offers \"המשך עבודה\", which calls keepAlive", async (t) => {
  t.after(() => mock.timers.reset());
  mock.timers.enable({ apis: ["Date", "setInterval"], now: 1_000_000 });
  await inBrowser(async (window, act, mount) => {
    const { calls, actions } = counting();
    await mount(actions);
    const text = "הכניסה תסתיים בעוד כמה דקות בגלל חוסר פעילות. שמרו את השינויים או המשיכו לערוך.";
    await act(async () => mock.timers.tick(24 * MINUTE));
    assert.ok(!window.document.body.textContent.includes(text), "no warning at 24 minutes");
    await act(async () => mock.timers.tick(1 * MINUTE));
    const warning = [...window.document.querySelectorAll('[role="status"]')].find((element) => element.textContent.includes(text));
    assert.ok(warning, "the warning sits in a role=status region");
    await act(async () => button(window, "המשך עבודה").click());
    assert.equal(calls.length, 1);
    assert.ok(!window.document.body.textContent.includes(text), "the warning closes after a successful refresh");
  });
});

test("a save answered `unauthorized` keeps the edits in sessionStorage; they come back after login, cleared by a save", async () => {
  await inBrowser(async (window, act, mount) => {
    await mount({ ...stubActions, saveDraft: async () => ({ ok: false, error: "unauthorized" }) });
    await type(window, act, "כותרת שלא נשמרה");
    await act(async () => button(window, "שמירה בלי לפרסם").click());
    assert.match(window.document.body.textContent, /יחזרו אחרי הכניסה/);
    assert.equal(JSON.parse(window.sessionStorage.getItem("vacay-admin-unsaved:home")).hero.subtitle, "כותרת שלא נשמרה");

    await mount(stubActions); // logged in again: a fresh screen with the server's content
    assert.equal(field(window).value, "כותרת שלא נשמרה");
    assert.match(window.document.body.textContent, /השינויים שלא נשמרו לפני שהכניסה הסתיימה הוחזרו/);
    await act(async () => button(window, "שמירה בלי לפרסם").click());
    assert.equal(window.sessionStorage.getItem("vacay-admin-unsaved:home"), null, "a successful save clears the stash");
  });
});
