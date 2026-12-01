// site-cubes-spec §2: the IMG-HALO is out. The inner-page picture sits in a white cube, so no page carries a blurred copy.
import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { JSDOM } from "jsdom";

test("the halo styles and every reference to them are gone from the source", () => {
  assert.ok(!existsSync("src/components/ui/halo.module.css"));
  for (const file of ["src/components/sections/PageHero.tsx", "src/components/ui/HeroSlider.tsx"]) {
    assert.doesNotMatch(readFileSync(file, "utf8"), /halo/, file);
  }
});

test("built pages: no halo copy on any page", () => {
  const dir = ".next/server/app";
  assert.ok(existsSync(dir), "run npm run build first");
  const pages = readdirSync(dir).filter((file) => file.endsWith(".html"));
  assert.ok(pages.includes("vacations.html"));
  for (const file of pages) {
    const doc = new JSDOM(readFileSync(`${dir}/${file}`, "utf8")).window.document;
    assert.equal(doc.querySelector("[data-halo]"), null, file);
  }
});
