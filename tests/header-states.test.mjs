// Header (exact-match-delta §1, owner 2026-11-30 "רק ה-3 פסים"): the logo tab and one icon-only menu button at every
// width; the closed header shows no navigation link and no WhatsApp link; the sheet opens and closes by keyboard.
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { JSDOM } from "jsdom";
import createLoader from "./load-source.cjs";

const css = readFileSync("src/components/layout/site-header.module.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const rule = (selector) => css.match(new RegExp(`(?:^|[}\\s,])\\${selector}\\s*\\{([^}]*)\\}`))?.[1] ?? "";
const decl = (body, prop) => body.match(new RegExp(`(?:^|[;\\s])${prop}:\\s*([^;]+)`))?.[1]?.trim();

const passProps = (tag) => ({ __esModule: true, default: (props) => createElement(tag, Object.fromEntries(Object.entries(props).filter(([key]) => !["children", "prefetch", "priority"].includes(key))), props.children) });
const loadHeader = () => createLoader({ "next/navigation": { usePathname: () => "/" }, "next/link": passProps("a"), "next/image": passProps("img") })("src/components/layout/SiteHeader.tsx").SiteHeader;

/** The elements a user can see under 52em: not inside a [hidden] subtree, not sr-only, not the desktop nav row. */
const visible = (doc, selector) => [...doc.querySelectorAll(selector)].filter((el) => !el.closest("[hidden], .sr-only, nav.nav, .strip"));

test("the header is the site-bar container (the viewport width, as the hero); from 52em only the scale changes", () => {
  assert.equal(decl(rule(".root"), "container"), "site-bar / inline-size");
  assert.equal(decl(rule(".root"), "font-size"), "1rem");
  assert.deepEqual([...css.matchAll(/@media ([^{]+)\{/g)].map(([, q]) => q.trim()), ["(hover: hover)", "(prefers-reduced-motion: reduce)"], "no viewport media queries");
  const blocks = [...css.matchAll(/@container ([^{]+)\{\s*\.bar \{([^}]*)\}\s*\}/g)];
  assert.equal(blocks.length, 1);
  assert.equal(blocks[0][1].trim(), "site-bar (min-width: 52em)");
  assert.doesNotMatch(blocks[0][2].replace(/--[\w-]+:[^;]+;/g, ""), /\S/, "only the scale variables change");
  assert.match(blocks[0][2], /--menu-size:\s*calc\(2rem \+ 1\.1 \* var\(--u\)\)/, "a 44px floor at 1280x720 without a clamp");
  assert.doesNotMatch(readFileSync("src/components/layout/SiteHeader.tsx", "utf8"), /\b(sm|md|lg|xl):/);
});

test("the menu button is a white circle, 44px floor, with a visible focus ring; the logo never shrinks", () => {
  const button = rule(".menuButton");
  assert.equal(decl(button, "min-inline-size"), "44px");
  assert.equal(decl(button, "min-block-size"), "44px");
  assert.equal(decl(button, "background"), "var(--color-surface)");
  assert.equal(decl(button, "border-radius"), "var(--radius-button)");
  assert.match(rule(".menuButton:focus-visible"), /outline:\s*2px solid var\(--color-mist\)/);
  assert.equal(decl(rule(".logo"), "min-inline-size"), "96px");
  assert.equal(decl(rule(".logo img"), "max-inline-size"), "none");
});

test("closed header: no visible text but the logo, one labelled button, no visible navigation or WhatsApp link", () => {
  const dom = new JSDOM(renderToStaticMarkup(createElement(loadHeader())));
  try {
    const doc = dom.window.document;
    const header = doc.querySelector("header");
    const buttons = visible(doc, "header button");
    assert.equal(buttons.length, 1);
    const [button] = buttons;
    assert.equal(button.getAttribute("type"), "button");
    assert.equal(button.getAttribute("aria-label"), "תפריט");
    assert.equal(button.getAttribute("aria-expanded"), "false");
    assert.equal(button.textContent.trim(), "", "icon only");
    const sheet = doc.getElementById(button.getAttribute("aria-controls"));
    assert.ok(sheet?.hidden, "the sheet is closed");
    assert.deepEqual(visible(doc, "header a").map((a) => a.getAttribute("href")), ["/"], "only the logo link");
    assert.equal(visible(doc, 'header a[href^="https://wa.me/"]').length, 0);
    const shown = [...header.querySelectorAll("*")].filter((el) => !el.closest("[hidden], .sr-only, nav.nav, .strip"))
      .flatMap((el) => [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()));
    assert.deepEqual(shown, [], "no visible text");
    assert.ok(header.querySelector('a[href="/"] img[alt="VACAY - לעמוד הבית"]'));
    // Inside the sheet: the navigation links only; no WhatsApp link anywhere in the header (owner).
    assert.ok(sheet.querySelectorAll("nav a").length >= 4);
    assert.equal(header.querySelectorAll('a[href^="https://wa.me/"]').length, 0);
  } finally { dom.window.close(); }
});

test("from 52em: a centred nav row replaces the menu button; under 52em it is not rendered", () => {
  assert.equal(decl(rule(".nav"), "display"), "none");
  assert.equal(decl(rule(".nav"), "grid-column"), "2");
  assert.equal(decl(rule(".bar"), "grid-template-columns"), "1fr auto 1fr", "equal outer columns centre the row");
  const desktop = css.match(/@container site-bar \(min-width: 52em\)\s*\{\s*\.nav \{([^}]*)\}\s*\.capsule \{([^}]*)\}\s*\.strip \{([^}]*)\}\s*\.root\[data-scrolled\] \.bar \{([^}]*)\}\s*\}/);
  assert.ok(desktop, "one container block: the nav row, no menu button, the strip, the hero bar fades out once scrolled");
  assert.equal(decl(desktop[1], "display"), "flex");
  assert.equal(decl(desktop[2], "display"), "none");
  assert.equal(decl(desktop[3], "display"), "block");
  assert.match(desktop[4], /opacity: 0;\s*visibility: hidden;/);
  // The strip (owner: "פס מלא אבל דק יותר"): fixed, full width, white, an edge line, under 4rem; hidden under 52em.
  const strip = rule(".strip");
  assert.equal(decl(strip, "display"), "none");
  assert.equal(decl(strip, "position"), "fixed");
  assert.equal(decl(strip, "inset-inline"), "0");
  assert.equal(decl(strip, "background"), "var(--color-surface)");
  assert.equal(decl(strip, "border-block-end"), "1px solid var(--color-edge)");
  assert.ok(parseFloat(decl(strip, "block-size")) <= 4);
  // Motion: only opacity and transform move (visibility flips at the end); none under reduced motion.
  for (const [, t] of css.matchAll(/transition:\s*([^;]+);/g)) for (const part of t.split(",")) assert.match(part.trim(), /^(opacity|transform) \d+ms ease-(in|out)$|^visibility 0s( \d+ms)?$|^none$/, part);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{[^}]*\.navLink::after, \.strip[^}]*\{ transition: none; \}/);
  // Hover: a 2px line that grows from the inline-start, hover devices only; the current page shows it still.
  assert.equal(decl(rule(".navLink::after"), "transform"), "scaleX(0)");
  assert.equal(decl(rule(".navLink::after"), "transform-origin"), "right");
  assert.match(css, /@media \(hover: hover\) \{\s*\.navLink:hover::after \{ transform: none;/);
  assert.match(css, /\.navLink\[aria-current="page"\]::after \{ transform: none; transition: none; \}/);
  assert.doesNotMatch(rule(".navLink"), /background/, "no surface on hover");
  assert.equal(decl(rule(".navLink"), "min-block-size"), "44px");
  assert.match(rule(".navLink:focus-visible"), /outline:\s*2px solid currentColor/);
  assert.match(css, /\.bar\[data-home\] \.nav\s*\{[^}]*color:\s*var\(--color-surface\)/, "white on the photo");
  assert.equal(decl(rule(".nav"), "color"), "var(--color-ink)", "dark on a white page");
  const dom = new JSDOM(renderToStaticMarkup(createElement(loadHeader())));
  try {
    const nav = dom.window.document.querySelector("header nav.nav");
    assert.equal(nav.getAttribute("aria-label"), "ניווט ראשי");
    const links = [...nav.querySelectorAll("ul > li > a")];
    assert.deepEqual(links.map((a) => a.getAttribute("href")), ["/", "/vacations", "/cruises", "/contact"]);
    assert.deepEqual(links.filter((a) => a.getAttribute("aria-current") === "page").map((a) => a.getAttribute("href")), ["/"]);
  } finally { dom.window.close(); }
});

test("the tab never changes shape on scroll; under 52em only the menu button is fixed", () => {
  const pseudo = [...css.matchAll(/([^{}]*::(?:before|after)[^{}]*)\{/g)].map(([, selector]) => selector.trim());
  assert.ok(pseudo.length > 0);
  for (const selector of pseudo) for (const part of selector.split(",").filter((p) => p.includes("::"))) assert.match(part.trim(), /^\.bar\[data-home\] \.(tab::(before|after)|nav::before)$|^\.navLink[^,]*::after$/, part);
  // Owner "בלי רקע!": the nav row has no surface, blur or border; only a text shadow and the soft top fade.
  assert.doesNotMatch(css, /\.navList\s*\{[^}]*(background|backdrop-filter|border)/);
  assert.match(css, /\.bar\[data-home\] \.nav\s*\{[^}]*text-shadow:/);
  assert.equal(decl(rule(".capsule"), "position"), "fixed");
  assert.equal(decl(rule(".tab"), "box-shadow"), "var(--shadow-card)");
  assert.equal(decl(rule(".menuButton"), "box-shadow"), "var(--shadow-button)");
  const source = readFileSync("src/components/layout/SiteHeader.tsx", "utf8");
  assert.doesNotMatch(source, /scrollY|addEventListener\("scroll"/, "the scroll state is an IntersectionObserver on a sentinel, never a scroll listener");
  assert.match(source, /ref=\{sentinelRef\}/);
  assert.match(source, /new IntersectionObserver\(/);
  assert.match(source, /pointer-events-none absolute inset-x-0 top-0/);
  assert.match(source, /data-home=\{isHome \|\| undefined\}/);
});

test("jsdom: the button opens the sheet, Escape closes it and returns focus to the button", async () => {
  const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', { pretendToBeVisual: true });
  const { window } = dom;
  const keys = ["window", "document", "HTMLElement", "Node", "navigator", "getComputedStyle", "KeyboardEvent"];
  const saved = Object.fromEntries(keys.map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  for (const key of keys) Object.defineProperty(globalThis, key, { value: window[key], configurable: true, writable: true });
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const { act } = await import("react");
  const { createRoot } = await import("react-dom/client");
  const root = createRoot(window.document.getElementById("root"));
  try {
    act(() => root.render(createElement(loadHeader())));
    const button = window.document.querySelector("header button[aria-controls]");
    const sheet = window.document.getElementById(button.getAttribute("aria-controls"));
    button.focus();
    act(() => button.click()); // Enter / Space on a <button> fire click
    assert.equal(button.getAttribute("aria-expanded"), "true");
    assert.equal(sheet.hidden, false);
    sheet.querySelector("a").focus();
    act(() => { window.document.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Escape", bubbles: true })); });
    assert.equal(button.getAttribute("aria-expanded"), "false");
    assert.ok(sheet.hidden);
    assert.equal(window.document.activeElement, button, "focus returns to the button");
  } finally {
    act(() => root.unmount());
    for (const key of keys) {
      if (saved[key]) Object.defineProperty(globalThis, key, saved[key]);
      else delete globalThis[key];
    }
  }
});
