// D9 fluid system: TC-E1-801..812 (qa/test-cases-E1.md §10). Source scans plus token arithmetic.
import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { TOKENS_PATH } from "./design-tokens.mjs"; // updated 2026-12-01: the internal tokens or their published copy

const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
  entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name).replaceAll("\\", "/")]);
const files = walk("src").filter((file) => !file.startsWith("src/content/"));
const read = (file) => readFileSync(file, "utf8");
const cssFiles = files.filter((file) => file.endsWith(".css"));
const codeFiles = files.filter((file) => /\.tsx?$/.test(file));
const GLOBALS = "src/app/globals.css";
const globals = read(GLOBALS);
const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");

/** Every line matching `pattern` in the given files, as "file:line: text". */
function hits(list, pattern, keep = () => true) {
  return list.flatMap((file) => read(file).split("\n").map((line, index) => [file, index + 1, line]))
    .filter(([, , line]) => pattern.test(line) && keep(line))
    .map(([file, n, line]) => `${file}:${n}: ${line.trim()}`);
}

/** @media blocks with their prelude and body (brace matched). */
function mediaBlocks(css) {
  const blocks = [];
  const source = stripComments(css);
  for (const match of source.matchAll(/@media([^{]*)\{/g)) {
    let depth = 1, i = match.index + match[0].length;
    while (depth && i < source.length) { if (source[i] === "{") depth++; else if (source[i] === "}") depth--; i++; }
    blocks.push({ prelude: match[1].trim(), body: source.slice(match.index + match[0].length, i - 1) });
  }
  return blocks;
}

// Fluid tokens defined in globals.css (custom properties of the size families).
const SIZE_TOKEN = /^--(text-[a-z0-9]+|space-[a-z0-9]+|radius-[a-z]+|page-gutter|logo-[a-z-]+|header-block|button-pad-[a-z-]+|container-[a-z]+)$/;
const tokens = Object.fromEntries([...stripComments(globals).matchAll(/(--[\w-]+):\s*([^;]+);/g)]
  .filter(([, name]) => SIZE_TOKEN.test(name)).map(([, name, value]) => [name, value.trim()]));
// Shape and container cap (design-spec); --radius-inner is derived from two fluid tokens (site-cubes-spec §3).
const NON_FLUID = { "--radius-button": "9999px", "--container-page": "120rem", "--radius-inner": "calc(var(--radius-card) - var(--cube-pad))" };
// Documented exception (design-spec v2.1 Header): the raster header logo is px+vw so text zoom does not grow it.
const PX_VW = { "--logo-header": "clamp(33px, calc(30.4615px + 0.7051vw), 44px)" };
const CLAMP = /^clamp\(\s*([0-9.]+)rem\s*,\s*calc\(\s*(-?[0-9.]+)rem\s*\+\s*([0-9.]+)vw\s*\)\s*,\s*([0-9.]+)rem\s*\)$/;
const parse = (name) => {
  const m = tokens[name].match(CLAMP);
  assert.ok(m, `${name} is not clamp(rem, calc(rem + vw), rem): ${tokens[name]}`);
  const [min, a, b, max] = m.slice(1).map(Number);
  return { min, a, b, max, at: (width, root = 16) => Math.min(max * root, Math.max(min * root, a * root + (b * width) / 100)) };
};

test("TC-E1-801: no px font sizes; every font-size is a text token or relative", () => {
  assert.deepEqual(hits(cssFiles, /font-size:\s*[0-9.]+px|\bfont:[^;]*\d+px/), []);
  const allowed = /^(var\(--text-[a-z0-9]+\)|inherit|100%|[0-9.]+em)$/;
  const HERO_FIT = (file, value) => file === "src/components/sections/home-hero.module.css" && value === "var(--text-hero-fit)"; // hero-v4 §6, local token
  // updated 2026-12-01: owner - tile text scales with the card: clamp(text token, N cqi, text token), the card is the container.
  // updated 2026-12-01: owner - the /contact quick-topic chips (one row) scale the same way, the pills section is the container.
  // updated 2026-12-01: the admin header title and bottom-bar labels (phones) scale the same way, in named containers.
  const TILE_CQI = (file, value) => ["src/components/ui/tile-card.module.css", "src/app/contact/contact.module.css", "src/components/admin/admin.module.css"].includes(file) && /^clamp\(var\(--text-[a-z0-9]+\), [0-9.]+cqi, var\(--text-[a-z0-9]+\)\)$/.test(value);
  const bad = cssFiles.flatMap((file) => [...stripComments(read(file)).matchAll(/font-size:\s*([^;}!]+)/g)]
    .map(([, value]) => value.trim())
    .filter((value) => !allowed.test(value) && !(file === GLOBALS && value === "112.5%") && !HERO_FIT(file, value) && !TILE_CQI(file, value))
    .filter((value) => !(file === "src/components/layout/site-header.module.css" && value === "1rem")) // header container: em = user text size (spec v2.1)
    .filter((value) => !(/^src\/components\/sections\/(page|home)-hero\.module\.css$/.test(file) && value === "1rem")) // hero containers, same rule (spec v2.2 S1/S5)
    .filter((value) => !(file === "src/components/ui/trip-dialog.module.css" && value === "1rem")) // dialog-bar container, same rule (spec v2.5 Q1)
    .map((value) => `${file}: font-size: ${value}`));
  assert.deepEqual(bad, []);
  assert.deepEqual(hits(codeFiles, /fontSize:\s*[0-9]/), []);
});

// Natural maximums of the logos (design-spec Brand): the only px allowed in arbitrary classes, besides 1-2px lines.
const PX_CAPS = new Set(["max-h-[112px]", "max-h-[175px]", "max-w-[465px]", "max-w-[640px]"]);

test("TC-E1-802: no arbitrary px classes and no fixed Tailwind text sizes", () => {
  const arbitrary = codeFiles.flatMap((file) => [...read(file).matchAll(/[\w:-]*\[[0-9.]+px\]/g)]
    .map(([cls]) => cls).filter((cls) => !PX_CAPS.has(cls.replace(/^[a-z]+:/, "")) && !/\[[12]px\]$/.test(cls))
    .map((cls) => `${file}: ${cls}`));
  assert.deepEqual(arbitrary, []);
  assert.deepEqual(hits(codeFiles, /text-\[[^\]]*(px|rem|em|vw|clamp|max|min)[^\]]*\]|\btext-(xs|sm|base|lg|[2-9]?xl)\b/), []);
});

test("TC-E1-803: every size token is clamp(rem, calc(rem + vw), rem) with min <= max", () => {
  assert.ok(Object.keys(tokens).length >= 30, "the fluid tokens are defined in globals.css");
  for (const [name, value] of Object.entries(tokens)) {
    if (name in NON_FLUID) { assert.equal(value, NON_FLUID[name], name); continue; }
    if (name in PX_VW) { assert.equal(value, PX_VW[name], name); continue; }
    const { min, max, b } = parse(name);
    assert.ok(min <= max && b > 0, `${name}: ${value}`);
  }
});

test("TC-E1-804: the type scale is continuous, ordered, and body text stays >= 16px", () => {
  const steps = ["body", "lead", "h3", "h2", "h1"].map((step) => parse(`--text-${step}`));
  const widths = [...Array.from({ length: 41 }, (_, i) => 320 + i * 40), 767, 768, 769].sort((x, y) => x - y);
  for (const name of Object.keys(tokens).filter((n) => n.startsWith("--text-"))) {
    const t = parse(name);
    assert.ok(t.max <= 2.5 * t.min, `${name}: max <= 2.5 x min (WCAG 1.4.4)`);
    assert.ok(Math.abs(t.at(320) - t.at(360)) < 0.01, `${name} saturates at the minimum below 360px`); // 4-digit rounding
    assert.ok(Math.abs(t.at(360) - t.min * 16) < 0.1 && Math.abs(t.at(1920) - t.max * 16) < 0.1, `${name} spans 360-1920`);
    widths.reduce((previous, width) => { const v = t.at(width); assert.ok(v >= previous, `${name} grows with the width at ${width}`); return v; }, 0);
  }
  for (const width of widths) {
    const values = steps.map((t) => t.at(width));
    assert.ok(values[0] >= 16, `body >= 16px at ${width}`);
    values.reduce((smaller, value, i) => { assert.ok(value >= smaller, `scale order at ${width} (step ${i})`); return value; });
  }
  const bodyLine = Number(globals.match(/--text-body--line-height:\s*([0-9.]+)/)[1]);
  assert.ok(bodyLine >= 1.5 && bodyLine <= 1.7);
});

test("TC-E1-805: no root font-size step inside a media query", () => {
  assert.deepEqual(hits(files, /93\.75%/), []);
  for (const file of cssFiles) {
    for (const { prelude, body } of mediaBlocks(read(file))) {
      assert.doesNotMatch(body, /(^|[\s,}])(html|:root|body)\b[^{]*\{[^}]*font-size/, `${file} @media ${prelude}`);
    }
  }
  assert.match(globals, /html\[data-text="large"\]\s*\{\s*font-size:\s*112\.5%/);
});

test("TC-E1-806: grid tracks are content-driven, never fixed px", () => {
  const cssTracks = cssFiles.flatMap((file) => [...stripComments(read(file)).matchAll(/grid-template-columns:\s*([^;}]+)/g)]
    .filter(([, value]) => /\d+px/.test(value)).map(([, value]) => `${file}: ${value}`));
  const twTracks = codeFiles.flatMap((file) => [...read(file).matchAll(/grid-cols-\[[^\]]*\]/g)]
    .filter(([cls]) => /\d+px/.test(cls)).map(([cls]) => `${file}: ${cls}`));
  assert.deepEqual([...cssTracks, ...twTracks], []);
  // A fixed column count is a structure switch: one column, or behind the md/xl breakpoint.
  assert.deepEqual(hits(codeFiles, /(^|[\s"'`])grid-cols-([2-9]|1\d)\b/), []);
});

const STRUCTURE = /^(display|grid-template-columns|flex-direction|order|position|inset[\w-]*|visibility|align-items|justify-content|text-align)$/;
test("TC-E1-807: width breakpoints are only 48rem and 80rem, and they change structure only", () => {
  for (const file of cssFiles) {
    for (const { prelude, body } of mediaBlocks(read(file))) {
      const widths = [...prelude.matchAll(/(min|max)-width:\s*([^)]+)/g)].map(([, , value]) => value.trim());
      if (!widths.length) continue;
      for (const value of widths) assert.ok(["48rem", "80rem"].includes(value), `${file} @media ${prelude}`);
      if (/height/.test(prelude)) continue; // combined height query: only reflows columns (checked by 806)
      for (const [, prop] of body.matchAll(/([\w-]+)\s*:(?![^{]*\{)/g)) assert.match(prop, STRUCTURE, `${file} @media ${prelude}: ${prop}`);
    }
  }
  const variants = codeFiles.flatMap((file) => [...read(file).matchAll(/(?<![\w-])((?:max-|min-)?(?:sm|md|lg|xl|2xl|\[[^\]]+\])):([\w[\]().,%/-]+)/g)]
    .map(([, variant, cls]) => ({ file, variant, cls })));
  for (const { file, variant, cls } of variants) {
    assert.ok(["md", "xl"].includes(variant), `${file}: ${variant}:${cls}`);
    assert.match(cls, /^(grid-cols-|flex$|hidden$|block$|grid$|inline-flex$|flex-(row|col)|items-|justify-|text-(start|center)$)/, `${file}: ${variant}:${cls}`);
  }
});

test("TC-E1-808: no px layout widths and no bare vw outside the token definitions", () => {
  const layoutPx = /(^|[^-\w])(width|inline-size|min-width|max-width|max-inline-size|height|block-size|min-height|max-height):\s*[0-9.]+px/;
  const allowedPx = (line) => /:\s*(44px|[12]px)\s*[;}]/.test(line);
  // Named exception (design-spec v2.5 Q4): the about-card limit is the panorama's natural height × 4 (94 × 4), so it is px.
  const PANORAMA_LIMIT = "@container about-card (max-width: 376px) {";
  assert.deepEqual(hits(cssFiles, layoutPx, (line) => !allowedPx(line) && line.trim() !== PANORAMA_LIMIT), []);
  assert.deepEqual(hits(codeFiles, /\bw-\[[0-9.]+px\]/), []);
  // Only the value of a next/image `sizes=` attribute is exempt (U5a-1): it picks a file, it is not CSS.
  const withoutSizes = (line) => line.replace(/\bsizes=(?:"[^"]*"|\{`[^`]*`\}|\{"[^"]*"\})/g, "");
  const outsideSizes = (pattern) => (line) => pattern.test(withoutSizes(line));
  assert.ok(outsideSizes(/100vw/)('<img sizes="100vw" style={{ width: "100vw" }} />'));
  assert.ok(!outsideSizes(/100vw/)('<img sizes="(min-width: 488px) 448px, 100vw" />'));
  assert.deepEqual(hits(files, /100vw/, outsideSizes(/100vw/)), []);
  const vw = /(?<![\w-])[0-9.]+vw\b/;
  // Named exception (exact-match-delta §1, was hero-v4 §6): the home hero's local --text-hero-fit, min(rem + vw, rem + svh).
  const heroFit = (line) => line.trim() === "--text-hero-fit: clamp(2.25rem, min(calc(1.5rem + 3.2vw), calc(1rem + 6svh)), 5.5rem);";
  assert.deepEqual(hits(files.filter((file) => file !== GLOBALS), vw, (line) => outsideSizes(vw)(line) && !heroFit(line)), []);
  assert.deepEqual(hits([GLOBALS], vw, (line) => !/^\s*--[\w-]+:\s*clamp\([^;]*calc\([^)]*rem \+ [0-9.]+vw\)/.test(line)
    && !Object.entries(PX_VW).some(([name, value]) => line.trim().startsWith(`${name}: ${value};`))), []);
});

test("TC-E1-809: every touch target keeps the 44px floor", () => {
  const buttons = stripComments(read("src/components/ui/button.module.css"));
  const rule = (css, selector) => css.match(new RegExp(`${selector.replace(".", "\\.")}\\s*\\{([^}]*)\\}`))?.[1] ?? "";
  const floor = (value) => /^44px$/.test(value) || /^max\(44px,/.test(value) || (/^([0-9.]+)rem$/.test(value) && parseFloat(value) >= 2.75);
  const check = (css, selector, props) => {
    const body = rule(css, selector);
    for (const prop of props) {
      const value = body.match(new RegExp(`(?:^|;|\\s)${prop}:\\s*([^;]+)`))?.[1]?.trim();
      assert.ok(value && floor(value), `${selector} ${prop}: ${value}`);
    }
  };
  check(buttons, ".button", ["min-height"]);
  check(buttons, ".iconOnly", ["min-inline-size", "min-block-size"]);
  check(buttons, ".field", ["min-height"]);
  check(stripComments(read("src/components/layout/floating-actions.module.css")), ".option", ["min-height"]);
  assert.ok(parse("--header-block").min >= 2.75, "the header strip holds a 44px target");
  for (const file of ["src/components/layout/SiteHeader.tsx", "src/components/layout/SiteFooter.tsx"]) {
    for (const [, cls] of read(file).matchAll(/<(?:Link|a)\b[^>]*className="([^"]*)"/g)) assert.match(cls, /\bmin-h-11\b/, `${file}: ${cls}`);
  }
});

test("TC-E1-810: logo tokens stay within the natural size and above the minimum width", () => {
  // Logo v2 files (2026-11-30): 2x the largest rendered size, trimmed.
  const vacay = { ratio: 465 / 112, natural: 465, minWidth: 96 };
  const cruises = { ratio: 640 / 175, natural: 640, minWidth: 140 };
  const [headerMin, headerMax] = tokens["--logo-header"].match(/^clamp\(([0-9.]+)px,.*,\s*([0-9.]+)px\)$/).slice(1).map(Number);
  const footer = parse("--logo-footer");
  for (const [name, min, max] of [["--logo-header", headerMin, headerMax], ["--logo-footer", footer.min * 16, footer.max * 16]]) {
    assert.ok(max * vacay.ratio <= vacay.natural && min * vacay.ratio >= vacay.minWidth - 0.5, name);
  }
  for (const [name, logo] of [["--logo-hero", vacay], ["--logo-hero-cruises", cruises]]) {
    const { min, max } = parse(name);
    assert.ok(max * 16 <= logo.natural && min * 16 >= logo.minWidth, name);
  }
  for (const file of ["src/components/layout/SiteHeader.tsx", "src/components/layout/SiteFooter.tsx"]) {
    assert.match(read(file), /logo-vacay-v2\.png"[^>]*className="[^"]*max-h-\[112px\]/, `${file}: the logo is capped at its natural height`);
  }
});

test("TC-E1-811: globals.css carries exactly the fluid tokens of tokens.json", () => {
  const spec = JSON.parse(readFileSync(TOKENS_PATH, "utf8"));
  const expected = {};
  for (const [step, value] of Object.entries(spec.typography.steps)) expected[`--text-${step}`] = value.size;
  for (const [name, value] of Object.entries(spec.spacing)) if (typeof value === "object") expected[`--${name}`] = value.value;
  for (const [name, value] of Object.entries(spec.radii)) expected[`--radius-${name}`] = typeof value === "object" ? value.value : value;
  // Rule entries, not CSS tokens, by name (U3c-L3): header-container (a declaration and tiers), halo (where and padding).
  const RULES = ["header-container", "halo"];
  for (const [name, value] of Object.entries(spec.components)) {
    if (typeof value !== "object") continue;
    if (RULES.includes(name)) continue;
    assert.ok("value" in value, `components.${name} has no value and is not a documented rule entry`);
    expected[`--${name}`] = value.value;
  }
  expected["--container-page"] = spec.spacing["container-max"];
  delete expected["--radius-field"]; // same pill as the button; no separate token in CSS
  assert.deepEqual(tokens, expected);
  assert.match(globals, /--text-\*:\s*initial/, "Tailwind's default text scale is reset");
});

const builtCss = existsSync(".next/static") ? walk(".next/static").filter((file) => file.endsWith(".css")) : [];
test("TC-E1-812: the built CSS has no px font size, no 100vw and no root font-size step in a media query",
  { skip: builtCss.length ? false : "no build in .next/static: run npm run build first" }, () => {
  const bad = builtCss.flatMap((file) => {
    const css = read(file);
    const found = [...css.matchAll(/font-size:\s*-?[0-9.]+px|100vw/g)].map(([match]) => `${file}: ${match}`);
    for (const { prelude, body } of mediaBlocks(css)) {
      if (/(^|[\s,;{}])(html|:root)\b[^{]*\{[^}]*font-size/.test(body)) found.push(`${file}: @media ${prelude} sets the root font-size`);
    }
    return found;
  });
  assert.deepEqual(bad, []);
});
