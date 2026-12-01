// Cubes foundation (site-cubes-spec §1, §3; owner 2026-11-30): white page, light-blue cubes set apart from it, fluid 24-48px radius, one gap.
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { TOKENS_PATH } from "./design-tokens.mjs"; // updated 2026-12-01: the internal tokens or their published copy

const css = readFileSync("src/app/globals.css", "utf8");
const tokens = JSON.parse(readFileSync(TOKENS_PATH, "utf8"));
const styles = readFileSync("src/lib/styles.ts", "utf8");
const blocks = readFileSync("src/components/sections/Blocks.tsx", "utf8");
const value = (name) => css.match(new RegExp(`${name}:\\s*([^;]+);`))[1].trim();
function luminance(hex) {
  const rgb = hex.slice(1).match(/../g).map((part) => parseInt(part, 16) / 255).map((c) => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
}
const ratio = (a, b) => { const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };

test("the page is plain white", () => {
  assert.equal(value("--color-ground"), "#ffffff");
  assert.equal(tokens.colors.ground, "#ffffff");
  assert.equal(value("--gradient-page"), "none");
});

test("a light-blue cube is set apart from the page: fill and shadow always, edge >= 3:1 on both when it is clickable", () => {
  const surface = tokens.colors[value("--cube-surface").match(/--color-([\w-]+)/)[1]];
  assert.equal(surface, "#e5f5f4");
  assert.notEqual(surface, tokens.colors.ground, "the cube fill differs from the page");
  assert.ok(ratio(surface, tokens.colors.ground) < 3, "the fill alone is ~1.12:1, so the shadow is required too");
  assert.equal(value("--cube-shadow"), "var(--shadow-card)");
  assert.match(styles, /export const cube = "[^"]*\bbg-\(--cube-surface\)[^"]*\bshadow-\(--cube-shadow\)/);
  assert.ok(ratio(tokens.colors.edge, tokens.colors.ground) >= 3, "edge on the page (clickable cube)");
  assert.ok(ratio(tokens.colors.edge, surface) >= 3, "edge on the cube (white fields and chips inside it)");
  for (const text of ["mist", "muted", "subtle", "gold-light", "teal", "brass", "danger"]) {
    assert.ok(ratio(tokens.colors[text], surface) >= 4.5, `${text} on the cube`);
  }
});

test("the cube radius is fluid from 24 to 48px (360 -> 1920)", () => {
  const m = value("--radius-card").match(/^clamp\(([0-9.]+)rem, calc\(([0-9.]+)rem \+ ([0-9.]+)vw\), ([0-9.]+)rem\)$/);
  assert.ok(m, "clamp(rem, calc(rem + vw), rem)");
  const [min, a, b, max] = m.slice(1).map(Number);
  const at = (width) => Math.min(max * 16, Math.max(min * 16, a * 16 + (b * width) / 100));
  assert.equal(min * 16, 24);
  assert.equal(max * 16, 48);
  assert.ok(Math.abs(at(360) - 24) < 0.5 && Math.abs(at(1920) - 48) < 0.5, "no jump at the ends of the range");
  assert.equal(value("--radius-inner"), "calc(var(--radius-card) - var(--cube-pad))");
});

test("cubes are one --space-s apart and Section is a cube by default", () => {
  assert.equal(value("--cube-gap"), "var(--space-s)");
  assert.match(styles, /export const cubeGap = "mb-\(--cube-gap\)"/);
  assert.match(blocks, /isBare = false/);
  assert.match(blocks, /className=\{cn\("relative isolate scroll-mt-24", container, cubeGap, className\)\}/);
  assert.match(blocks, /isBare \? undefined : cn\(cube, "p-\(--cube-pad-text\)"\)/);
});
