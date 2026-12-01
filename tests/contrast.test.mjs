import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { TOKENS_PATH } from "./design-tokens.mjs"; // updated 2026-12-01: the internal tokens or their published copy

const css = readFileSync("src/app/globals.css", "utf8");
const theme = css.match(/@theme\s*\{([^}]+)\}/)[1];
const colors = Object.fromEntries([...theme.matchAll(/--color-([\w-]+):\s*(#[a-f0-9]{6})/gi)].map(([, name, value]) => [name, value.toLowerCase()]));
const tokens = JSON.parse(readFileSync(TOKENS_PATH, "utf8"));
function luminance(hex) {
  const rgb = hex.slice(1).match(/../g).map((part) => parseInt(part, 16) / 255).map((c) => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
}
function ratio(a, b) { const values = [luminance(a), luminance(b)].sort((a, b) => b - a); return (values[0] + 0.05) / (values[1] + 0.05); }

// Palette v5: all seven page surfaces are light (white / #e5f5f4); the deep blue lives on `cream` (the reverse band).
const pageSurfaces = ["ground", "wine-800", "wine-950", "navy-950", "navy-900", "navy-800", "surface"];

test("palette in globals.css matches tokens.json (palette v5)", () => {
  assert.deepEqual(colors, tokens.colors);
});

test("body and accent text meet AA (4.5:1) on every page surface", () => {
  for (const foreground of ["mist", "muted", "subtle", "gold-light", "brass", "danger"]) {
    for (const background of pageSurfaces) {
      assert.ok(ratio(colors[foreground], colors[background]) >= 4.5, `${foreground} on ${background}`);
    }
  }
  for (const foreground of ["mist", "muted", "subtle"]) assert.ok(ratio(colors[foreground], colors["wine-900"]) >= 4.5, `${foreground} on wine-900`);
});

test("sky surface (palette v5 1a): text roles meet 4.5:1, focus 3:1", () => {
  for (const foreground of ["mist", "muted", "subtle", "gold-light", "teal"]) assert.ok(ratio(colors[foreground], colors.sky) >= 4.5, `${foreground} on sky`);
  assert.ok(ratio(colors.focus, colors.sky) >= 3, "focus on sky");
});

test("teal link and hover accent meets AA (4.5:1) on every page surface and wine-900", () => {
  for (const background of [...pageSurfaces, "wine-900"]) assert.ok(ratio(colors.teal, colors[background]) >= 4.5, `teal on ${background}`);
  assert.ok(ratio(colors.teal, colors["navy-900"]) >= 3, "teal field border on navy-900");
  assert.ok(ratio(colors.whatsapp, colors["navy-950"]) >= 3, "whatsapp on navy-950");
});

test("text on filled surfaces meets AA: ink on the turquoise button stops", () => {
  for (const background of ["gold", "gold-soft", "gold-pale"]) assert.ok(ratio(colors.ink, colors[background]) >= 4.5, `ink on ${background}`);
});

test("deep blue band (cream): on-cream colours, the pause button and the steel band stop meet AA", () => {
  for (const foreground of ["on-cream", "on-cream-accent", "on-cream-muted", "white"]) assert.ok(ratio(colors[foreground], colors.cream) >= 4.5, `${foreground} on cream`);
  assert.ok(ratio(colors.cream, colors["on-cream-accent"]) >= 4.5, "cream on on-cream-accent button");
  for (const foreground of ["white", "on-cream-muted"]) assert.ok(ratio(colors[foreground], colors.brass) >= 4.5, `${foreground} on brass (sky-deep band top stop)`);
  assert.ok(ratio(colors.white, colors.mist) >= 4.5, "white on mist (primary button in high contrast)");
});

test("UI parts meet 3:1: focus ring, field borders, WhatsApp button and its icon", () => {
  for (const background of pageSurfaces) {
    assert.ok(ratio(colors.focus, colors[background]) >= 3, `focus on ${background}`);
    assert.ok(ratio(colors.edge, colors[background]) >= 3, `edge on ${background}`);
  }
  assert.ok(ratio(colors["on-cream"], colors.cream) >= 3, "focus ring on cream");
  for (const background of ["ground", "wine-950", "cream"]) assert.ok(ratio(colors.whatsapp, colors[background]) >= 3, `whatsapp on ${background}`);
  assert.ok(ratio(colors["gold-light"], colors["navy-800"]) >= 3, "gold-light on navy-800");
  const floating = readFileSync("src/components/layout/floating-actions.module.css", "utf8");
  const block = floating.match(/\.whatsapp\s*\{([^}]+)\}/)[1];
  const background = block.match(/background:\s*var\(--color-([\w-]+)\)/)[1];
  const icon = block.match(/color:\s*var\(--color-([\w-]+)\)/)[1];
  assert.ok(ratio(colors[icon], colors[background]) >= 3, `${icon} icon on ${background}`);
});

// added 2026-12-01 (owner p2, /legal): black text on white and on the grey tab bar; the grey-200 line is decorative (under 3:1), so the bar fill differs from white.
test("/legal neutrals: black on ground and gray-50 at least 4.5:1", () => {
  assert.ok(ratio(colors.black, colors.ground) >= 4.5, "black on ground");
  assert.ok(ratio(colors.black, colors["gray-50"]) >= 4.5, "black on gray-50");
  assert.ok(ratio(colors["gray-200"], colors.ground) < 3, "gray-200 is a decorative line, never a sole boundary");
  assert.notEqual(colors["gray-50"], colors.ground, "the bar fill differs from the page");
});

test("every pair in tokens.json meets its threshold (4.5 text, 3 ui)", () => {
  assert.ok(tokens.pairs.length > 0);
  for (const [foreground, background, kind] of tokens.pairs) {
    assert.ok(colors[foreground] && colors[background], `${foreground} / ${background} exist`);
    assert.ok(ratio(colors[foreground], colors[background]) >= (kind === "ui" ? 3 : 4.5), `${foreground} on ${background}${kind ? " (ui)" : ""}`);
  }
});

test("high contrast mode raises text to the darkest blue, still AA on every page surface", () => {
  const high = css.match(/html\[data-contrast="high"\]\s*\{([^}]+)\}/)[1];
  const overrides = Object.fromEntries([...high.matchAll(/--color-([\w-]+):\s*(#[a-f0-9]{6})/gi)].map(([, name, value]) => [name, value.toLowerCase()]));
  assert.deepEqual(Object.keys(overrides).sort(), ["brass", "edge", "mist", "muted", "subtle"]);
  assert.deepEqual(overrides, tokens["colors-high-contrast"]);
  for (const value of Object.values(overrides)) {
    for (const background of [...pageSurfaces, "sky"]) assert.ok(ratio(value, colors[background]) >= 4.5, `${value} on ${background}`);
  }
});

test("heading gradient stops stay legible on the darkest and lightest page surfaces", () => {
  for (const name of ["heading-metal", "heading-soft"]) {
    const gradient = css.match(new RegExp(`--gradient-${name}:([^;]+);`))[1];
    const stops = [...gradient.matchAll(/--color-([\w-]+)/g)].map(([, key]) => colors[key]);
    assert.ok(stops.length >= 2);
    for (const stop of stops) for (const background of ["ground", "wine-800", "surface"]) assert.ok(ratio(stop, colors[background]) >= 4.5, `${name} ${stop} on ${background}`);
  }
});
