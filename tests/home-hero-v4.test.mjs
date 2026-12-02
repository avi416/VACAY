// Home hero (exact-match-delta §1, image H; §3 mobile, image M): the white cube around a full-screen rounded photo stage,
// the heading alone, the WhatsApp card (thumbnail + phone) as the one primary action, three pills with icons, one pause
// button, and the inverted corners from the tokens.
import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync, readFileSync } from "node:fs";
import { JSDOM } from "jsdom";

const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const heroCss = strip(readFileSync("src/components/sections/home-hero.module.css", "utf8"));
const headerCss = strip(readFileSync("src/components/layout/site-header.module.css", "utf8"));
const rule = (css, selector) => css.match(new RegExp(`(?:^|[}\\s,])${selector.replace(/[.()[\]]/g, "\\$&")}\\s*\\{([^}]*)\\}`))?.[1] ?? "";

const HTML = ".next/server/app/index.html";
const built = existsSync(HTML);
const home = () => new JSDOM(readFileSync(HTML, "utf8")).window.document;
const text = (el) => el.textContent.replace(/\s+/g, " ").trim();

test("built home: one h1, no sub-line, no WhatsApp link and no pills in the hero", { skip: !built && "run npm run build first" }, () => {
  const doc = home();
  assert.equal(doc.querySelectorAll("h1").length, 1);
  assert.deepEqual([...doc.querySelector("h1").children].map(text), ["מתכננים יחד את", "החופשה הבאה"], "owner: always two lines");
  assert.match(rule(heroCss, ".line"), /display:\s*block;\s*white-space:\s*nowrap/);
  const hero = doc.querySelector("h1").closest("section");
  const sub = doc.querySelector("h1").nextElementSibling;
  assert.equal(sub?.tagName, "P", "owner: the sub-line right under the heading");
  assert.equal(text(sub), "חופשות בעולם וקרוזים בהתאמה אישית");
  assert.equal(hero.querySelectorAll("p").length, 1);
  assert.equal(hero.querySelector('a[href^="https://wa.me/"], a[href^="tel:"]'), null, "owner 2026-11-30: no WhatsApp card or phone");
  assert.doesNotMatch(hero.innerHTML, /class="[^"]*\b(primary|pill)\b/, "no primary button, no pills");
});

test("built home: the cut holds exactly two world cards, each one link with a logo, a title, a visual pill and a photo", { skip: !built && "run npm run build first" }, () => {
  const hero = home().querySelector("h1").closest("section");
  const links = [...hero.querySelectorAll("a")];
  // updated 2026-12-01: owner - the vacations card reads "חופשות בארץ ובעולם".
  assert.deepEqual(links.map((a) => [a.getAttribute("href"), [...a.querySelectorAll("span span")].map(text)]), [["/vacations", ["חופשות בארץ ובעולם", "לכל היעדים"]], ["/cruises", ["עולם הקרוזים", "לכל ההפלגות"]]]);
  for (const a of links) {
    const [logo, photo] = a.querySelectorAll("img");
    assert.match(logo.getAttribute("src"), /logo-(vacay|cruises)-v2\.png/);
    assert.equal(logo.getAttribute("alt"), "", "the title names the link");
    assert.equal(photo.getAttribute("alt"), "");
    assert.equal(a.querySelectorAll("a, button").length, 0, "the pill is visual, one link per card");
  }
  assert.match(heroCss, /\.worlds \{ grid-template-columns: 1fr 1fr; \}/, "two portrait cards side by side in the cut");
  assert.match(rule(heroCss, ".cut"), /position:\s*absolute;\s*inset-block-start:\s*calc\(100% \+/, "below 52em the cards sit under the photo, not on it");
  assert.match(rule(heroCss, ".logo"), /inline-size:\s*64%/, "owner: the logo ~60% of the card");
  assert.match(rule(heroCss, ".panel"), /box-shadow:\s*inset 0 0 0 max\(1px, calc\(0\.1 \* var\(--u\)\)\) var\(--color-edge\)/, "owner: a thin turquoise frame");
  assert.match(rule(heroCss, ".photo"), /position:\s*absolute;[^}]*inset:\s*0;[^}]*object-fit:\s*cover/, "owner: the photo fills the card");
  assert.match(heroCss, /\.world::after \{\s*background: linear-gradient\(to bottom,\s*color-mix\(in srgb, var\(--color-ground\) 92%, transparent\) 0%,\s*color-mix\(in srgb, var\(--color-ground\) 85%/, "owner: the logo on top, on a light fade");
  // updated 2026-12-02 (client update): the almost invisible --tile-scrim over the bottom half, the title with its own shadow.
  assert.match(rule(heroCss, ".world::before"), /inset-block-start:\s*50%;\s*background:\s*var\(--tile-scrim\)/, "client: a soft fade at the bottom only");
  assert.match(rule(heroCss, ".world .title"), /text-shadow:\s*var\(--tile-text-shadow\)/);
  assert.match(rule(heroCss, ".logo"), /margin-block-end:\s*auto/);
  assert.doesNotMatch(rule(heroCss, ".logo"), /background/);
  assert.match(heroCss, /padding-block: var\(--hero-pad\) 0;/, "the cards reach the hero's bottom line");
  assert.match(rule(heroCss, ".toggle"), /background:\s*transparent/, "owner: the pause sign only, no white disc");
  assert.match(rule(heroCss, ".world:focus-visible"), /outline:\s*2px solid/);
});

test("built home: no arrows, no dots; the server render (reduced motion) has no pause button and no swap", { skip: !built && "run npm run build first" }, () => {
  const hero = home().querySelector("h1").closest("section");
  assert.equal(hero.querySelector("button[aria-pressed]"), null);
  assert.equal(hero.querySelector('button[aria-label="התמונה הקודמת"], button[aria-label="התמונה הבאה"]'), null);
  assert.equal(hero.querySelector("button"), null, "no control before the client knows the motion setting");
  const first = hero.querySelector("img");
  assert.ok(first.getAttribute("width") && first.getAttribute("height"));
  assert.equal(first.getAttribute("fetchpriority"), "high");
});

test("full screen: min-block-size from svh, never past the photo cap", () => {
  assert.match(rule(heroCss, ".hero"), /min-block-size:\s*100svh/);
  assert.match(rule(heroCss, ".stage"), /min-block-size:\s*min\(calc\(100svh - 2 \* var\(--hero-gap\) - 2 \* var\(--hero-pad\)\), var\(--frame-max-h\)\)/);
  assert.doesNotMatch(rule(heroCss, ".stage"), /(^|[;\s])block-size:/, "a minimum, never a fixed height (zoom grows the hero)");
  assert.match(rule(heroCss, ".cube"), /max-inline-size:\s*calc\(var\(--frame-max-w\) \+ 2 \* var\(--hero-pad\)\)/);
  const source = readFileSync("src/components/sections/HomeHero.tsx", "utf8");
  assert.match(source, /"--frame-max-w": `\$\{frameWidth\(heroPhotos\)\}px`/);
  assert.match(source, /"--frame-max-h": `\$\{frameHeight\(heroPhotos\)\}px`/);
});

test("the heading size is local to the hero: hero-v4's clamp below 52em, rem + the hero unit from 52em (zoom grows it)", () => {
  const value = rule(heroCss, ".hero").match(/--text-hero-fit:\s*([^;]+);/)?.[1];
  assert.equal(value, "clamp(2.25rem, min(calc(1.5rem + 3.2vw), calc(1rem + 6svh)), 5.5rem)");
  assert.match(heroCss, /--text-hero-fit:\s*calc\(1rem \+ 5\.3 \* var\(--u\)\);/, "owner: larger on desktop");
  assert.match(rule(heroCss, ".headline"), /font-size:\s*var\(--text-hero-fit\)/);
  assert.doesNotMatch(readFileSync("src/app/globals.css", "utf8"), /--text-hero-fit/);
});

test("D9: from 52em every hero and header size is a multiple of one unit, the same in both files, no clamp", () => {
  const unit = (css, name) => css.match(new RegExp(`${name}:\\s*calc\\(([0-9.]+) \\* var\\(--u\\)\\)`))?.[1];
  for (const css of [heroCss, headerCss]) {
    assert.match(css, /--u:\s*min\(1cqw, 1\.6svh\);/);
    const scaled = [...css.matchAll(/@container [\w-]+ \(min-width: 52em\) \{([\s\S]*?)\n\}/g)].map((m) => m[1]).join("");
    assert.doesNotMatch(scaled, /clamp\(/, "no clamp between 1280 and 1920");
    for (const name of ["--hero-pad", "--hero-outer", "--hero-inner"]) assert.ok(unit(css, name), name);
  }
  for (const name of ["--hero-pad", "--hero-outer", "--hero-inner"]) assert.equal(unit(heroCss, name), unit(headerCss, name), `${name}: the tab matches the cube`);
  assert.match(heroCss, /--cut-w:\s*calc\(36 \* var\(--w\)\)/, "owner: ~36% of the hero's width");
  assert.match(heroCss, /--card-h:\s*calc\(39 \* var\(--h\)\)/, "owner: the cut ~40% of the hero's height");
});

test("the cube and the cuts use the hero-v4 padding and radii, never fixed px, with one direction variable", () => {
  for (const [css, scope, corners] of [[heroCss, ".hero", ".cut::before, .cut::after"], [headerCss, ".bar", ".bar[data-home] .tab::before, .bar[data-home] .tab::after"]]) {
    const vars = rule(css, scope);
    assert.match(vars, /--hero-pad:\s*var\(--cube-pad, var\(--space-2xs\)\)/);
    assert.match(vars, /--hero-outer:\s*var\(--radius-card\)/);
    assert.match(vars, /--hero-inner:\s*calc\(var\(--hero-outer\) - var\(--hero-pad\)\)/);
    assert.match(vars, /--hero-cut:\s*var\(--color-ground, var\(--color-surface\)\)/, "the page colour");
    const body = rule(css, corners);
    assert.match(body, /inline-size:\s*var\(--hero-inner\);\s*block-size:\s*var\(--hero-inner\)/);
    assert.match(body, /radial-gradient\(circle at var\(--cx-(start|end)\) (0|100)%, transparent calc\(var\(--hero-inner\) - 0\.5px\), var\(--hero-cut\) var\(--hero-inner\)\)/);
    assert.match(css, /:global\(\[dir="ltr"\]\) \.\w+ \{ --cx-(start|end): (0|100)%; \}/);
    assert.match(css, /\.\w+:dir\(ltr\) \{ --cx-(start|end): (0|100)%; \}/);
  }
  for (const body of [rule(heroCss, ".cut"), rule(headerCss, ".tab")]) assert.doesNotMatch(body.replace(/0\.5px/g, ""), /\d+px/);
  assert.match(rule(headerCss, ".bar[data-home] .tab"), /border-end-end-radius:\s*var\(--hero-inner\)/);
  assert.match(rule(heroCss, ".cube"), /border-radius:\s*var\(--hero-outer\)/);
  assert.match(rule(heroCss, ".cube"), /box-shadow:\s*none/, "owner: no shadow between the hero and the page");
  assert.match(rule(heroCss, ".cube"), /border:\s*0/);
  assert.match(heroCss, /border-start-start-radius: 0; border-end-end-radius: 0;/, "no photo arc under the tab or the cut");
});

test("the scrim: 75% under the heading from 52em, 72% below (small text on it); layers leave a slot for the thread", () => {
  const vars = rule(heroCss, ".hero");
  assert.match(vars, /--scrim:\s*72%/);
  assert.match(heroCss, /\.copy \{ --scrim: 75%; \}/);
  assert.deepEqual(["media", "scrim", "thread", "content"].map((name) => Number(vars.match(new RegExp(`--layer-${name}:\\s*(\\d+)`))?.[1])), [0, 1, 2, 3]);
  assert.match(rule(heroCss, ".copy::before"), /z-index:\s*var\(--layer-scrim\)/);
  assert.match(rule(heroCss, ".copy::before"), /color-mix\(in srgb, var\(--color-cream\) var\(--scrim\), transparent\) calc\(100% - var\(--space-3xl\)\)/);
});

test("home and /vacations: no scrim over the photo, the white text carries a soft shadow; /contact keeps it (owner 2026-11-30)", () => {
  assert.match(readFileSync("src/components/sections/HomeHero.tsx", "utf8"), /styles\.bright/);
  assert.match(readFileSync("src/components/sections/VacationsHero.tsx", "utf8"), /home\.bright/);
  assert.doesNotMatch(readFileSync("src/components/sections/ContactHero.tsx", "utf8"), /\.bright/);
  const soft = rule(heroCss, ".bright .copy");
  assert.ok(Number(soft.match(/--soft:\s*(\d+)%/)?.[1]) <= 45, "owner: very soft, never past 0.45");
  assert.match(rule(heroCss, ".bright .copy::before"), /radial-gradient\(closest-side,[^;]*transparent 100%\)/, "fades to 0 at its edge");
  assert.match(rule(heroCss, ".bright .headline, .bright .sub"), /text-shadow:\s*0 1px 2px rgb\(0 0 0 \/ 0\.35\), 0 2px 16px rgb\(0 0 0 \/ 0\.25\)/);
});
