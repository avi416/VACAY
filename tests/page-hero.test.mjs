import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { JSDOM } from "jsdom";
import { readFileSync } from "node:fs";
import createLoader from "./load-source.cjs";

const lines = (title) => {
  const { PageHero } = createLoader()("src/components/sections/PageHero.tsx");
  const dom = new JSDOM(renderToStaticMarkup(createElement(PageHero, { title })));
  try {
    const h1 = dom.window.document.querySelector("h1");
    const spans = [...h1.querySelectorAll(":scope > span")].map((span) => span.textContent);
    return spans.length ? spans : [h1.textContent];
  } finally { dom.window.close(); }
};

test("hero titles break after every sentence", () => {
  assert.deepEqual(lines("כל הפרויקטים. לפי תחומים וסוגים."), ["כל הפרויקטים.", "לפי תחומים וסוגים."]);
  assert.deepEqual(lines("יש רעיון? בואו ניתן לו צורה."), ["יש רעיון?", "בואו ניתן לו צורה."]);
});

test("list numbers, abbreviations and versions do not start a new line", () => {
  assert.deepEqual(lines("1. תכנון"), ["1. תכנון"]);
  assert.deepEqual(lines("Sr. Developer"), ["Sr. Developer"]);
  assert.deepEqual(lines("גרסה v2.0 חדשה"), ["גרסה v2.0 חדשה"]);
  assert.deepEqual(lines("עיצוב, פיתוח וכו'. ועוד"), ["עיצוב, פיתוח וכו'. ועוד"]);
});

test("the split title still reads as one sentence string", () => {
  const { PageHero } = createLoader()("src/components/sections/PageHero.tsx");
  const dom = new JSDOM(renderToStaticMarkup(createElement(PageHero, { title: "כל הפרויקטים. לפי תחומים וסוגים." })));
  try { assert.equal(dom.window.document.querySelector("h1").textContent, "כל הפרויקטים. לפי תחומים וסוגים."); }
  finally { dom.window.close(); }
});

test("single-sentence and rich titles render unchanged", () => {
  assert.deepEqual(lines("מדברים באותה שפה."), ["מדברים באותה שפה."]);
  assert.deepEqual(lines("בניית אתרים"), ["בניית אתרים"]);
  const { PageHero } = createLoader()("src/components/sections/PageHero.tsx");
  const html = renderToStaticMarkup(createElement(PageHero, { title: createElement("em", null, "VACAY. Cruises.") }));
  assert.match(html, /<h1[^>]*><em>VACAY\. Cruises\.<\/em><\/h1>/);
});

// QA-Q5 / TC-E1-606 (structure part): the image is framed beside the text, capped at its natural width.
const heroWithImage = (props) => {
  const image = { __esModule: true, default: ({ fetchPriority, ...rest }) => createElement("img", { ...rest, fetchpriority: fetchPriority }) };
  const { PageHero } = createLoader({ "next/image": image })("src/components/sections/PageHero.tsx");
  return new JSDOM(renderToStaticMarkup(createElement(PageHero, props))).window.document;
};

test("an image renders framed, eager and capped at its natural width; the h1 stays on the solid colour", () => {
  const image = { src: "/images/hero/hero-greece.webp", alt: "", width: 542, height: 231 };
  const doc = heroWithImage({ title: "חופשות בעולם", intro: "יעדים חלומיים", image });
  const img = doc.querySelector("section img:not([data-halo])");
  assert.equal(img.getAttribute("alt"), "");
  assert.equal(img.getAttribute("loading"), "eager");
  assert.equal(img.getAttribute("fetchpriority"), "high");
  // M4: hero-greece carries baked-in text, so its cap is the 2/1 crop min(542, 231 x 2) = 462px.
  assert.equal(img.getAttribute("sizes"), "(min-width: 502px) 462px, 100vw");
  assert.match(img.parentElement.getAttribute("style"), /max-inline-size:\s*462px/);
  assert.match(doc.querySelector("section").getAttribute("style"), /--hero-image:\s*462px/);
  assert.equal(doc.querySelectorAll("h1").length, 1);
  assert.equal(doc.querySelector("h1 img"), null, "the text is not laid over the image");
});

test("M4: the two heroes with baked-in text get a 2/1 crop and a per-file focus; others are shown whole", () => {
  const { heroCrop } = createLoader()("src/components/ui/hero-crop.ts");
  assert.deepEqual(heroCrop({ src: "/images/hero/hero-greece.webp", width: 542, height: 231 }), { position: "0% 50%", width: 462 });
  assert.deepEqual(heroCrop({ src: "/images/hero/hero-inspiration.webp", width: 530, height: 203 }), { position: "40% 50%", width: 406 });
  assert.equal(heroCrop({ src: "/images/hero/hero-about.webp", width: 330, height: 240 }), undefined);
  const doc = heroWithImage({ title: "השראה", image: { src: "/images/hero/hero-inspiration.webp", alt: "", width: 530, height: 203 } });
  const img = doc.querySelector("section img:not([data-halo])");
  assert.match(img.getAttribute("style"), /object-position:\s*40% 50%/);
  assert.match(img.parentElement.getAttribute("class"), /cropped/);
  assert.match(heroCss, /\.cropped\s*\{\s*aspect-ratio:\s*2 \/ 1/);
  assert.match(heroCss, /\.cropped \.image\s*\{[^}]*object-fit:\s*cover/);
  const plain = heroWithImage({ title: "אודות", image: { src: "/images/hero/hero-about.webp", alt: "", width: 330, height: 240 } });
  assert.doesNotMatch(plain.querySelector("section img:not([data-halo])").parentElement.getAttribute("class"), /cropped/);
});

test("without an image the hero renders no img", () => {
  assert.equal(heroWithImage({ title: "צור קשר" }).querySelector("img"), null);
});

// design-spec v2.2 S1 / S4 / S5: the hero is a container; two columns only when 22rem of text fits beside the media.
const stripCss = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const heroCss = stripCss(readFileSync("src/components/sections/page-hero.module.css", "utf8"));
const homeCss = stripCss(readFileSync("src/components/sections/home-hero.module.css", "utf8"));
const PX = 16, GAP_XL = 72; // the 16px root, and space-xl at its 1920px maximum (worst case)

/** The query block body of `@container <name> (min-width: <n>em)`. */
function containerSplit(css, name) {
  const match = css.match(new RegExp(`@container ${name} \\(min-width:\\s*([0-9.]+)em\\)\\s*\\{([\\s\\S]*?)\\}\\s*\\}`));
  assert.ok(match, `a ${name} container query in em`);
  return { em: Number(match[1]), body: match[2] };
}

test("S1: the page hero is a named 1rem container that splits at 68em with a 22rem text minimum", () => {
  assert.match(heroCss, /container:\s*page-hero\s*\/\s*inline-size;\s*font-size:\s*1rem/);
  const { em, body } = containerSplit(heroCss, "page-hero");
  assert.equal(em, 68);
  // updated 2026-11-30: the halo padding around the picture went with the white-cube hero (07c45b8), so the column is the image width.
  assert.match(body, /grid-template-columns:\s*minmax\(22rem, 1fr\) minmax\(0, var\(--hero-image\)\)/);
  // At the threshold the widest hero image (542px) still leaves 22rem of text.
  assert.ok(em * PX - GAP_XL - 542 >= 22 * PX);
  assert.doesNotMatch(heroCss.split("@container")[0], /grid-template-columns/, "one column by default");
});

test("exact-match-delta §1: from 52em the copy keeps clear of the bottom cut, which holds the two world cubes at the inline-end", () => {
  assert.match(homeCss, /container:\s*home-hero\s*\/\s*inline-size;\s*font-size:\s*1rem/);
  const { em, body } = containerSplit(homeCss, "home-hero");
  assert.equal(em, 52);
  assert.match(body, /\.stage \{ grid-template-columns: minmax\(0, 1fr\) var\(--cut-w\);/, "the copy has its own column, never under the cut");
  assert.match(body, /\.copy > \* \{ max-inline-size: 55cqi; \}/);
  // The scrim sits on the copy and the text is white on it (hero-v4 §4).
  assert.match(homeCss, /\.headline \{[^}]*color:\s*var\(--color-on-cream\)/);
  // The stage is the layers' containing block and clips the photo to its inner radius.
  assert.match(homeCss, /\.stage \{[^}]*position:\s*relative;[^}]*isolation:\s*isolate;[^}]*border-radius:\s*var\(--hero-inner\)/);
  // Below 52em the cards hang under the stage, so the photo layer clips itself; from 52em the stage clips (owner, hero v5).
  assert.match(homeCss, /\.stage > section \{ border-radius: inherit; overflow: clip; \}/);
  assert.match(homeCss, /\.stage \{ overflow: clip; \}/);
  assert.doesNotMatch(homeCss, /(^|[;{\s])order:/);
});

test("R3: the hero DOM order is heading, then the slider with the CTA in its dock, so focus follows the visual order", () => {
  const src = readFileSync("src/components/sections/HomeHero.tsx", "utf8");
  const at = (needle) => src.indexOf(needle);
  assert.ok(at("styles.copy") < at("<HeroSlider") && at("<HeroSlider") < at("styles.world"));
  assert.ok(at("</h1>") < at("<HeroSlider"), "the h1 is inside the text block, before the slider");
});

test("S5: the page hero has no minimum height; the home hero is the documented full-screen exception (hero-v4)", () => {
  assert.doesNotMatch(heroCss, /min-(block-size|height)/);
  // updated 2026-11-30: the white-cube hero (07c45b8) clears the fixed header with its own start padding and takes its height from the content.
  assert.match(heroCss, /\.hero\s*\{[^}]*padding-block-start:\s*calc\([^;]*var\(--header-block\)/);
  assert.match(homeCss, /\.hero \{[^}]*min-block-size: 100svh/);
});

test("S1: hero headings never break inside a word", () => {
  for (const [css, selector] of [[heroCss, "title"], [homeCss, "headline"]]) {
    const rule = css.match(new RegExp(`\\.${selector}\\s*\\{([^}]*)\\}`))[1];
    assert.match(rule, /text-wrap:\s*balance/);
    assert.match(rule, /word-break:\s*normal/);
    assert.doesNotMatch(rule, /break-word|break-all/);
  }
});

test("S4: a hero without an image is text-led with a 40rem measure", () => {
  const doc = heroWithImage({ title: "צור קשר", intro: "נשמח לשמוע" });
  assert.match(doc.querySelector("section").getAttribute("class"), /textOnly/);
  assert.match(heroCss, /\.textOnly \.copy\s*\{\s*max-inline-size:\s*40rem/);
});
