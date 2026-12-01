import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { act, createElement, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import createLoader from "./load-source.cjs";

test("new routes start at top, reload restores location, and user scrolling cancels restoration", async () => {
  const dom = new JSDOM('<div id="root"></div><main id="content" tabindex="-1"></main>', { url: "https://example.com" });
  const saved = {};
  for (const key of ["window", "document", "sessionStorage", "history", "ResizeObserver", "requestAnimationFrame", "cancelAnimationFrame", "IS_REACT_ACT_ENVIRONMENT"]) saved[key] = Object.getOwnPropertyDescriptor(globalThis, key);
  const performanceMethod = Object.getOwnPropertyDescriptor(performance, "getEntriesByType");
  let pathname = "/"; let type = "navigate"; let observerCallback;
  const frames = new Map(); let frameId = 0;
  Object.defineProperty(performance, "getEntriesByType", { configurable: true, value: () => [{ type }] });
  Object.defineProperty(dom.window, "scrollY", { writable: true, value: 800 });
  dom.window.scrollTo = ({ top }) => { dom.window.scrollY = top; };
  dom.window.document.fonts = { ready: Promise.resolve() };
  Object.assign(globalThis, { window: dom.window, document: dom.window.document, sessionStorage: dom.window.sessionStorage, history: dom.window.history,
    IS_REACT_ACT_ENVIRONMENT: true,
    ResizeObserver: class { constructor(callback) { observerCallback = callback; } observe() {} disconnect() {} },
    requestAnimationFrame: (callback) => { frames.set(++frameId, callback); return frameId; }, cancelAnimationFrame: (id) => frames.delete(id) });
  const flush = () => { for (const [id, callback] of frames) { frames.delete(id); callback(); } };
  const load = createLoader({ "next/navigation": { usePathname: () => pathname, useSearchParams: () => new URLSearchParams() } });
  const { ScrollPosition } = load("src/components/layout/ScrollPosition.tsx");
  let root = createRoot(document.getElementById("root"));
  try {
    await act(async () => root.render(createElement(ScrollPosition)));
    flush(); assert.equal(window.scrollY, 0);
    window.scrollY = 700; pathname = "/contact";
    await act(async () => root.render(createElement(ScrollPosition)));
    flush(); assert.equal(window.scrollY, 0); assert.equal(document.activeElement.id, "content");
    window.scrollY = 540; window.dispatchEvent(new window.Event("pagehide"));
    assert.equal(JSON.parse(sessionStorage.getItem("vacay-reload-position")).y, 540);
    await act(async () => root.unmount());
    type = "reload"; window.scrollY = 0;
    root = createRoot(document.getElementById("root"));
    await act(async () => root.render(createElement(StrictMode, null, createElement(ScrollPosition))));
    flush(); assert.equal(window.scrollY, 540, "Reload restoration also works with Strict Mode's repeated effect setup");
    window.dispatchEvent(new window.Event("wheel")); window.scrollY = 300; observerCallback();
    assert.equal(window.scrollY, 300, "Late layout changes cannot undo user scrolling");
  } finally {
    await act(async () => root.unmount()); dom.window.close();
    for (const [key, descriptor] of Object.entries(saved)) { if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key]; }
    if (performanceMethod) Object.defineProperty(performance, "getEntriesByType", performanceMethod); else delete performance.getEntriesByType;
  }
});

test("phone input keeps digits, plus, spaces and dashes from pasted input and keeps the leading zero", async () => {
  const dom = new JSDOM('<div id="root"></div>');
  const previous = { window: globalThis.window, document: globalThis.document, IS_REACT_ACT_ENVIRONMENT: globalThis.IS_REACT_ACT_ENVIRONMENT };
  Object.assign(globalThis, { window: dom.window, document: dom.window.document, IS_REACT_ACT_ENVIRONMENT: true });
  const root = createRoot(document.getElementById("root"));
  try {
    const { PhoneInput } = createLoader()("src/components/ui/PhoneInput.tsx");
    await act(async () => root.render(createElement(PhoneInput, { name: "phone" })));
    const input = document.querySelector("input");
    input.value = "+972 50-123 45ab67";
    await act(async () => input.dispatchEvent(new window.Event("input", { bubbles: true })));
    assert.equal(input.value, "+972 50-123 4567");
    assert.deepEqual([input.inputMode, input.dir, input.maxLength], ["tel", "ltr", 23]);
  } finally { await act(async () => root.unmount()); Object.assign(globalThis, previous); dom.window.close(); }
});
