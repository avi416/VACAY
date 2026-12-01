// A11Y-3, A11Y-6 on the built pages: every new-tab link says so, and the floating WhatsApp link sits in a named landmark.
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM, VirtualConsole } from "jsdom";
import axe from "axe-core";
import createLoader from "./load-source.cjs";

const NEW_TAB = "נפתח בלשונית חדשה";
const root = path.resolve(".next/server/app");
const built = readdirSync(root, { recursive: true }).filter((file) => file.endsWith(".html") && !file.includes("[") && !file.includes("_global-error") && !file.endsWith("_empty.html"));
// updated 2026-11-30: the admin has no floating cluster (E4-10)
const isAdmin = (file) => file.startsWith("admin");
const pages = built.filter((file) => !isAdmin(file));
const adminPages = built.filter(isAdmin);

test("admin pages do not render the floating cluster", () => {
  assert.ok(adminPages.length > 0, "the admin pages were built");
  for (const page of adminPages) {
    const doc = new JSDOM(readFileSync(path.join(root, page), "utf8")).window.document;
    assert.equal(doc.querySelector('aside[aria-label="יצירת קשר ב־WhatsApp"]'), null, page);
    assert.equal(doc.querySelector('button[aria-label="אפשרויות נגישות"]'), null, page);
  }
});

test("A11Y-3 every target=_blank link announces the new tab, the floating WhatsApp link included", () => {
  assert.ok(pages.length >= 6, "the build is present");
  for (const page of pages) {
    const doc = new JSDOM(readFileSync(path.join(root, page), "utf8")).window.document;
    for (const link of doc.querySelectorAll('a[target="_blank"]')) {
      const name = link.getAttribute("aria-label") ?? link.textContent;
      assert.ok(name.includes(NEW_TAB), `${page}: ${link.outerHTML.slice(0, 120)}`);
    }
    const floating = doc.querySelector('aside[aria-label="יצירת קשר ב־WhatsApp"] > a[target="_blank"]');
    assert.ok(floating, `${page}: the floating link is in its landmark`);
    assert.equal(floating.getAttribute("aria-label"), `יצירת קשר ב־WhatsApp (${NEW_TAB})`);
    assert.equal(floating.querySelector(".sr-only")?.textContent, `(${NEW_TAB})`, "hidden text too");
    assert.equal(floating.rel, "noopener noreferrer");
  }
});

test("the accessibility panel links to the accessibility statement on /legal, styled like its options", () => {
  let checked = 0;
  for (const page of pages) {
    const doc = new JSDOM(readFileSync(path.join(root, page), "utf8")).window.document;
    const panel = doc.querySelector('section[role="dialog"][aria-label="אפשרויות נגישות"]');
    assert.ok(panel || page.startsWith("legal"), `${page}: the panel is rendered`);
    if (!panel) continue; // /legal renders without the site chrome
    checked += 1;
    const link = panel.querySelector('a[href="/legal#accessibility-statement"]');
    assert.equal(link?.textContent.trim(), "הצהרת נגישות", page);
    assert.equal(link.className, panel.querySelector("button[aria-pressed]").className, `${page}: same style as the options`);
  }
  assert.ok(checked >= 5, "the panel was found on the site pages");
});

test("A11Y-6 axe best-practice `region`: no content outside a landmark", async () => {
  for (const page of pages) {
    const dom = new JSDOM(readFileSync(path.join(root, page), "utf8"), { runScripts: "outside-only", virtualConsole: new VirtualConsole() });
    try {
      dom.window.eval(axe.source);
      const result = await dom.window.axe.run(dom.window.document, { runOnly: { type: "rule", values: ["region"] } });
      const nodes = result.violations.flatMap((violation) => violation.nodes.map((node) => node.html));
      assert.ok(!nodes.some((html) => html.includes("WhatsApp")), `${page}: ${JSON.stringify(nodes)}`);
    } finally { dom.window.close(); }
  }
});

test("the floating cluster hides only while scrolling down, away from the page top and end", () => {
  const { shouldHide, IDLE_RETURN_MEDIA } = createLoader()("src/components/layout/FloatingActions.tsx");
  assert.equal(IDLE_RETURN_MEDIA, "(min-width: 52em)", "the idle return is desktop-only");
  assert.match(readFileSync("src/components/layout/FloatingActions.tsx", "utf8"), /if \(window\.matchMedia\(IDLE_RETURN_MEDIA\)\.matches\) idle = window\.setTimeout/, "below 52em no idle timer is set");
  const at = (y, lastY, hidden = false) => shouldHide({ y, lastY, viewport: 800, height: 4000, hidden });
  assert.equal(at(600, 0), true, "down in the middle hides");
  assert.equal(at(400, 600, true), false, "up shows");
  assert.equal(at(50, 0), false, "the top 100px stay visible");
  assert.equal(at(3200, 3000), false, "the page end shows it");
  assert.equal(at(602, 600, true), true, "jitter keeps the state");
  assert.equal(at(602, 600, false), false, "jitter keeps the state");
});

// updated 2026-12-01: owner - a11y button left, WhatsApp right, both larger
test("split corners: WhatsApp at the start (right), accessibility at the end (left), one cluster visible on keyboard focus", () => {
  const css = readFileSync("src/components/layout/floating-actions.module.css", "utf8");
  assert.match(css, /\.cluster\s*\{[^}]*position: fixed;[^}]*inset-inline-start[^}]*inset-inline-end/);
  assert.doesNotMatch(css.match(/\.cluster\s*\{([^}]+)\}/)[1], /flex-direction: column/, "one row, not a stack");
  assert.match(css, /\.accessibility\s*\{\s*margin-inline-start: auto;/, "the accessibility toggle is pushed to the end corner");
  assert.match(css, /\.panel\s*\{[^}]*inset-inline-end: 0;/, "the panel opens from the end corner");
  assert.doesNotMatch(css, /\b(left|right)\s*:/, "logical properties only");
  assert.match(css, /\.cluster\[data-hidden\]:not\(:focus-within\)\s*\{[^}]*transform:[^}]*opacity: 0/);
  assert.doesNotMatch(css, /transition:[^;]*(width|height|top|bottom|margin)/, "only transform and opacity animate");
  // Same size for both circles: one .control rule sets the box; no control-specific rule may change size, border width or shadow.
  const control = css.match(/\n\.control\s*\{([^}]+)\}/)[1];
  assert.match(control, /inline-size: 2\.625rem;[^}]*block-size: 2\.625rem;/, "42px circles, about 17% above the former 36px");
  assert.match(control, /--icon-size: 1\.5rem/, "icon about 20% larger");
  assert.match(control, /border: 1px solid var\(--color-edge\);/, "one thin border colour for both");
  assert.doesNotMatch(css, /\.whatsapp\.control\s*\{[^}]*border/, "no WhatsApp-only border");
  const rem = (value) => Number(value) * 16;
  const inset = Number(css.match(/\.control::after\s*\{[^}]*inset: -(\d+)px/)[1]);
  assert.ok(rem(2.625) + 2 * inset >= 44, "touch target at least 44x44");
  for (const rule of css.matchAll(/\.(?:whatsapp\.control|accessibility > \.control)[^{]*\{([^}]+)\}/g)) {
    assert.doesNotMatch(rule[1], /(size|border-width|border:|box-shadow|padding)/, `same box for both: ${rule[0]}`);
  }
  for (const page of pages.filter((file) => !file.startsWith("legal"))) {
    const doc = new JSDOM(readFileSync(path.join(root, page), "utf8")).window.document;
    const toggle = doc.querySelector('button[aria-label="אפשרויות נגישות"]');
    const whatsapp = doc.querySelector('aside[aria-label="יצירת קשר ב־WhatsApp"]');
    assert.ok(toggle && whatsapp, page);
    assert.equal(whatsapp.parentElement, toggle.parentElement.parentElement, `${page}: one cluster`);
    assert.ok(whatsapp.compareDocumentPosition(toggle) & 4, `${page}: WhatsApp (right) before accessibility (left) in RTL DOM order`);
    const icon = toggle.querySelector("svg");
    assert.equal(icon?.getAttribute("aria-hidden"), "true", `${page}: the react-icons glyph is decorative`);
    assert.equal(toggle.textContent.trim(), "", `${page}: the name comes from aria-label only`);
  }
});
