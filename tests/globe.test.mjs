// Owner 2026-11-30: the /destinations hero card is a decorative CSS globe (no text, no link) with a pause button
// (WCAG 2.2.2); the spin runs on transform only, stops under reduced motion and off screen.
import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync, readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import { act, createElement } from "react";
import createLoader from "./load-source.cjs";

const css = readFileSync("src/components/sections/globe-card.module.css", "utf8");

async function mountGlobe({ visible = true, reduced = false } = {}) {
  const dom = new JSDOM('<!doctype html><html lang="he" dir="rtl"><body><div id="root"></div></body></html>', { url: "https://vacay.example/destinations", pretendToBeVisual: true });
  dom.window.IntersectionObserver = class { constructor(callback) { this.callback = callback; } observe() { this.callback([{ isIntersecting: visible }]); } disconnect() {} };
  dom.window.matchMedia = () => ({ matches: reduced, addEventListener() {}, removeEventListener() {} });
  const keys = ["window", "document", "IS_REACT_ACT_ENVIRONMENT", "IntersectionObserver", "MutationObserver"];
  const saved = Object.fromEntries(keys.map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  Object.assign(globalThis, { window: dom.window, document: dom.window.document, IS_REACT_ACT_ENVIRONMENT: true,
    IntersectionObserver: dom.window.IntersectionObserver, MutationObserver: dom.window.MutationObserver });
  const { GlobeCard } = createLoader({})("src/components/sections/GlobeCard.tsx");
  const { createRoot } = await import("react-dom/client");
  const root = createRoot(dom.window.document.getElementById("root"));
  await act(async () => root.render(createElement(GlobeCard)));
  return {
    doc: dom.window.document,
    close: async () => {
      await act(async () => root.unmount()); dom.window.close();
      for (const [key, descriptor] of Object.entries(saved)) { if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key]; }
    },
  };
}

test("the globe is aria-hidden; the card has no link and no visible text, only a labelled pause button", async () => {
  const card = await mountGlobe();
  try {
    const root = card.doc.querySelector("[data-globe-card]");
    assert.equal(root.querySelector("[aria-hidden='true']").firstElementChild.getAttribute("data-playing"), "true");
    assert.equal(root.querySelectorAll("a").length, 0, "no link");
    assert.equal(root.textContent.trim(), "", "no visible text");
    const button = root.querySelector("button[type='button']");
    assert.equal(button.getAttribute("aria-label"), "עצירת סיבוב הגלובוס");
    await act(async () => button.click());
    assert.equal(button.getAttribute("aria-label"), "הפעלת סיבוב הגלובוס");
    assert.equal(root.querySelector("[data-playing]").getAttribute("data-playing"), "false", "paused");
  } finally { await card.close(); }
});

test("off screen the globe stops", async () => {
  const card = await mountGlobe({ visible: false });
  try { assert.equal(card.doc.querySelector("[data-playing]").getAttribute("data-playing"), "false"); } finally { await card.close(); }
});

test("reduced motion: no pause button (nothing moves)", async () => {
  const card = await mountGlobe({ reduced: true });
  try { assert.equal(card.doc.querySelectorAll("button").length, 0); } finally { await card.close(); }
});

test("CSS: the spin animates transform only, runs only without reduced motion, and stops under it", () => {
  const keyframes = css.match(/@keyframes spin \{([\s\S]*?)\n\}/)[1];
  const props = [...keyframes.matchAll(/([a-z-]+)\s*:/g)].map((m) => m[1]);
  assert.ok(props.length && props.every((p) => p === "transform"), `keyframes animate: ${props}`);
  assert.match(css, /@media \(prefers-reduced-motion: no-preference\) \{[^}]*animation: spin/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\s*\.strip \{ animation: none; \}/);
  assert.match(css, /html\[data-motion="reduce"\]\) \.strip \{ animation: none; \}/);
});

test("the globe map is a local webp", () => {
  assert.ok(existsSync("public/images/globe-earth.webp"));
});
