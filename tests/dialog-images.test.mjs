// Dialog cards render as 3:4 portrait photos (~300px wide): every dialog image must hold a centred 3:4 crop of at least 450x600,
// and carry a credit: a full Wikimedia Commons credit, or the owner credit for the owner's own photos.
// updated 2026-12-01: threshold 450x600 (orchestrator decision), data: placeholders skipped, owner photos accepted.
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import createLoader from "./load-source.cjs";
import imageSize from "./image-size.mjs";
import { isRemovedImage } from "./removed-images.mjs";

const DIR = "src/content/dialogs";
const load = createLoader();

/** Every ImageRef (an object with src + width + height) anywhere in the dialog modules' exports. */
function images() {
  const found = new Map();
  const walk = (v) => {
    if (Array.isArray(v)) return v.forEach(walk);
    if (!v || typeof v !== "object") return;
    if (typeof v.src === "string" && "width" in v && "height" in v) { found.set(v.src, v); return; }
    Object.values(v).forEach(walk);
  };
  for (const f of readdirSync(DIR)) walk(load(join(DIR, f)));
  // updated 2026-12-01: data: URIs are inline placeholders, not files
  return [...found.values()].filter((img) => !img.src.startsWith("data:"));
}

function portraitCrop({ width, height }) {
  return { width: Math.min(width, height * 0.75), height: Math.min(height, (width * 4) / 3) };
}

test("portraitCrop: centred 3:4 crop of landscape, portrait and panorama sources", () => {
  assert.deepEqual(portraitCrop({ width: 960, height: 720 }), { width: 540, height: 720 });
  assert.deepEqual(portraitCrop({ width: 900, height: 1200 }), { width: 900, height: 1200 });
  assert.deepEqual(portraitCrop({ width: 432, height: 720 }), { width: 432, height: 576 });
});

// updated 2026-12-01: 450x600 (was 600x800)
test("every dialog image holds a 3:4 portrait crop of at least 450x600", () => {
  const all = images();
  assert.ok(all.length >= 100, `found ${all.length}`);
  const failing = all.filter((img) => !isRemovedImage(img.src)).filter((img) => {
    const crop = portraitCrop(imageSize(join("public", img.src)));
    return crop.width < 450 || crop.height < 600;
  }).map((img) => img.src);
  assert.deepEqual(failing, []);
});

// updated 2026-12-01: owner photos (/images/cards/owner/**) carry the owner credit; every other image needs the full Wikimedia credit
test("every dialog image is credited: owner, or a licensed Wikimedia Commons file", () => {
  for (const img of images()) {
    if (img.src.startsWith("/images/cards/owner/")) {
      assert.deepEqual(img.credit, { author: "owner", license: "owner" }, img.src);
      continue;
    }
    assert.ok(img.credit?.author, `${img.src}: credit.author`);
    assert.match(img.credit.license, /^(CC0|Public domain|CC BY(-SA)? \d\.\d)/i, img.src);
    assert.match(img.credit.licenseUrl ?? "", /^https:\/\//, `${img.src}: credit.licenseUrl`);
    assert.match(img.credit.sourceUrl ?? "", /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/, img.src);
  }
});
