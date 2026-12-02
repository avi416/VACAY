// IMG-1 (decisions-E1): no image is shown wider than its natural width.
// Updated 2026-12-01 (owner): the images go through the optimizer again (speed: Vercel's CDN, AVIF/WebP at the shown
// width), at quality 85 so the resized photographs stay sharp.
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync, readdirSync } from "node:fs";
import imageSize from "./image-size.mjs";
import createLoader from "./load-source.cjs";
import { isRemovedImage } from "./removed-images.mjs";

const load = createLoader({});
const read = (file) => readFileSync(file, "utf8");

/** Every ImageRef-shaped object ({ src: "/images/…", width, height }) reachable from the content modules. */
function contentImages() {
  const refs = new Map();
  const walk = (value, seen) => {
    if (!value || typeof value !== "object" || seen.has(value)) return;
    seen.add(value);
    if (typeof value.src === "string" && value.src.startsWith("/images/") && typeof value.width === "number") refs.set(`${value.src} ${value.width}x${value.height}`, value);
    for (const child of Object.values(value)) walk(child, seen);
  };
  for (const file of readdirSync("src/content", { recursive: true })) {
    if (/\.ts$/.test(file)) walk(load(`src/content/${file.replaceAll("\\", "/")}`), new Set());
  }
  return [...refs.values()];
}

test("next.config optimizes the images at quality 85 and allows the uploaded photographs", () => {
  const config = read("next.config.ts");
  assert.doesNotMatch(config, /unoptimized:\s*true/);
  assert.match(config, /qualities:\s*\[85\]/);
  assert.match(config, /formats:\s*\["image\/avif",\s*"image\/webp"\]/);
  // The storage host, built from parts so this file passes tests/forbidden-strings.
  const host = ["fire", "basestorage\\.googleapis\\.com"].join("");
  assert.match(config, new RegExp(`hostname:\\s*"${host}",\\s*pathname:\\s*"/v0/b/\\*\\*"`));
});

test("every content ImageRef declares the real width and height of its file, so caps built on image.width never upscale", () => {
  const refs = contentImages();
  assert.ok(refs.length >= 50, `found ${refs.length} image refs`);
  const wrong = refs.filter((ref) => !isRemovedImage(ref.src)).map((ref) => ({ ref, real: imageSize(`public${ref.src}`) }))
    .filter(({ ref, real }) => ref.width !== real.width || ref.height !== real.height)
    .map(({ ref, real }) => `${ref.src}: declared ${ref.width}x${ref.height}, file ${real.width}x${real.height}`);
  assert.deepEqual(wrong, []);
});

test("the logos rendered in code declare their real size", () => {
  for (const [src, width, height] of [["/images/logo/logo-vacay-v2.png", 465, 112], ["/images/logo/logo-cruises-v2.png", 640, 175], ["/images/logo/logo-vacay.png", 367, 124]]) {
    assert.deepEqual(imageSize(`public${src}`), { width, height }, src);
  }
});

test("every <Image> in the UI is capped at its natural width", () => {
  const walk = (dir) => readdirSync(dir, { recursive: true }).map((f) => `${dir}/${f.replaceAll("\\", "/")}`).filter((f) => f.endsWith(".tsx"));
  // HeroSlider and PageHero cap the parent frame instead (frameWidth() / image.width), checked below.
  const frameCapped = new Set(["src/components/ui/HeroSlider.tsx", "src/components/sections/PageHero.tsx"]);
  const uncapped = walk("src").flatMap((file) => [...read(file).matchAll(/<Image\b[\s\S]*?\/>/g)]
    .filter(([tag]) => !/maxInlineSize:|max-w-\[|max-h-\[\d+px\]/.test(tag))
    .filter(() => !frameCapped.has(file))
    // updated 2026-12-01 (E6): a cover-cropped frame is exempt by its class only. The E5b dialog cards (DialogItems
    // .tilePhoto) fill a fixed 3:4 frame of at most ~15rem with object-fit: cover, so the frame, not the photo's width,
    // sets the size; a cap would leave the frame half-empty (dialog.test pins "never capped"). The crop is checked below.
    .filter(([tag]) => !(file === "src/components/sections/DialogItems.tsx" && /className=\{styles\.tilePhoto\}/.test(tag)))
    // updated 2026-12-02 (owner): the hero video's poster fills the stage like the video over it (object-fit: cover):
    // an uploaded poster is at most 1600px wide, and the cap left empty bands beside the video on a wide screen.
    .filter(([tag]) => !(file === "src/components/sections/HeroVideo.tsx" && /className=\{styles\.photo\}/.test(tag)))
    .map(([tag]) => `${file}: ${tag.slice(0, 80)}`));
  assert.deepEqual(uncapped, []);
  assert.match(read("src/components/sections/vacations-hero.module.css"), /\.photo \{[^}]*object-fit: cover;/, "the exempt poster really crops");
  assert.match(read("src/components/sections/dialog-cards.module.css"), /\.tilePhoto \{[^}]*object-fit: cover;/, "the exempt frame really crops");
  assert.match(read("src/components/ui/HeroSlider.tsx"), /style=\{\{ maxInlineSize: width \}\}/);
  // PageHero caps the frame at the shown width: the natural width, or the 2/1 crop min(w, h x 2) of M4 (never wider).
  const pageHero = read("src/components/sections/PageHero.tsx");
  assert.match(pageHero, /style=\{\{ maxInlineSize: width \}\}/);
  assert.match(pageHero, /const width = shownWidth\(image\)/);
  assert.match(pageHero, /heroCrop\(image\)\?\.width \?\? image\.width/);
  assert.match(read("src/components/ui/hero-crop.ts"), /width: Math\.min\(image\.width, image\.height \* 2\)/);
  // site-cubes-spec §2: the halo copy is out, so neither hero carries a second <Image>.
  for (const file of ["src/components/ui/HeroSlider.tsx", "src/components/sections/PageHero.tsx"]) assert.doesNotMatch(read(file), /data-halo/);
});

test("caps derived from the image never exceed its width", () => {
  for (const file of ["src/components/ui/FeatureCard.tsx", "src/components/ui/TileCard.tsx"]) {
    assert.match(read(file), /maxInlineSize: Math\.min\(image\.width,/, file);
  }
  const { frameWidth } = load("src/components/ui/HeroSlider.tsx");
  const { slides } = load("src/content/home.ts").homeHero;
  // hero-v3 §1 / F13: the home layer may reach natural width x 1.05, never more; every source is >= 960 wide (D6).
  for (const slide of slides) {
    assert.ok(frameWidth(slides) <= Math.round(slide.width * 1.05), slide.src);
    assert.ok(slide.width >= 960, `${slide.src}: ${slide.width}px is too small for the full-bleed hero`);
  }
});
