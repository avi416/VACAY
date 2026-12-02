// First-visit image loading (2026-12). Measured on slow 4G: the hidden home slides and the hidden rotating cards were
// fetched together with the photo on screen and took its bandwidth. They now wait for the page to load
// (`data-deferred` = display: none, so a lazy photo is not fetched), and never load with reduced motion.
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { test } from "node:test";
import { JSDOM } from "jsdom";

const built = (name) => new JSDOM(readFileSync(`.next/server/app/${name}.html`, "utf8")).window.document;

test("home: the first slide is in the first HTML with high priority; the other slides are there but deferred and lazy", () => {
  const slides = [...built("index").querySelectorAll('section[aria-roledescription="קרוסלה"] [data-active]')];
  assert.ok(slides.length > 1);
  const [first, ...rest] = slides;
  assert.equal(first.hasAttribute("data-deferred"), false);
  assert.equal(first.querySelector("img").getAttribute("fetchpriority"), "high");
  assert.equal(first.querySelector("img").getAttribute("loading"), "eager");
  for (const slide of rest) {
    assert.equal(slide.hasAttribute("data-deferred"), true);
    assert.equal(slide.querySelector("img").getAttribute("loading"), "lazy");
    assert.ok(slide.querySelector("img").getAttribute("srcset"), "the photo stays in the HTML");
  }
});

test("/vacations and /cruises: the rotating card shows its first photo; the others are deferred and lazy", () => {
  for (const name of ["vacations", "cruises"]) {
    const photos = [...built(name).querySelectorAll("section[data-framed-hero] [class*=_world] > img")];
    assert.ok(photos.length > 1, name);
    assert.deepEqual(photos.map((img) => img.hasAttribute("data-deferred")), photos.map((_, i) => i > 0), name);
    assert.deepEqual(photos.map((img) => img.getAttribute("loading")), photos.map((_, i) => (i === 0 ? "eager" : "lazy")), name);
    // The page's own hero photo is the one with high priority.
    assert.equal(built(name).querySelectorAll('section[data-framed-hero] img[fetchpriority="high"]').length, 1, name);
  }
});

test("a deferred slide takes no box (so its lazy photo is not fetched), and a rotation never fades to a photo that is not loaded", () => {
  const css = readFileSync("src/components/ui/hero-slider.module.css", "utf8");
  assert.match(css, /\.slide\[data-deferred\]\s*\{\s*display:\s*none;\s*\}/);
  for (const file of ["src/components/ui/HeroSlider.tsx", "src/components/sections/DestinationRotator.tsx"]) {
    const source = readFileSync(file, "utf8");
    assert.match(source, /const isDeferred = !usePageLoaded\(\) \|\| isReduced;/, file);
    assert.match(source, /isPhotoReady\((frame|ref)\.current, stepSlide\(current, 1, count\)\)/, file);
  }
  const hook = readFileSync("src/components/ui/usePageLoaded.ts", "utf8");
  assert.match(hook, /useSyncExternalStore\(subscribeLoad, pageLoaded, \(\) => false\)/, "the server assumes the page has not loaded");
});

test("the two home world cards ask for half the screen on a phone, not a fixed 320px", () => {
  assert.match(readFileSync("src/components/sections/HomeHero.tsx", "utf8"), /sizes="\(min-width: 52em\) 320px, 50vw" className=\{styles\.photo\}/);
});

test("the footer credit mark is a small file (it is drawn about 70px wide)", () => {
  const mark = readFileSync("src/components/layout/SiteFooter.tsx", "utf8").match(/logo: "(\/images\/logo\/[^"]+)"/)[1];
  assert.ok(statSync(`public${mark}`).size < 25 * 1024);
});
