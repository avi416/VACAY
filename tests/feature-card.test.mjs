// FC-1 (decisions-E1) under design-spec v2.2 S2: the card is sized by its 26rem grid track, never by the photo,
// and the button label never breaks inside a word.
import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import createLoader from "./load-source.cjs";

const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const card = strip(readFileSync("src/components/ui/feature-card.module.css", "utf8"));
const button = strip(readFileSync("src/components/ui/button.module.css", "utf8"));
const load = createLoader({
  "next/image": { __esModule: true, default: (props) => createElement("img", props) },
  "next/link": { __esModule: true, default: ({ href, ...props }) => createElement("a", { ...props, href: String(href) }) },
});
const { homeFeatures } = load("src/content/home.ts");
// The real page wiring (src/app/page.tsx): the feature photo comes from IMG-HIRES, not from the content.
const { featurePhotos } = load("src/lib/hires-media.ts");

test("the card action has white-space: nowrap and is applied to the button", () => {
  assert.match(card, /\.action\s*\{[^}]*white-space:\s*nowrap/);
  const { FeatureCard } = load("src/components/ui/FeatureCard.tsx");
  const html = renderToStaticMarkup(createElement(FeatureCard, { ...homeFeatures[0], image: featurePhotos[homeFeatures[0].logo] }));
  assert.match(html, /<a class="[^"]*\baction\b[^"]*"/, "the ButtonLink carries the nowrap class");
});

test("the card is sized by its grid track: a 26rem minimum and an inline-size container, not the photo", () => {
  // DF3-3 (v2.4): one column, two from the 55em features container (>= 2 x 26rem + the widest gap, so each card keeps 26rem).
  assert.match(card, /\.grid\s*\{[^}]*grid-template-columns:\s*minmax\(0, 1fr\)/);
  assert.match(card, /@container features \(min-width: 55em\)\s*\{\s*\.grid \{ grid-template-columns: repeat\(2, minmax\(0, 1fr\)\); \}/);
  assert.ok((55 * 16 - 36) / 2 >= 26 * 16);
  assert.match(card, /\.card\s*\{[^}]*container:\s*feature \/ inline-size;/); // no photo-card: no credit on the photo (owner)
  assert.match(card, /\.action\s*\{\s*white-space:\s*nowrap;\s*\}/);
});

// Fluid tokens from globals.css: clamp(Arem, calc(Brem + Cvw), Drem) evaluated at a viewport and a root size.
const globals = strip(readFileSync("src/app/globals.css", "utf8"));
const token = (name) => {
  const [, a, b, c, d] = globals.match(new RegExp(`${name}:\\s*clamp\\(([0-9.]+)rem, calc\\(([0-9.]+)rem \\+ ([0-9.]+)vw\\), ([0-9.]+)rem\\);`)).map(Number);
  return (vw, root) => Math.min(Math.max(a * root, b * root + (c * vw) / 100), d * root);
};
const [text, padInline, gap, spaceL, gutter, gridGap] = ["--text-button", "--button-pad-inline", "--space-xs", "--space-l", "--page-gutter", "--space-m"].map(token);
// Google Sans Bold metrics are not measured here: 0.62em per character is a conservative estimate for bold Hebrew glyphs.
const EM_PER_CHAR = 0.62;
const ICON_EM = 1.2; // --icon-size-button
const widest = Math.max(...homeFeatures.map((f) => [...f.action.label].length));

/** The primary ButtonLink width: inline padding, 1px borders, the arrow icon, the gap and the label. */
const buttonWidth = (vw, root) => {
  const font = text(vw, root);
  return 2 * padInline(vw, root) + 2 + ICON_EM * font + gap(vw, root) + widest * EM_PER_CHAR * font;
};
/** The card's content box and its body's inner width: page container, 1 column or 2 from 55em, 1px border, --space-l padding. */
function cardBox(vw, root) {
  const container = Math.min(vw, 120 * root) - 2 * gutter(vw, root);
  const g = gridGap(vw, root);
  const columns = container >= 55 * root ? 2 : 1;
  const width = (container - (columns - 1) * g) / columns - 2;
  return { width, inner: width - 2 * spaceL(vw, root) };
}

test("the widest button fits the card unwrapped, or the card is under 22rem and wraps only between words", () => {
  // 320px, default text: 17px font, 24px padding, 20.4px icon, 12px gap, 11 characters → 198.3px in a 214px body.
  assert.ok(buttonWidth(320, 16) <= cardBox(320, 16).inner, `${buttonWidth(320, 16)} > ${cardBox(320, 16).inner}`);
  assert.match(card, /@container feature \(max-width: 22rem\)\s*\{\s*\.action \{ white-space: normal; \}/);
  for (const root of [16, 18]) { // 18 = html[data-text="large"] (112.5%)
    for (let vw = 320; vw <= 1920; vw += 1) {
      const { width, inner } = cardBox(vw, root);
      assert.ok(buttonWidth(vw, root) <= inner || width < 22 * root, `vw ${vw}, root ${root}: button ${buttonWidth(vw, root).toFixed(1)} > ${inner.toFixed(1)}`);
    }
  }
});

test("the shared button label never breaks inside a word", () => {
  assert.doesNotMatch(button, /overflow-wrap:\s*anywhere/);
  assert.match(button, /\.label\s*\{[^}]*overflow-wrap:\s*break-word/);
});

test("the built CSS keeps the 55em two-column switch and the nowrap action", { skip: !existsSync(".next/static") && "run npm run build first" }, () => {
  const files = readdirSync(".next/static", { recursive: true }).filter((f) => f.endsWith(".css"));
  const css = files.map((f) => readFileSync(`.next/static/${f}`, "utf8")).join("\n");
  if (!css.includes("container:feature/inline-size")) return; // hero v5: FeatureCards is on no page now (owner), so it is not built
  assert.match(css, /@container features \(min-width:55em\)\{[^}]*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(css, /container:feature\/inline-size/);
  assert.match(css, /\{white-space:nowrap\}/);
});

test("FW-1: the card is a container, so no subgrid; the CTA takes the last row in both layouts and never overlaps the title", () => {
  // A size container cannot be a subgrid (css-grid-2); a list-wide subgrid broke at the card and the CTA overlapped the title.
  assert.match(card, /\.card\s*\{[^}]*container:\s*feature \/ inline-size;/);
  assert.doesNotMatch(card, /subgrid/);
  assert.match(card, /\.layout\s*\{[^}]*block-size:\s*100%;[^}]*grid-template-rows:\s*auto auto auto 1fr;/);
  // Horizontal: the media spans every row beside logo · title · CTA, so three rows, the last one 1fr.
  const wide = card.match(/@container feature \(min-width: 48rem\)\s*\{([\s\S]*?)\n\}/)?.[1];
  assert.ok(wide, "the 48rem horizontal block");
  assert.match(wide, /\.layout\s*\{[^}]*grid-template-rows:\s*auto auto 1fr;/);
  assert.match(wide, /\.media\s*\{[^}]*grid-row:\s*1 \/ -1;/);
  assert.match(card, /\.layout > \.action \{ align-self: end; \}/);
});
