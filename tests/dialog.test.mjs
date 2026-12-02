// TripDialog + useDialogData (U5b): TC-E1-501 (structure), 505/506/510 (static parts), 515 (static part).
// showModal is stubbed in jsdom for open, Escape (close event), scroll lock and focus return (502/503/506 automated parts).
// The real focus trap, backdrop hit-testing and visuals stay MANUAL (TC-E1-502..508, 510, 515).
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { JSDOM } from "jsdom";
import createLoader from "./load-source.cjs";

const FILE = "src/components/ui/TripDialog.tsx";
const HOOK = "src/components/ui/useDialogData.tsx";
const CSS = "src/components/ui/trip-dialog.module.css";

test("TC-E1-501: the dialog files exist", () => {
  for (const file of [FILE, HOOK, CSS]) assert.ok(existsSync(file), file);
});

const load = () => createLoader();
const html = (open) => renderToStaticMarkup(createElement(load()(FILE).TripDialog, { open, onClose() {}, labelledBy: "dlg-title" },
  createElement("h3", { id: "dlg-title" }, "לגלות ערים")));

test("TC-E1-501: a native <dialog> labelled by an existing, non-empty h3; no fake buttons", () => {
  const doc = new JSDOM(html(true)).window.document;
  const dialog = doc.querySelector("dialog");
  assert.ok(dialog);
  const heading = doc.getElementById(dialog.getAttribute("aria-labelledby"));
  assert.equal(heading?.tagName, "H3");
  assert.ok(heading.textContent.trim());
  assert.equal(doc.querySelectorAll('[role="button"]').length, 0);
  const source = readFileSync(FILE, "utf8");
  assert.match(source, /showModal\(\)/);
  assert.doesNotMatch(source, /<div[^>]*onClick/);
});

test("TC-E1-505: the close button is a labelled <button> with a 44px floor", () => {
  const close = new JSDOM(html(true)).window.document.querySelector("button");
  assert.equal(close.getAttribute("type"), "button");
  assert.equal(close.getAttribute("aria-label"), "סגירת החלון");
  assert.match(readFileSync(CSS, "utf8"), /\.close\s*\{[^}]*min-inline-size:\s*44px;[^}]*min-block-size:\s*44px/);
});

test("TC-E1-509: the content is not rendered while closed", () => {
  assert.doesNotMatch(html(false), /לגלות ערים/);
});

test("TC-E1-504: only a click that starts and ends on the backdrop closes", () => {
  const { isBackdropClick } = load()(FILE);
  const dialog = {}, inner = {};
  assert.equal(isBackdropClick(dialog, dialog, dialog), true);
  assert.equal(isBackdropClick(inner, dialog, dialog), false, "a text selection dragged out");
  assert.equal(isBackdropClick(dialog, inner, dialog), false);
  assert.equal(isBackdropClick(null, null, null), false);
});

/** A jsdom window with React DOM; jsdom has no showModal, so it is stubbed (open attribute + native `close` event). */
async function mountDom() {
  const dom = new JSDOM('<!doctype html><html><body><button id="opener">open</button><div id="root"></div></body></html>', { pretendToBeVisual: true });
  const { window } = dom;
  const keys = ["window", "document", "HTMLElement", "Node", "navigator"];
  const saved = Object.fromEntries(keys.map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  for (const key of keys) Object.defineProperty(globalThis, key, { value: key === "window" ? window : window[key], configurable: true, writable: true });
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const calls = { showModal: 0, close: 0 };
  window.HTMLDialogElement.prototype.showModal = function () { calls.showModal += 1; this.setAttribute("open", ""); };
  window.HTMLDialogElement.prototype.close = function () {
    calls.close += 1;
    this.removeAttribute("open");
    this.dispatchEvent(new window.Event("close"));
  };
  const { act } = await import("react");
  const { createRoot } = await import("react-dom/client");
  const root = createRoot(window.document.getElementById("root"));
  const restore = () => {
    act(() => root.unmount());
    for (const key of keys) {
      if (saved[key]) Object.defineProperty(globalThis, key, saved[key]);
      else delete globalThis[key];
    }
  };
  return { window, root, act, calls, restore };
}

test("TC-E1-502 / 503 / 506 (jsdom): showModal on open, scroll lock, one onClose on Escape, focus returns, lock released", async () => {
  const { window, root, act, calls, restore } = await mountDom();
  try {
    const { TripDialog } = load()(FILE);
    let closes = 0;
    const view = (open) => createElement(TripDialog, { open, onClose: () => { closes += 1; act(() => root.render(view(false))); }, labelledBy: "h" },
      createElement("h3", { id: "h" }, "כותרת"));
    const html = window.document.documentElement;
    html.style.overflow = "auto";
    window.document.getElementById("opener").focus();
    act(() => root.render(view(true)));
    const dialog = window.document.querySelector("dialog");
    assert.equal(calls.showModal, 1);
    assert.ok(dialog.hasAttribute("open"));
    assert.equal(html.style.overflow, "hidden");
    // Escape: the native cancel -> close event.
    act(() => dialog.close());
    assert.equal(closes, 1, "onClose runs once, not again for the programmatic close");
    assert.equal(dialog.hasAttribute("open"), false);
    assert.equal(html.style.overflow, "auto", "the previous overflow is restored");
    assert.equal(window.document.activeElement.id, "opener", "focus returns to the opener");
  } finally {
    restore();
  }
});

test("TC-E1-501 (jsdom): a dialog tile opens a dialog named by an h3 while its data loads", async () => {
  const { window, root, act, restore } = await mountDom();
  try {
    const stubs = {
      "next/image": { __esModule: true, default: (props) => createElement("img", props) },
      "next/link": { __esModule: true, default: ({ href, ...props }) => createElement("a", { ...props, href: String(href) }) },
    };
    const { DialogTiles } = createLoader(stubs)("src/components/sections/DialogTiles.tsx");
    const { vacationTiles } = createLoader()("src/content/vacations.ts");
    act(() => root.render(createElement(DialogTiles, { tiles: vacationTiles.tiles })));
    const button = window.document.querySelector("article h3 > button");
    act(() => button.click());
    const dialog = window.document.querySelector("dialog");
    const heading = window.document.getElementById(dialog.getAttribute("aria-labelledby"));
    assert.equal(heading?.tagName, "H3");
    assert.equal(heading.textContent, vacationTiles.tiles[0].title);
    assert.ok(dialog.querySelector('[role="status"]'), "loading state");
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 50)); });
    const loaded = window.document.getElementById(dialog.getAttribute("aria-labelledby"));
    assert.equal(loaded.tagName, "H3");
    assert.notEqual(loaded.textContent, "", "the loaded title names the dialog");
    // updated 2026-12-01 (E5b): the cards are photo-card buttons in ul > li; the details open on click.
    assert.equal(dialog.querySelectorAll("ul > li > button[data-item]").length, 11); // updated 2026-12-02 (client update): the client's 11 cities
    // updated 2026-12-01 (E6 a11y, WCAG 2.5.3): a card's name is its visible title and text, in that order.
    const named = [...dialog.querySelectorAll("button[data-item]")].map((card) => {
      const parts = card.getAttribute("aria-labelledby").split(" ").map((id) => card.querySelector(`[id="${id}"]`));
      assert.ok(parts.every(Boolean), "every labelledby id is inside the card");
      // updated 2026-12-01: a space separates title and text in the DOM (axe label-content-name-mismatch), as in the name.
      assert.equal(parts.map((part) => part.textContent).join(" "), card.textContent.trim(), "the name is all the visible text");
      assert.equal(card.hasAttribute("aria-describedby"), false, "the text is not read twice");
      return parts.length;
    });
    assert.ok(named.includes(2), "a card with text is named by title and text");
    // updated 2026-12-01: owner removed the back button
    assert.ok(![...dialog.querySelectorAll("button")].some((b) => b.textContent.includes("חזרה לקטגוריות") || b.getAttribute("aria-label") === "חזרה לקטגוריות"), "no back button");
    // M7: the sticky bar carries the name and ✕ only; no cover photo before the title.
    const bar = dialog.querySelector("p").parentElement;
    assert.equal(bar.querySelector("p").textContent, vacationTiles.tiles[0].title);
    assert.deepEqual([...bar.querySelectorAll("button")].map((b) => b.textContent || b.getAttribute("aria-label")), ["סגירת החלון"]);
    // DF3c-L1: the bar copy is hidden from screen readers; the dialog keeps its name from the (visible) h3.
    assert.equal(bar.querySelector("p").getAttribute("aria-hidden"), "true");
    assert.equal(loaded.closest("[aria-hidden]"), null, "the naming h3 is exposed");
    const before = [...dialog.querySelectorAll("img, h3")];
    assert.equal(before[0].tagName, "H3", "no image before the dialog title");
    assert.match(loaded.className, /text-h2/);
    assert.equal(dialog.querySelectorAll("section").length, 0, "U6b-L1: no unnamed section (none in city; ski uses div)");
  } finally {
    restore();
  }
});

test("TC-E1-508: the content scrolls inside the dialog", () => {
  const css = readFileSync(CSS, "utf8");
  assert.match(css, /\.body\s*\{[^}]*overflow-y:\s*auto/);
  assert.match(css, /\.bar\s*\{\s*flex: none;/, "the bar sits outside the scroll region (ordering-menu Sheet)");
  assert.match(css, /\.body\s*\{[^}]*min-block-size: 0;/);
  // updated 2026-12-01 (E5 S1): the line under the bar is gold.
  assert.match(css, /\.bar\s*\{[^}]*border-block-end: 1px solid var\(--color-accent-gold\);[^}]*background: var\(--color-surface\);/, "M7 bar");
  assert.match(css, /\.name\s*\{[^}]*font-size: var\(--text-h4\)/, "M7 bar name");
  assert.match(readFileSync("src/components/sections/DialogTiles.tsx", "utf8"), /mx-auto block/, "M7: dialog media centred");
  assert.match(css, /var\(--dialog-inline\)/);
  // updated 2026-11-30: the owner's bottom sheet sits on the bottom edge, so it keeps one --space-m gap at the top only.
  assert.match(css, /max-block-size: calc\(100dvh - var\(--space-m\)\);/);
});

// updated 2026-12-01: owner removed the back button (desktop text + chevron and the mobile chevron-only variant).
test("Q1 (v2.5): the bar is a dialog-bar container grid of name and ✕; no back button; the name balances, never truncates", () => {
  const css = readFileSync(CSS, "utf8");
  assert.match(css, /\.bar\s*\{[^}]*container: dialog-bar \/ inline-size;[^}]*display: grid;\s*grid-template-columns: minmax\(0, 1fr\) auto;[^}]*gap: var\(--space-2xs\);/);
  const name = css.match(/\.name\s*\{([^}]*)\}/)[1];
  assert.match(name, /text-wrap: balance/);
  assert.doesNotMatch(name, /ellipsis|line-clamp|nowrap/, "never truncated");
  assert.doesNotMatch(css, /\.back(Icon|Label)?\b/, "no back button styles");
  assert.doesNotMatch(readFileSync(FILE, "utf8"), /dialogCopy\.back|back\?: boolean/, "no back prop");
  assert.doesNotMatch(readFileSync("src/content/shared.ts", "utf8"), /חזרה לקטגוריות/, "no back copy");
});

test("E5: gold accent lines under the bar and under the dialog title, from one token, never text", () => {
  const globals = readFileSync("src/app/globals.css", "utf8");
  assert.match(globals.match(/@theme\s*\{([^}]+)\}/)[1], /--color-accent-gold: #a8822e;/i, "one token in the theme");
  assert.match(globals.match(/html\[data-contrast="high"\]\s*\{([^}]+)\}/)[1], /--color-accent-gold: var\(--color-mist\);/, "high contrast: no gold");
  assert.match(globals, /@media \(forced-colors: active\) \{\s*:root \{ --color-accent-gold: CanvasText; \}/, "forced colours: CanvasText");
  assert.match(readFileSync(CSS, "utf8"), /\.bar\s*\{[^}]*border-block-end: 1px solid var\(--color-accent-gold\);/, "S1: under the bar");
  const tiles = readFileSync("src/components/sections/DialogTiles.tsx", "utf8");
  const title = tiles.match(/const titleClass = "([^"]+)"/)[1].split(" ");
  for (const cls of ["after:block", "after:w-(--space-xl)", "after:mt-(--space-2xs)", "after:border-b-2", "after:border-accent-gold"]) assert.ok(title.includes(cls), `S2: ${cls}`);
  for (const file of ["src/components/sections/DialogTiles.tsx", CSS, FILE]) {
    assert.doesNotMatch(readFileSync(file, "utf8"), /(?<!border-)text-accent-gold|color: var\(--color-accent-gold\)/, `${file}: gold is never text`);
  }
});

test("TC-E1-515: no dialog transition under reduced motion", () => {
  const css = readFileSync(CSS, "utf8");
  assert.match(css, /html\[data-motion="reduce"\]\)\s*\.dialog\s*\{\s*transition:\s*none/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)\s*\{\s*\.dialog\s*\{\s*transition:\s*none/);
});

// updated 2026-11-30: the owner replaced the centred modal with the ordering-menu bottom sheet at every width; the
// checks on surface, motion properties, easing, reduced motion and the 44×44 close stay.
test("sheet: a white borderless bottom sheet at every width; slides up, ease-out in, ease-in out, no motion when reduced", () => {
  const css = readFileSync(CSS, "utf8");
  const dialog = css.match(/\n  \.dialog \{([^}]*)\}/)[1];
  assert.match(dialog, /border: 0;/);
  assert.match(dialog, /margin: auto auto 0;/, "anchored to the bottom edge, centred");
  assert.match(dialog, /border-radius: var\(--radius-card\) var\(--radius-card\) 0 0;/, "top corners only");
  assert.match(dialog, /background: var\(--color-surface\);/);
  assert.match(dialog, /box-shadow: var\(--shadow-panel\);/);
  assert.doesNotMatch(css, /@media \(width < 48rem\)/, "the same sheet at every width");
  assert.match(dialog, /transform: translateY\(100%\);/, "vertical slide: no RTL mirror needed");
  assert.match(dialog, /transform var\(--duration-state\) var\(--ease-in\)/, "exit ease-in");
  assert.match(dialog, /display var\(--duration-state\) var\(--ease-in\) allow-discrete/, "the exit is seen");
  assert.match(css, /\.dialog\[open\] \{[^}]*display: flex;[^}]*transition-timing-function: var\(--ease-out\);/, "enter ease-out");
  assert.match(css, /@starting-style \{\s*\.dialog\[open\] \{ transform: translateY\(100%\); \}/);
  assert.doesNotMatch(css, /transition:[^;]*\b(width|height|inset|top|left|margin)\b/, "only opacity and transform move");
  // Reduced motion beats the open state's transition (.dialog[open] is more specific than .dialog).
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{[^@]*\.dialog\[open\] \{ transition: none; transform: none; \}/);
  assert.match(css, /html\[data-motion="reduce"\]\) \.dialog\[open\] \{ transition: none; transform: none; \}/);
  assert.match(css, /\.close\s*\{[^}]*min-inline-size:\s*44px;[^}]*min-block-size:\s*44px/, "the 44×44 close stays");
});

test("cubes: every named dialog ends with a centred, sticky WhatsApp link about its name", () => {
  const doc = new JSDOM(renderToStaticMarkup(createElement(load()(FILE).TripDialog, { open: true, onClose() {}, labelledBy: "dlg-title", name: "חופשת סקי" },
    createElement("h3", { id: "dlg-title" }, "חופשת סקי")))).window.document;
  const links = doc.querySelectorAll("dialog a");
  assert.equal(links.length, 1);
  const [cta] = links;
  assert.match(cta.getAttribute("href"), /^https:\/\/wa\.me\//);
  assert.match(decodeURIComponent(cta.getAttribute("href")), /נושא: חופשת סקי/);
  assert.equal(cta.getAttribute("target"), "_blank");
  assert.equal(cta.getAttribute("rel"), "noopener noreferrer");
  assert.match(cta.textContent, /^דברו איתנו על חופשת סקי \(נפתח בלשונית חדשה\)$/);
  assert.equal(cta.parentElement.parentElement.tagName, "DIALOG", "a fixed action bar outside the scroll region");
  assert.equal(cta.parentElement.previousElementSibling.querySelector("h3")?.textContent, "חופשת סקי", "after the scrolling content");
  const css = readFileSync(CSS, "utf8");
  assert.match(css, /\.cta \{\s*flex: none;[^}]*border-block-start: 1px solid var\(--color-edge\);[^}]*background: var\(--color-surface\);/);
  assert.match(css, /\.cta \{[^}]*display: flex;\s*justify-content: center;/, "a regular-size button, centred");
  assert.match(css, /\.ctaLink \{ min-block-size: 44px;/);
  assert.match(readFileSync("src/components/sections/dialog-cards.module.css", "utf8"), /\.frame > a:last-child \{ display: none; \}/, "no second WhatsApp link in a place dialog");
  const closed = renderToStaticMarkup(createElement(load()(FILE).TripDialog, { open: false, onClose() {}, labelledBy: "x", name: "x" }));
  assert.doesNotMatch(closed, /wa\.me/);
});

test("TC-E1-510: dialog data state: idle, loading per key and attempt, ready, error", () => {
  const { dialogDataState } = load()(HOOK);
  assert.deepEqual(dialogDataState(null, 0, null), { status: "idle" });
  assert.deepEqual(dialogDataState("vacation-city", 0, null), { status: "loading" });
  assert.deepEqual(dialogDataState("vacation-city", 0, { key: "vacation-ski", attempt: 0, data: 1 }), { status: "loading" }, "stale key");
  assert.deepEqual(dialogDataState("vacation-city", 0, { key: "vacation-city", attempt: 0, data: 1 }), { status: "ready", data: 1 });
  assert.deepEqual(dialogDataState("vacation-city", 0, { key: "vacation-city", attempt: 0, failed: true }), { status: "error" });
  assert.deepEqual(dialogDataState("vacation-city", 1, { key: "vacation-city", attempt: 0, failed: true }), { status: "loading" }, "retry");
});

test("TC-E1-510: the loading and failure views (status text; message + retry button)", () => {
  const { DialogDataView } = load()(HOOK);
  const view = (status) => new JSDOM(renderToStaticMarkup(createElement(DialogDataView, { state: { status, retry() {} } }, () => "x"))).window.document;
  const loading = view("loading").querySelector('[role="status"]');
  assert.equal(loading.getAttribute("aria-busy"), "true");
  assert.ok(loading.textContent.trim());
  const error = view("error");
  assert.ok(error.querySelector('[role="alert"] p').textContent.trim());
  const retry = error.querySelector("button");
  assert.equal(retry.textContent, "נסו שוב");
  assert.equal(retry.getAttribute("type"), "button");
  assert.match(retry.className, /\bbutton\b.*\boutline\b.*\bcompact\b/, "the shared Button (44px floor)");
});

// A11Y-7 F8 + F9: focus returns to the clicked opener even when the click left focus on <body> (Safari), and the
// dialog's heading (tabindex -1) takes the initial focus, also after the loading title is replaced by the loaded one.
test("A11Y-7 F8/F9 (jsdom): focus on the heading at open and after load; back to the clicked tile with focus on body", async () => {
  const { window, root, act, restore } = await mountDom();
  try {
    const stubs = {
      "next/image": { __esModule: true, default: (props) => createElement("img", props) },
      "next/link": { __esModule: true, default: ({ href, ...props }) => createElement("a", { ...props, href: String(href) }) },
    };
    const { DialogTiles } = createLoader(stubs)("src/components/sections/DialogTiles.tsx");
    const { vacationTiles } = createLoader()("src/content/vacations.ts");
    act(() => root.render(createElement(DialogTiles, { tiles: vacationTiles.tiles, variant: "photo" })));
    const doc = window.document;
    const tile = doc.querySelector("article h3 > button");
    doc.activeElement?.blur?.();
    assert.equal(doc.activeElement, doc.body, "a mouse click in Safari leaves focus on body");
    act(() => tile.click());
    const dialog = doc.querySelector("dialog");
    const heading = () => doc.getElementById(dialog.getAttribute("aria-labelledby"));
    assert.equal(doc.activeElement, heading(), "F9: the loading title has the focus");
    assert.equal(heading().getAttribute("tabindex"), "-1");
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 50)); });
    assert.ok(dialog.querySelector("button[data-item]"), "loaded"); // updated 2026-12-01 (E5b): photo-card buttons
    assert.equal(doc.activeElement, heading(), "F9: the loaded title has the focus");
    assert.equal(heading().getAttribute("tabindex"), "-1");
    act(() => dialog.querySelector('button[aria-label="סגירת החלון"]').click());
    assert.equal(doc.activeElement, tile, "F8: focus returns to the tile that was clicked");
  } finally {
    restore();
  }
});

// BUG-D1 (QA final run): reopening the SAME tile after Escape or ✕. Escape is modelled as the native
// sequence: `cancel`, the dialog loses `open`, then `close` in a later task (before React re-renders).
// updated 2026-12-01: owner removed the back button, so it is no longer a closer here.
test("BUG-D1 (jsdom): the same tile reopens with its content after Escape and ✕ (ski + city)", async () => {
  const { window, root, act, restore } = await mountDom();
  const wait = (ms = 50) => act(async () => { await new Promise((resolve) => setTimeout(resolve, ms)); });
  try {
    const stubs = {
      "next/image": { __esModule: true, default: (props) => createElement("img", props) },
      "next/link": { __esModule: true, default: ({ href, ...props }) => createElement("a", { ...props, href: String(href) }) },
    };
    const { DialogTiles } = createLoader(stubs)("src/components/sections/DialogTiles.tsx");
    const { vacationTiles } = createLoader()("src/content/vacations.ts");
    act(() => root.render(createElement(DialogTiles, { tiles: vacationTiles.tiles, variant: "photo" })));
    const doc = window.document;
    const dialog = () => doc.querySelector("dialog");
    const escape = async () => {
      const d = dialog();
      d.dispatchEvent(new window.Event("cancel", { cancelable: true }));
      d.removeAttribute("open");
      await act(async () => { await new Promise((resolve) => setTimeout(() => { d.dispatchEvent(new window.Event("close")); resolve(); }, 0)); });
    };
    const bar = () => dialog().querySelector("p").parentElement;
    const closers = {
      escape,
      "✕": async () => act(() => bar().querySelector('button[aria-label="סגירת החלון"]').click()),
    };
    assert.equal(doc.querySelector('button[aria-label="חזרה לקטגוריות"]'), null, "no back button");
    for (const id of ["ski", "city"]) {
      const tile = vacationTiles.tiles.find((t) => t.id === id);
      const button = () => [...doc.querySelectorAll("article h3 > button")].find((b) => b.textContent === tile.title);
      const assertOpen = async (round) => {
        await wait();
        assert.ok(dialog().hasAttribute("open"), `${id} ${round}: open`);
        const heading = doc.getElementById(dialog().getAttribute("aria-labelledby"));
        assert.equal(heading?.tagName, "H3", `${id} ${round}: named by an h3`);
        // updated 2026-12-01 (E5b): the cards are photo-card buttons.
        assert.ok(dialog().querySelectorAll("li > button[data-item]").length > 0, `${id} ${round}: the cards are there`);
      };
      act(() => button().click());
      await assertOpen("first open");
      for (const [how, close] of Object.entries(closers)) {
        await close();
        await wait(0);
        assert.equal(dialog().hasAttribute("open"), false, `${id}: closed by ${how}`);
        assert.equal(dialog().querySelector("ul"), null, `${id}: content unmounted after ${how}`); // updated 2026-12-01 (E5b)
        act(() => button().click());
        await assertOpen(`reopen after ${how}`);
      }
      await closers["✕"]();
    }
  } finally {
    restore();
  }
});

// Owner 2026-11-30 (ordering-menu modal): the content stays during the exit transition, then unmounts.
test("modal (jsdom): the content stays mounted until the exit transition finishes", async () => {
  const { window, root, act, restore } = await mountDom();
  try {
    const { TripDialog } = load()(FILE);
    let finish;
    window.HTMLDialogElement.prototype.getAnimations = function () {
      return this.hasAttribute("open") ? [] : [{ finished: new Promise((resolve) => { finish = resolve; }) }];
    };
    const view = (open) => createElement(TripDialog, { open, onClose() {}, labelledBy: "h" }, createElement("h3", { id: "h" }, "כותרת"));
    act(() => root.render(view(true)));
    act(() => root.render(view(false)));
    const dialog = window.document.querySelector("dialog");
    assert.equal(dialog.hasAttribute("open"), false);
    assert.ok(dialog.querySelector("h3"), "still shown while fading out");
    await act(async () => { finish(); await new Promise((resolve) => setTimeout(resolve, 0)); });
    assert.equal(dialog.querySelector("h3"), null, "unmounted after the exit");
  } finally {
    restore();
  }
});

test("sheet design: quiet bar, section-size dark heading, photo destination tiles", () => {
  const css = readFileSync(CSS, "utf8");
  assert.match(css, /\.name\s*\{[^}]*color: var\(--color-mist\);/, "bar name in the dark text colour");
  assert.match(css, /\.close\s*\{[^}]*border: 0;/, "close: an icon, no ring");
  assert.doesNotMatch(readFileSync(FILE, "utf8"), /buttonClass\("outline"/, "close is not an outline pill");
  const tiles = readFileSync("src/components/sections/DialogTiles.tsx", "utf8");
  assert.match(tiles, /const titleClass = "text-h2 [^"]*text-mist/, "h3 at the section-heading size, dark");
  assert.match(tiles, /const introClass = `\$\{lead\} max-w-\[65ch\]`/, "secondary text, limited line length");
  const cards = readFileSync("src/components/sections/dialog-cards.module.css", "utf8");
  assert.match(cards, /\.media \{[^}]*border: 1px solid var\(--color-edge\);[^}]*border-radius: var\(--radius-card\);/, "tile edge and corners");
  // updated 2026-12-01 (E5b): the white name and text sit on the fade of the grid's photo card (.tileBody).
  // updated 2026-12-02 (client update): the soft --tile-scrim instead of the deep-blue fade, and the text's own shadow.
  assert.match(cards, /\.tileBody \{[^}]*position: absolute;[^}]*background: var\(--tile-scrim\);[^}]*color: var\(--color-white\);[^}]*text-shadow: var\(--tile-text-shadow\);/, "white name with its own shadow on the soft scrim");
});

/** E5b: render /vacations tiles, open one dialog and wait for its data. */
async function openTile(env, id) {
  const stubs = {
    "next/image": { __esModule: true, default: (props) => createElement("img", props) },
    "next/link": { __esModule: true, default: ({ href, ...props }) => createElement("a", { ...props, href: String(href) }) },
  };
  const { DialogTiles } = createLoader(stubs)("src/components/sections/DialogTiles.tsx");
  const { vacationTiles } = createLoader()("src/content/vacations.ts");
  const tile = vacationTiles.tiles.find((t) => t.id === id);
  env.act(() => env.root.render(createElement(DialogTiles, { tiles: vacationTiles.tiles, variant: "photo" })));
  env.act(() => [...env.window.document.querySelectorAll("article h3 > button")].find((b) => b.textContent === tile.title).click());
  await env.act(async () => { await new Promise((resolve) => setTimeout(resolve, 50)); });
  return env.window.document.querySelector("dialog");
}

// E5b (owner 2026-12-01): portrait photo cards per group; a card opens its details inside the same dialog.
test("E5b (jsdom): ski groups are h4 + ul/li of named <button> photo cards in a 3:4 cover frame", async () => {
  const env = await mountDom();
  try {
    const dialog = await openTile(env, "ski");
    const lists = [...dialog.querySelectorAll("ul")].filter((ul) => ul.querySelector("button[data-item]"));
    assert.equal(lists.length, 9, "one list per ski country");
    for (const ul of lists) assert.equal(ul.previousElementSibling?.tagName, "H4", "the group heading before its cards");
    for (const button of dialog.querySelectorAll("button[data-item]")) {
      assert.equal(button.getAttribute("type"), "button");
      assert.equal(button.parentElement.tagName, "LI");
      // updated 2026-12-01 (E6 a11y, WCAG 2.5.3): the first labelledby id is the title; a card with text adds the text id.
      const name = env.window.document.getElementById(button.getAttribute("aria-labelledby").split(" ")[0])?.textContent;
      assert.ok(name?.trim(), "named by its title");
      assert.equal(button.querySelector("img").getAttribute("alt"), "", "the title names the card; the photo is decorative");
      assert.match(button.querySelector("img").getAttribute("sizes"), /15rem/, "sizes is the card width, not the source width");
      assert.doesNotMatch(button.querySelector("img").getAttribute("style") ?? "", /max-inline-size/, "never capped to its natural width");
    }
    assert.equal(dialog.querySelectorAll("h5").length, 0, "card titles are not headings");
    const css = readFileSync("src/components/sections/dialog-cards.module.css", "utf8");
    assert.match(css, /\.tile \{[^}]*aspect-ratio: 3 \/ 4;/, "a fixed 3:4 frame");
    assert.match(css, /\.tilePhoto \{[^}]*block-size: 100%;[^}]*object-fit: cover;/, "the photo covers the frame");
    assert.match(css, /@container dialog-cards \(min-width: 56rem\) \{ \.list \{ grid-template-columns: repeat\(4, minmax\(0, 1fr\)\); \} \}/);
  } finally {
    env.restore();
  }
});

test("E5b (jsdom): a card opens its details in the dialog; the back button returns with focus on the card; Escape closes", async () => {
  const env = await mountDom();
  const doc = env.window.document;
  try {
    const dialog = await openTile(env, "ski");
    const { dialog: ski } = createLoader()("src/content/dialogs/vacation-ski.ts");
    const card = ski.cards[0];
    const button = dialog.querySelector(`button[data-item="${card.id}"]`);
    const scroller = dialog.querySelector("[data-dialog-scroll]");
    scroller.scrollTop = 200;
    env.act(() => button.click());
    assert.equal(dialog.querySelector("button[data-item]"), null, "the grid view is replaced");
    const heading = dialog.querySelector("article h4");
    assert.equal(heading.textContent.replace(/\s/g, " "), card.titleHe.replace(/\s/g, " "));
    assert.equal(doc.activeElement, heading, "focus on the details heading");
    assert.equal(scroller.scrollTop, 0, "the scroll resets to the top");
    assert.ok(dialog.querySelector("article img"), "the larger photo");
    const cta = [...dialog.querySelectorAll("article a")].find((a) => a.textContent.startsWith("להצעה בוואטסאפ"));
    assert.ok(decodeURIComponent(cta.getAttribute("href")).includes(`יעד: ${card.titleHe}`), "the CTA carries the topic");
    const labelled = doc.getElementById(dialog.getAttribute("aria-labelledby"));
    assert.equal(labelled?.tagName, "H3", "the dialog keeps its name");
    const back = [...dialog.querySelectorAll("button")].find((b) => b.textContent === "כל האפשרויות");
    assert.equal(back.getAttribute("type"), "button");
    env.act(() => back.click());
    const again = dialog.querySelector(`button[data-item="${card.id}"]`);
    assert.ok(again, "the grid is back");
    assert.equal(doc.activeElement, again, "focus returns to the clicked card");
    env.act(() => again.click());
    env.act(() => dialog.close()); // Escape: the native cancel -> close
    assert.equal(dialog.hasAttribute("open"), false, "Escape closes the whole dialog from the details view");
  } finally {
    env.restore();
  }
});

test("E5b: view change motion is transform/opacity only, 150-250ms, none when reduced; the details title has the gold line", () => {
  const css = readFileSync("src/components/sections/dialog-cards.module.css", "utf8");
  assert.match(css, /\.view \{[^}]*animation: view-in var\(--duration-micro\) var\(--ease-out\);/);
  assert.match(css, /@keyframes view-in \{\s*from \{ opacity: 0; transform: translateX\(var\(--view-shift\)\); \}/);
  assert.match(css, /\.view:dir\(rtl\) \{ --view-shift: var\(--space-s\); \}/, "RTL mirrored");
  assert.match(css, /html\[data-motion="reduce"\]\) \.view \{ animation: none; \}/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{[^@]*\.view \{ animation: none; \}/);
  assert.match(css, /\.detailsTitle::after \{[^}]*border-block-end: 2px solid var\(--color-accent-gold\);/, "E5 gold line");
  assert.match(css, /\.back \{[^}]*min-block-size: 44px;/);
});

// E6 U-C: the dialogs read one group -> items view of the static files (`cards`) and of managed content (`groups`).
const view = (groups) => groups.map((group) => [group.title, group.entries.map((entry) => entry.titleHe)]);
const managedSki = () => {
  const { defaults } = createLoader()("src/lib/content/defaults.ts");
  return structuredClone(defaults.vacationCategories.find((item) => item.id === "ski"));
};

test("E6 U-C: groupsOf gives the static ski file and its managed default the same groups, titles and order", () => {
  const { groupsOf, groupCards } = createLoader()("src/components/sections/DialogTiles.tsx");
  const { dialog: ski } = createLoader()("src/content/dialogs/vacation-ski.ts");
  const fromStatic = view(groupsOf(ski));
  assert.deepEqual(fromStatic, groupCards(ski.cards).map(([title, cards]) => [title, cards.map((card) => card.titleHe)]));
  assert.deepEqual(view(groupsOf(managedSki().dialog)), fromStatic);
  const { dialog: city } = createLoader()("src/content/dialogs/vacation-city.ts");
  assert.deepEqual(view(groupsOf(city)), [["", city.cards.map((card) => card.titleHe)]], "no group label: one unnamed group");
});

test("E6 U-C (data layer): a managed dialog drops hidden items, hidden groups and groups left empty; order wins", () => {
  const media = createLoader()("src/lib/hires-media.ts");
  const { defaults } = createLoader()("src/lib/content/defaults.ts");
  const { DialogBody } = createLoader()("src/components/sections/DialogTiles.tsx");
  const item = managedSki();
  const groups = item.dialog.groups;
  const [first, second, third, fourth] = groups;
  first.entries[0].visible = false; // a hidden item
  for (const entry of second.entries) entry.visible = false; // every item hidden: the group is not shown
  third.visible = false; // a hidden group
  groups.push({ id: "empty", title: "קבוצה ריקה", entries: [], order: 99, visible: true });
  fourth.order = -1; // order wins over array order
  const { contents } = media.changedDialogs("vacation", [item], defaults.vacationCategories);
  const doc = new JSDOM(renderToStaticMarkup(createElement(DialogBody, { content: contents["vacation-ski"], label: "סקי", titleId: "t" }))).window.document;
  const expected = [fourth, first, ...groups.slice(4, -1)].map((group) => group.title);
  assert.deepEqual([...doc.querySelectorAll("ul")].map((ul) => ul.previousElementSibling?.textContent), expected);
  const ids = [...doc.querySelectorAll("button[data-item]")].map((button) => button.dataset.item);
  assert.ok(!ids.includes(first.entries[0].id), "the hidden item is not shown");
  assert.ok(ids.includes(first.entries[1].id));
  for (const entry of second.entries) assert.ok(!ids.includes(entry.id));
});

test("E6 U-C: changedDialogs works on groups; a managed Israel entry with no photo gets the placeholder", () => {
  const media = createLoader()("src/lib/hires-media.ts");
  const { defaults } = createLoader()("src/lib/content/defaults.ts");
  const item = structuredClone(defaults.israelVacations[0]);
  item.dialog.intro = "פתיח חדש";
  delete item.dialog.groups[0].entries[0].image;
  const { contents } = media.changedDialogs("vacation", [item], defaults.israelVacations);
  assert.equal(contents[item.dialog.id].data.groups[0].entries[0].image, media.placeholderPhoto);
  assert.deepEqual(media.changedDialogs("vacation", defaults.israelVacations, defaults.israelVacations), {});
});

test("E6 U-C: the details CTA carries ctaTopic, and the title when ctaTopic is empty", () => {
  const { TripCard } = createLoader()("src/components/sections/TripCard.tsx");
  const { dialog: ski } = createLoader()("src/content/dialogs/vacation-ski.ts");
  const href = (card) => decodeURIComponent([...new JSDOM(renderToStaticMarkup(createElement(TripCard, { card }))).window.document.querySelectorAll("article a")].find((a) => a.textContent.startsWith("להצעה בוואטסאפ")).getAttribute("href"));
  const card = ski.cards[0];
  assert.ok(href({ ...card, ctaTopic: "סקי בצרפת" }).includes("יעד: סקי בצרפת"));
  for (const ctaTopic of [undefined, "", "  "]) assert.ok(href({ ...card, ctaTopic }).includes(`יעד: ${card.titleHe}`));
});
