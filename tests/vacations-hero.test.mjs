// Owner 2026-11-30: /vacations is the home hero's framed composition (cube, rounded photo stage, the header's logo tab
// cut out of it): one fixed photo with the heading, and in the bottom cut one home world card whose destination photos
// cross-fade, with a pause button (WCAG 2.2.2).
import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { existsSync, readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import { act, createElement } from "react";
import createLoader from "./load-source.cjs";

const HTML = ".next/server/app/vacations.html";
const built = existsSync(HTML);
const page = () => new JSDOM(readFileSync(HTML, "utf8")).window.document;
const rotator = readFileSync("src/components/sections/DestinationRotator.tsx", "utf8");

test("built /vacations: the framed hero, the logo tab cut out, one h1 on the fixed photo", { skip: !built && "run npm run build first" }, () => {
  const doc = page();
  const hero = doc.querySelector("section[data-framed-hero]");
  assert.ok(hero, "the framed hero section");
  assert.match(hero.firstElementChild.className, /_cube\b/, "the home cube");
  assert.ok(doc.querySelector("header [data-home]"), "the header tab is cut out of the frame (data-home)");
  assert.equal(doc.querySelectorAll("h1").length, 1);
  const h1 = hero.querySelector("h1");
  assert.equal(h1.textContent.trim(), "חופשות בארץ ובעולם");
  assert.equal(hero.getAttribute("aria-labelledby"), h1.id);
  assert.ok(hero.querySelector("img[fetchpriority='high']"), "the fixed photo");
});

test("built /vacations: the cut holds one world card with 4+ destination photos, a link and a pause button", { skip: !built && "run npm run build first" }, () => {
  const hero = page().querySelector("section[data-framed-hero]");
  const cut = [...hero.querySelectorAll("div")].find((el) => /_cut\b/.test(el.className));
  assert.ok(cut, "the home cut");
  const card = cut.firstElementChild;
  assert.match(card.className, /_world\b/, "the home world-card look");
  const photos = [...card.querySelectorAll("img")];
  // updated 2026-12-02 (owner): four cards, after Bali and Japan left the opening rotation.
  assert.ok(photos.length >= 4, `${photos.length} destination photos`);
  for (const img of photos) assert.ok(img.getAttribute("alt")?.trim(), `${img.getAttribute("src")}: a meaningful alt`);
  assert.equal(photos.filter((img) => img.getAttribute("aria-hidden") !== "true").length, 1, "one photo shown");
  // updated 2026-11-30: /destinations is a redirect now; the card leads to the trip form, as the /cruises card does.
  assert.equal(decodeURIComponent(card.querySelector("a").getAttribute("href")), "/contact?type=חופשה בחו״ל");
  for (const img of hero.querySelectorAll("img")) assert.ok(img.hasAttribute("alt"), "alt on every image");
});

test("the pause button (WCAG 2.2.2) is in the card; the server assumes reduced motion, so it is rendered on the client", () => {
  assert.match(rotator, /<button\s+type="button"[^>]*aria-label=\{isPaused \? "הפעלת החלפת היעדים" : "עצירת החלפת היעדים"\}/);
  assert.match(rotator, /useSyncExternalStore\(subscribeMotion, motionReduced, \(\) => true\)/);
  assert.match(rotator, /\{count > 1 && !isReduced \? \(\s*<button/);
});

test("rotation: 3s, paused on hover, focus, off screen, hidden tab, the button and reduced motion", () => {
  assert.match(rotator, /ROTATE_INTERVAL_MS = 3000;/);
  for (const hook of ["\"mouseenter\"", "\"mouseleave\"", "\"focusin\"", "\"focusout\"", "IntersectionObserver", "document.hidden", "prefers-reduced-motion: reduce"]) {
    assert.ok(rotator.includes(hook), hook);
  }
  assert.match(rotator, /const shown = isReduced \? 0 : index;/, "reduced motion: the first photo");
  const css = readFileSync("src/components/sections/vacations-hero.module.css", "utf8");
  assert.match(css, /\.fade \{ transition-duration: var\(--duration-max\); transition-timing-function: var\(--ease-out\); \}/, "a 400ms ease-out cross-fade");
  assert.match(css, /\.name \{ transition: opacity var\(--duration-max\) var\(--ease-out\); \}/, "the name fades with its photo");
  assert.match(css, /prefers-reduced-motion: no-preference/);
});

/** Mounts DestinationRotator in jsdom (no reduced motion, card on screen); the caller enables mock timers first. */
async function mountRotator() {
  const dom = new JSDOM('<!doctype html><html lang="he" dir="rtl"><body><div id="root"></div></body></html>', { url: "https://vacay.example/vacations", pretendToBeVisual: true }); // visual: document.hidden is false
  Object.assign(dom.window, {
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    IntersectionObserver: class { constructor(callback) { this.callback = callback; } observe() { this.callback([{ isIntersecting: true }]); } disconnect() {} },
  });
  // updated 2026-12 (first-visit performance): the card steps only to a photo that has loaded; jsdom loads none, so the
  // photos report themselves loaded here (the waiting itself is covered below and in tests/e2e).
  Object.defineProperty(dom.window.HTMLImageElement.prototype, "complete", { configurable: true, get() { return this.dataset.pending === undefined; } });
  Object.defineProperty(dom.window.HTMLImageElement.prototype, "naturalWidth", { configurable: true, get() { return 800; } });
  const keys = ["window", "document", "IS_REACT_ACT_ENVIRONMENT", "MutationObserver", "IntersectionObserver"];
  const saved = Object.fromEntries(keys.map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  Object.assign(globalThis, { window: dom.window, document: dom.window.document, IS_REACT_ACT_ENVIRONMENT: true,
    MutationObserver: dom.window.MutationObserver, IntersectionObserver: dom.window.IntersectionObserver });
  const load = createLoader({
    "next/image": { __esModule: true, default: ({ src, alt, width, height, ...props }) => createElement("img", { src, alt, width, height, "aria-hidden": props["aria-hidden"], "data-active": props["data-active"] }) },
    "next/link": { __esModule: true, default: ({ href, children, ...props }) => createElement("a", { href, ...props }, children) },
  });
  const { DestinationRotator, ROTATE_INTERVAL_MS } = load("src/components/sections/DestinationRotator.tsx");
  const destinations = ["יפן", "מקסיקו", "אוסטריה"].map((name, i) => ({ name, image: { src: `/${i}.jpg`, alt: name, width: 800, height: 600 } }));
  const { createRoot } = await import("react-dom/client");
  const root = createRoot(dom.window.document.getElementById("root"));
  // updated 2026-11-30: a live target; /destinations is a redirect now.
  await act(async () => root.render(createElement(DestinationRotator, { destinations, href: "/contact", actionLabel: "יעדים" })));
  const doc = dom.window.document;
  return {
    doc,
    // The shown name, checked against the active photo on every read: one index for both, one name exposed.
    title: () => {
      const names = [...doc.querySelectorAll("span[data-active]")];
      const name = names.findIndex((el) => el.getAttribute("data-active") === "true");
      const photo = [...doc.querySelectorAll("img")].findIndex((img) => img.getAttribute("data-active") === "true");
      assert.equal(name, photo, "name and photo: one index");
      assert.equal(names.filter((el) => el.getAttribute("aria-hidden") !== "true").length, 1, "one name exposed");
      return names[name].textContent;
    },
    tick: (ms = ROTATE_INTERVAL_MS) => act(async () => mock.timers.tick(ms)),
    close: async () => {
      await act(async () => root.unmount()); dom.window.close();
      for (const [key, descriptor] of Object.entries(saved)) { if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key]; }
    },
  };
}

test("rotation (fake timers): the index steps every 3s (name and photo together); the pause button stops it; play resumes it although the button keeps focus", async () => {
  mock.timers.enable({ apis: ["setInterval"] });
  const card = await mountRotator();
  try {
    assert.equal(card.title(), "יפן");
    await card.tick(2999);
    assert.equal(card.title(), "יפן", "not before 3s");
    await card.tick(1);
    assert.equal(card.title(), "מקסיקו");
    const button = card.doc.querySelector("button");
    assert.equal(button.getAttribute("aria-label"), "עצירת החלפת היעדים");
    await act(async () => { button.focus(); button.click(); });
    assert.equal(button.getAttribute("aria-label"), "הפעלת החלפת היעדים");
    await card.tick(15000);
    assert.equal(card.title(), "מקסיקו", "paused");
    await act(async () => button.click());
    assert.equal(card.doc.activeElement, button, "the button keeps focus after a click");
    await card.tick();
    assert.equal(card.title(), "אוסטריה", "the focused pause button does not hold the rotation");
    await card.tick();
    assert.equal(card.title(), "יפן", "wraps to the first destination");
    await act(async () => card.doc.querySelector(".world").dispatchEvent(new card.doc.defaultView.MouseEvent("mouseenter")));
    await card.tick(15000);
    assert.equal(card.title(), "יפן", "held on hover");
  } finally { await card.close(); mock.timers.reset(); }
});

// 2026-12 (first-visit performance): the next photo has not arrived yet -> the card waits a turn, then steps.
test("rotation waits for the next photo: no step to a photo that has not loaded", async () => {
  mock.timers.enable({ apis: ["setInterval"] });
  const card = await mountRotator();
  try {
    const next = card.doc.querySelectorAll("img")[1];
    next.dataset.pending = "";
    await card.tick();
    assert.equal(card.title(), "יפן", "still the first photo");
    delete next.dataset.pending;
    await card.tick();
    assert.equal(card.title(), "מקסיקו");
  } finally {
    await card.close();
    mock.timers.reset();
  }
});
