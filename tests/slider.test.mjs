// HeroSlider (U5b, hero-v3 iteration 2: automatic cross-fade with one pause/play button, WCAG 2.2.2). TC-E1-302, 304, 305
// (static part). Behaviour in a browser (timing, hidden tab, reduced motion live switch): MANUAL/HUMAN.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { JSDOM } from "jsdom";
import createLoader from "./load-source.cjs";

const FILE = "src/components/ui/HeroSlider.tsx";
const CSS = "src/components/ui/hero-slider.module.css";
const slides = [
  { src: "/images/hero/home-maldives-villas.webp", alt: "בקתות מים על כלונסאות בלגונה טורקיזית באיים המלדיביים", width: 1920, height: 1440 },
  { src: "/images/hero/home-cruise-sunset.webp", alt: "", width: 1920, height: 1279 },
  { src: "/images/hero/home-maldives-beach.webp", alt: "", width: 1920, height: 1078 },
  { src: "/images/hero/home-lofoten.webp", alt: "", width: 1920, height: 1280 },
  { src: "/images/hero/home-santorini.webp", alt: "", width: 1920, height: 1330 },
];

test("TC-E1-302: the slider files exist", () => {
  assert.ok(existsSync(FILE) && existsSync(CSS));
});

const slider = () => createLoader()(FILE);
/** A static render uses the server snapshot of useSyncExternalStore, which assumes reduced motion. */
const render = () => new JSDOM(renderToStaticMarkup(createElement(slider().HeroSlider, { slides }))).window.document;

test("TC-E1-302: five stacked slides; only the first has a meaningful alt, loads eagerly with high priority and a size", () => {
  const imgs = [...render().querySelectorAll("img")];
  assert.equal(imgs.length, 5);
  assert.deepEqual(imgs.map((img) => img.getAttribute("alt")), slides.map((s) => s.alt));
  assert.deepEqual(imgs.map((img) => img.getAttribute("loading")), ["eager", "lazy", "lazy", "lazy", "lazy"]);
  assert.equal(imgs.filter((img) => img.getAttribute("fetchpriority") === "high").length, 1);
  assert.equal(imgs[0].getAttribute("fetchpriority"), "high");
  for (const img of imgs) assert.ok(img.getAttribute("width") && img.getAttribute("height"), "explicit size on every slide");
});

test("iteration 2: no arrows, no dots, no live announcements", () => {
  const doc = render();
  assert.equal(doc.querySelector("button[aria-pressed]"), null, "no dots");
  assert.equal(doc.querySelector('button[aria-label="התמונה הקודמת"], button[aria-label="התמונה הבאה"]'), null, "no arrows");
  assert.equal(doc.querySelector("[aria-live]"), null, "slide changes are not announced");
  const source = readFileSync(FILE, "utf8");
  assert.doesNotMatch(source, /ArrowLeft|ArrowRight|aria-live|aria-pressed/);
});

test("WCAG 2.2.2: one 44px pause/play button with a Hebrew label that flips; autoplay every 6s, skipped while hidden", () => {
  const source = readFileSync(FILE, "utf8");
  assert.match(source, /<button\s+type="button"/);
  assert.equal((source.match(/<button\b/g) ?? []).length, 1, "exactly one button");
  assert.match(source, /isPaused \? "הפעלת החלפת התמונות" : "עצירת החלפת התמונות"/);
  assert.equal(slider().SLIDE_INTERVAL_MS, 6000);
  assert.match(source, /setInterval\([\s\S]*?if \(!document\.hidden\)[\s\S]*?SLIDE_INTERVAL_MS\)/);
  assert.match(source, /return \(\) => clearInterval\(id\)/);
  const css = readFileSync(CSS, "utf8");
  assert.match(css, /\.toggle\s*\{[^}]*min-inline-size:\s*44px;[^}]*min-block-size:\s*44px/);
});

test("reduced motion: no button, no autoplay, the first slide only (the server snapshot assumes reduced motion)", () => {
  const source = readFileSync(FILE, "utf8");
  assert.match(source, /useSyncExternalStore\(subscribeMotion, motionReduced, \(\) => true\)/);
  assert.match(source, /const isPlaying = count > 1 && !isReduced && !isPaused/);
  assert.match(source, /const shown = isReduced \? 0 : index/);
  assert.match(source, /prefers-reduced-motion: reduce/);
  assert.match(source, /dataset\.motion === "reduce"/);
  // Server render (= reduced): first slide active, no control.
  const doc = render();
  assert.equal(doc.querySelector("button"), null);
  assert.deepEqual([...doc.querySelectorAll("[data-active]")].map((el) => el.getAttribute("data-active")), ["true", "false", "false", "false", "false"]);
});

test("hero-v3 §1 / F13: the layer is capped at the narrowest source x 1.05, never more", () => {
  const { frameWidth, stepSlide } = slider();
  assert.equal(frameWidth(slides), 2016); // 1920 x 1.05
  assert.equal(frameWidth([...slides, { src: "/x.webp", alt: "", width: 800, height: 450 }]), 840);
  const doc = render();
  assert.match(doc.querySelector("section").getAttribute("style"), /max-inline-size:\s*2016px/);
  for (const img of doc.querySelectorAll("img")) assert.equal(img.getAttribute("sizes"), "(min-width: 52em) min(100vw, 2016px), 100vw");
  assert.equal(stepSlide(2, 1, 3), 0);
  assert.equal(stepSlide(0, 1, 0), 0);
});

test("TC-E1-305: the change is an opacity cross-fade from the motion tokens (ease-out in), removed under reduced motion", () => {
  const css = readFileSync(CSS, "utf8");
  assert.match(css, /transition:\s*opacity var\(--duration-state\)/);
  assert.match(css, /\.slide\[data-active="true"\]\s*\{[^}]*transition-timing-function:\s*var\(--ease-out\)/);
  assert.match(css, /html\[data-motion="reduce"\]\)\s*\.slide\s*\{\s*transition:\s*none/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)\s*\{\s*\.slide\s*\{\s*transition:\s*none/);
  assert.doesNotMatch(css, /transition:[^;]*(width|height|left|right|margin|transform)/);
  assert.doesNotMatch(css, /scale\(/, "nothing scales a slide up (IMG-1)");
});

test("hero-v4: slides stacked in a clipped navy frame that fills the hero stage on the media layer", () => {
  const css = readFileSync(CSS, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const body = (selector) => css.match(new RegExp(`\\n\\s*\\.${selector}\\s*\\{([^}]*)\\}`))[1];
  const frame = body("frame");
  assert.match(frame, /block-size:\s*100%/);
  assert.match(frame, /overflow:\s*clip/);
  assert.match(frame, /background:\s*var\(--color-navy-900\)/);
  assert.match(body("slider"), /position:\s*absolute;\s*z-index:\s*var\(--layer-media, 0\);\s*inset:\s*0/);
  assert.doesNotMatch(css, /max-inline-size:\s*\d+px/, "the px cap comes inline from frameWidth(), not a px rule");
  assert.match(body("slide"), /position:\s*absolute;\s*inset:\s*0/);
  assert.match(body("image"), /inline-size:\s*100%;\s*block-size:\s*100%;\s*object-fit:\s*cover/);
  // hero-v4 §5: the dark pill on the photo is gone; the button is a white circle with a gold-light icon.
  assert.doesNotMatch(css, /\.controls/);
  const toggle = body("toggle");
  assert.match(toggle, /background:\s*var\(--color-surface\)/);
  assert.match(toggle, /color:\s*var\(--color-gold-light\)/);
  assert.match(toggle, /border-radius:\s*var\(--radius-button\)/);
});

test("hero-v4 §5: the children (the CTA) render in the dock after the slider, where the pause button joins them", () => {
  const doc = new JSDOM(renderToStaticMarkup(createElement(slider().HeroSlider, { slides, dockClassName: "dock" },
    createElement("a", { href: "https://wa.me/1" }, "cta")))).window.document;
  const dock = doc.querySelector(".dock");
  assert.ok(dock?.querySelector('a[href="https://wa.me/1"]'));
  assert.ok(doc.querySelector("section").compareDocumentPosition(dock) & 4, "the dock follows the photo layer");
  assert.equal(doc.querySelector("section").contains(dock), false, "the CTA is not inside the carousel region");
  assert.equal(slider().frameHeight(slides), 1132); // 1078 x 1.05
});
