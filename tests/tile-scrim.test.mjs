// Client update 2026-12-02: every photo card with text on it uses the almost invisible --tile-scrim (no deep-blue fade)
// and its white text carries --tile-text-shadow, which keeps it readable on a light photo.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";

const read = (file) => readFileSync(file, "utf8");
const globals = read("src/app/globals.css");
const token = (name) => globals.match(new RegExp(`--${name}:\\s*([^;]+);`))?.[1] ?? "";
const rule = (css, selector) => css.match(new RegExp(`(?:^|[}\\s,])${selector.replace(/[.()[\]^$*+?|]/g, "\\$&")}\\s*\\{([^}]*)\\}`))?.[1] ?? "";

test("the scrim is transparent at the top and at most ~25% black at the bottom", () => {
  const scrim = token("tile-scrim");
  assert.match(scrim, /^linear-gradient\(to top, /, "it rises from the bottom, where the text sits");
  assert.match(scrim, /transparent 100%\)$/, "transparent at the top");
  const alphas = [...scrim.matchAll(/rgb\(0 0 0 \/ ([0-9.]+)\)/g)].map((m) => Number(m[1]));
  assert.ok(alphas.length >= 1, "a black, see-through fade");
  assert.ok(Math.max(...alphas) <= 0.25, `at most 25% (found ${Math.max(...alphas)})`);
  assert.doesNotMatch(scrim, /--color-cream/, "not the deep blue any more");
});

test("the text shadow is soft and multi-layered: a tight edge and a wide halo, in see-through black", () => {
  const shadow = token("tile-text-shadow");
  const layers = shadow.split(/,\s*(?=0 )/);
  assert.ok(layers.length >= 2, "more than one layer");
  assert.ok(layers.every((layer) => /rgb\(0 0 0 \/ 0?\.\d+\)$/.test(layer.trim())), "every layer is see-through black");
  assert.ok(layers.some((layer) => /^0 1px 2px /.test(layer.trim())), "a tight edge");
  assert.ok(layers.some((layer) => Number(layer.trim().match(/^0 0 (\d+)px/)?.[1] ?? 0) >= 8), "a wide halo");
  assert.match(token("tile-icon-shadow"), /^drop-shadow\(/, "the icons on the photo get the same shadow");
});

test("every photo card with text on it uses the tokens, and none keeps the deep-blue fade", () => {
  const tile = read("src/components/ui/tile-card.module.css");
  const body = rule(tile, ".overlay .body");
  assert.match(body, /background: var\(--tile-scrim\);/, "page photo tiles");
  assert.match(body, /text-shadow: var\(--tile-text-shadow\);/);
  assert.match(rule(tile, ".overlay .action"), /text-shadow: inherit;/, "a <button> title does not inherit the shadow by itself");

  // The cruise routes (text under the photo): the title on the photo uses the same tokens.
  assert.match(rule(tile, ".figure .body"), /background: var\(--tile-scrim\);[\s\S]*text-shadow: var\(--tile-text-shadow\);/);
  assert.match(rule(tile, ".figure .action"), /text-shadow: inherit;/);

  const dialog = read("src/components/sections/dialog-cards.module.css");
  assert.match(rule(dialog, ".tileBody"), /background: var\(--tile-scrim\);[\s\S]*text-shadow: var\(--tile-text-shadow\);/, "the cards inside the dialogs");

  const home = read("src/components/sections/home-hero.module.css");
  assert.match(rule(home, ".world::before"), /background: var\(--tile-scrim\);/, "the two cards in the home opening");
  assert.match(rule(home, ".world .title"), /text-shadow: var\(--tile-text-shadow\);/);

  const contact = read("src/components/sections/contact-hero.module.css");
  assert.match(contact, /\.root \.detail a\[href\^="tel:"\] \{ text-shadow: var\(--tile-text-shadow\); \}/, "the card in the /contact opening");
  assert.match(contact, /\.root \.detail aside > ul:last-child \{[^}]*filter: var\(--tile-icon-shadow\);/);

  // No deep-blue fade from the bottom of any component. The one left is the hero heading's own scrim (.copy::before):
  // it is not a card, and /contact keeps it under its form.
  const dir = "src/components";
  const files = readdirSync(dir, { recursive: true }).map((f) => `${dir}/${f.replaceAll("\\", "/")}`).filter((f) => f.endsWith(".css"));
  const left = files.flatMap((file) => [...read(file).matchAll(/([^{}]+)\{[^}]*linear-gradient\(to top,\s*color-mix\(in srgb, var\(--color-cream\)[^}]*\}/g)]
    .map((m) => `${file}: ${m[1].trim()}`))
    .filter((hit) => !/home-hero\.module\.css: \.copy::before$/.test(hit));
  assert.deepEqual(left, []);
});

// The source alone is not proof: a stale build cache once gave cards that used var(--tile-scrim) without the token behind
// it, so they had neither the fade nor the shadow. Like the other build checks, this one reads .next (npm run build first).
test("the built CSS defines the tokens the cards use", () => {
  const dir = ".next/static";
  const css = readdirSync(dir, { recursive: true }).filter((f) => f.endsWith(".css")).map((f) => read(`${dir}/${f}`)).join("\n");
  for (const name of ["tile-scrim", "tile-text-shadow", "tile-icon-shadow"]) {
    assert.ok(css.includes(`var(--${name})`), `${name} is used`);
    assert.match(css, new RegExp(`--${name}:\\s*[^;}\\s]`), `${name} is defined in the built CSS (delete .next and rebuild if it is missing)`);
  }
});
