// updated 2026-11-30: owner removed the recommended ships section
// e3-cruises (owner 2026-11-30): /cruises gains recommended ships, routes and first-cruise tips; no photo repeats on the page.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { createElement } from "react";
import { JSDOM } from "jsdom";
import createLoader from "./load-source.cjs";

const load = createLoader({
  "next/image": { __esModule: true, default: (props) => createElement("img", props) },
  "next/link": { __esModule: true, default: ({ href, ...props }) => createElement("a", { ...props, href: String(href) }) },
});
const hires = load("src/lib/hires-media.ts");
const { cruisesHero, cruiseTiles, cruiseRoutes, cruiseTips } = load("src/content/cruises.ts");
const { ships } = load("src/content/dialogs/ships.ts");
const HTML = ".next/server/app/cruises.html";
const HERO_SHIPS = ["norwegian-bliss", "scarlet-lady", "celebrity-beyond", "viking-star", "celebrity-ascent", "explora-i"];

test("routes: five tiles to /contact with type קרוז and the region as the topic", () => {
  assert.equal(cruiseRoutes.tiles.length, 5);
  for (const tile of cruiseRoutes.tiles) {
    const url = new URL(tile.href, "https://x.test");
    assert.equal(url.pathname, "/contact");
    assert.equal(url.searchParams.get("type"), "קרוז");
    assert.equal(url.searchParams.get("topic"), tile.title);
  }
});

test("every photo on /cruises appears once (hero, hero ships, styles, routes)", () => {
  const srcs = [
    cruisesHero.image.src,
    ...HERO_SHIPS.map((id) => ships.find((s) => s.id === id).image.src),
    ...hires.withPhotos(cruiseTiles.tiles, hires.cruiseStylePhotos).map((t) => t.image.src),
    ...hires.withPhotos(cruiseRoutes.tiles, hires.routePhotos).map((t) => t.image.src),
  ];
  assert.equal(new Set(srcs).size, srcs.length);
});

test("built /cruises: section order, route links, tips list", { skip: !existsSync(HTML) && "run npm run build first" }, () => {
  const doc = new JSDOM(readFileSync(HTML, "utf8")).window.document;
  const h2s = [...doc.querySelectorAll("main h2")].map((h) => h.textContent.replace(/\s+/g, " ").trim());
  const order = ["איזה קרוז מתאים לכם?", cruiseRoutes.title, "כבר מטיילים בחו״ל?", "הכירו את חברות השייט", cruiseTips.title];
  assert.deepEqual(h2s.filter((t) => order.includes(t)), order);
  assert.ok(h2s.findIndex((t) => t.startsWith("הפלגות עתידיות")) > h2s.indexOf("כבר מטיילים בחו״ל?"));
  const section = (id) => doc.getElementById(id).closest("section");
  const routes = [...section("routes-title").querySelectorAll("a")];
  assert.deepEqual(routes.map((a) => a.getAttribute("href")), cruiseRoutes.tiles.map((t) => t.href));
  const tips = [...section("tips-title").querySelectorAll("li h3")];
  assert.deepEqual(tips.map((h) => h.textContent), cruiseTips.items.map((i) => i.title));
});
