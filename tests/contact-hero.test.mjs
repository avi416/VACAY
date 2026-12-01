// Owner 2026-11-30: /contact is the home hero's framed composition (cube, rounded photo stage, scrim, the header's logo
// tab cut out of it), the same size as the home hero: the form is a white card on the photo at the inline-start, the
// heading sits on the photo, and "נשמח לשמוע מכם" is in the home cut at the inline-end bottom.
import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync, readFileSync } from "node:fs";
import { JSDOM } from "jsdom";

const HTML = ".next/server/app/contact.html";
const built = existsSync(HTML);
const contact = () => new JSDOM(readFileSync(HTML, "utf8")).window.document;
const css = readFileSync("src/components/sections/contact-hero.module.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

test("built /contact: the framed hero, the logo tab in its cut-out state, one h1 on the photo", { skip: !built && "run npm run build first" }, () => {
  const doc = contact();
  const hero = doc.querySelector("section[data-framed-hero]");
  assert.ok(hero, "the framed hero section");
  assert.ok(doc.querySelector("header [data-home]"), "the header tab is cut out of the frame (data-home)");
  assert.equal(doc.querySelectorAll("h1").length, 1);
  const h1 = hero.querySelector("h1");
  assert.equal(h1.textContent.trim(), "צור קשר");
  assert.equal(hero.getAttribute("aria-labelledby"), h1.id);
  const stage = h1.parentElement.parentElement;
  assert.ok(stage.querySelector("img[fetchpriority='high']"), "the photo layer in the same stage as the heading");
});

test("built /contact: the form card is on the photo, with its two fieldsets and legends; the details are in the cut", { skip: !built && "run npm run build first" }, () => {
  const doc = contact();
  const form = doc.querySelector("section[data-framed-hero] form");
  assert.ok(form, "the form is inside the hero");
  assert.match(form.parentElement.className, /_card\b/, "the form's wrapper is the floating card");
  const sets = [...form.querySelectorAll("fieldset")];
  assert.equal(sets.length, 2);
  for (const set of sets) assert.equal(set.firstElementChild?.tagName, "LEGEND");
  const aside = doc.querySelector("section[data-framed-hero] aside");
  assert.match(aside.parentElement.parentElement.className, /_world\b/, "the details card in the home world-card look");
  assert.match(aside.parentElement.parentElement.parentElement.className, /_cut\b/, "the card sits in the home cut");
  assert.equal(aside.querySelector("h2").textContent, "נשמח לשמוע מכם");
  assert.ok(form.compareDocumentPosition(aside) & 4, "reading order: heading, form, details");
  assert.equal(aside.querySelectorAll("img").length, 0, "the contact photo is the hero's, not repeated");
});

test("desktop: the home frame size, the form card at the start, the details in the end cut, nothing removed", () => {
  const desk = css.slice(css.indexOf("@container home-hero (min-width: 52em)"));
  assert.match(desk, /\.root \.stage \{[^}]*min-block-size: min\(calc\(100svh - 2 \* var\(--hero-gap\) - 2 \* var\(--hero-pad\)\), var\(--frame-max-h\)\);/, "the home stage minimum, no new frame height");
  assert.match(desk, /\.root \.stage \{[^}]*grid-template-columns:\s*var\(--form-w\) minmax\(0, 1fr\)/);
  assert.match(desk, /\.root \.card \{[^}]*grid-column:\s*1;[^}]*color:\s*var\(--color-on-cream\)/, "owner: the form on the photo, no white card");
  assert.doesNotMatch(desk, /\.root \.card \{[^}]*background/);
  assert.match(desk, /\.root \.cut \{[^}]*inline-size:\s*calc\(var\(--cut-w\) \/ 2\)/, "one home world card wide");
  assert.match(desk, /\.root \.cut \{[^}]*grid-column:\s*2;\s*align-self:\s*end;\s*justify-self:\s*end;/, "the cut at the inline-end bottom, as on home");
  assert.match(desk, /\.root \.copy \{ grid-row: 1; grid-column: 1;/, "the heading at the inline-start, the form card under it");
  assert.match(desk, /\.root \.card \{\s*grid-row: 2;/);
  // updated 2026-12-01: owner contact card (the hidden list is the one after the title; the social row stays visible)
  assert.match(css, /\.root \.detail aside > h2 \+ ul \{ position: absolute;[^}]*clip-path: inset\(50%\)/, "owner: the list leaves the small card (screen readers keep it)");
  // Owner 2026-11-30: the form scales with the frame (the hero unit) and fills it; fields 40-56px, field type 14-18px.
  assert.match(desk, /--field-h: clamp\(40px, [\d.]+ \* var\(--u\), 56px\);/, "fields 40-56px, from the hero unit");
  assert.match(desk, /--text-form: clamp\(14px, [\d.]+ \* var\(--u\), 18px\);/, "field type 14-18px, from the hero unit");
  assert.match(desk, /\.root \.card form \{ flex: 1; justify-content: space-between;/, "the form fills the frame's height");
  assert.match(desk, /grid-template-columns: repeat\(3, minmax\(0, 1fr\)\)/, "owner: rows of three, no orphan field");
  assert.match(desk, /\[id\$="-notice"\] \{ order: 2; align-self: stretch; font-size: var\(--text-notice\); line-height: 1\.4; text-align: center; \}/, "owner: the notice on its own row under the centred button");
  assert.match(desk, /--text-notice: clamp\(12px, /, "never under 12px");
  assert.match(desk, /\.root \.card form > div:last-child \{ align-items: center;/, "owner: the button centred in the form");
  assert.match(desk, /\.root \.card :is\(input, select\) \{ min-block-size: var\(--field-h\);/);
  assert.match(desk, /\.root \.card button\[type="submit"\] \{[^}]*min-block-size: 44px;/, "the submit keeps a 44px target");
  assert.match(desk, /\.root \.card textarea \{ resize: none; overflow: hidden; \}/, "no scrollbar, no resize handle");
  assert.match(desk, /clip-path: inset\(50%\)/, "the intro is hidden visually only");
  assert.match(desk, /\.root \.media \{[^}]*position:\s*absolute;\s*inset:\s*0;\s*grid-area:\s*auto/);
  assert.doesNotMatch(css, /\b(left|right)\s*:|margin-(left|right)|padding-(left|right)/, "logical properties only");
  const hero = readFileSync("src/components/sections/ContactHero.tsx", "utf8");
  assert.match(hero, /import home from "\.\/home-hero\.module\.css"/);
  // updated 2026-12-01 (E6 U-E2): the photo is the managed contactPage.hero.image; its default is set in pages-model.ts.
  assert.match(readFileSync("src/lib/content/pages-model.ts", "utf8"), /heroPhoto\("\/images\/hero\/home-lofoten\.webp"\)/, "a 1920px photo, not the 252px one");
});

test("the header cuts the tab out of the frame on the framed-hero pages only", () => {
  const source = readFileSync("src/components/layout/SiteHeader.tsx", "utf8");
  assert.match(source, /const FRAMED_HERO_PAGES = \["\/", "\/contact", "\/vacations", "\/cruises"\] as const;/);
  assert.match(source, /FRAMED_HERO_PAGES\.some\(\(href\) => isCurrentPage\(href, pathname\)\)/);
});
