// updated 2026-11-30: owner wants the moving service band back instead of the tiles
// Owner 2026-11-30: the home page gains "about" (/about redirects to /#about) and "VACAY services" (the /vacations
// trip services). Reads the built HTML (run after `npm run build`).
import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync, readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import createLoader from "./load-source.cjs";

const load = createLoader({});
const { aboutIntro } = load("src/content/about.ts");
const { homeExplore, homeServices, homeWhy, homeWorlds } = load("src/content/home.ts");
const { services } = load("src/content/shared.ts");

const html = ".next/server/app/index.html";
const text = (el) => el.textContent.replace(/\s+/g, " ").trim();
const before = (a, b) => Boolean(a.compareDocumentPosition(b) & 4);

function home() {
  assert.ok(existsSync(html), `${html} is missing: run npm run build first`);
  return new JSDOM(readFileSync(html, "utf8")).window.document.querySelector("main#content");
}
const sectionOf = (m, title) => [...m.querySelectorAll("h2")].find((h) => text(h) === title)?.closest("section");

test("/#about: the intro heading, both paragraphs and one real photo not shown elsewhere on the page", () => {
  const m = home();
  const about = m.querySelector("section#about");
  assert.ok(about, "a section with id=about");
  assert.equal(text(about.querySelector("h2")), aboutIntro.title);
  assert.deepEqual([...about.querySelectorAll("p")].map(text), aboutIntro.paragraphs);
  const photos = [...about.querySelectorAll("img")];
  assert.equal(photos.length, 1);
  assert.ok(photos[0].getAttribute("alt"), "the photo has a meaningful alt");
  const src = photos[0].getAttribute("src");
  assert.doesNotMatch(src, /home-slide-|home-maldives-beach/);
  assert.equal([...m.querySelectorAll("img")].filter((img) => img.getAttribute("src") === src).length, 1, "the about photo appears once");
  // updated 2026-12-01: owner about section - the owner's planning photo beside the text (first, so inline start in RTL
  // and above when stacked), fluid wrap without a breakpoint, no frame.
  assert.match(decodeURIComponent(src), /\/images\/about\/planning\.webp/);
  assert.ok(photos[0].compareDocumentPosition(about.querySelector("p")) & 4, "the photo precedes the text");
  assert.equal(photos[0].parentElement, about.querySelector("p").parentElement.parentElement, "photo and text share one row");
  assert.match(photos[0].parentElement.className, /\bflex-wrap\b/);
  // updated 2026-12-01: owner - the heading sits beside the photo, inside the text column above the paragraphs;
  // the photo precedes both (inline start in RTL, first when wrapped) and is a bit larger (24rem).
  const heading = about.querySelector("h2#about-title");
  assert.equal(about.getAttribute("aria-labelledby"), "about-title");
  assert.equal(heading.parentElement, about.querySelector("p").parentElement, "the heading is inside the text column");
  assert.ok(photos[0].compareDocumentPosition(heading) & 4, "the photo precedes the heading");
  assert.ok(heading.compareDocumentPosition(about.querySelector("p")) & 4, "the heading precedes the text");
  assert.match(photos[0].className, /\bmax-w-\[24rem\]/);
  // updated 2026-12-01: images are served unoptimized (no srcset/sizes in the HTML), so the sizes hint is checked in the source.
  assert.ok(readFileSync("src/app/page.tsx", "utf8").includes('sizes="(max-width: 28rem) 100vw, 24rem"'), "the about sizes hint");
  // updated 2026-12-01: owner - the about photo is smaller and rounded like the other photos (still no border/shadow/breakpoint).
  assert.match(photos[0].className, /\brounded-card\b/, "rounded like the other photos");
  assert.doesNotMatch(photos[0].className, /(\bborder|\bshadow|\bring-|\b(md|xl|lg|sm):)/, "no border or shadow, no breakpoint");
});

test("/#services: the moving services band (not tiles), its six links each to the prefilled /contact form", () => {
  const m = home();
  const anchor = m.querySelector("#services");
  assert.ok(anchor, "the #services anchor");
  // updated 2026-12-01: owner - the band has no title, so it is a plain block (no unnamed section, no h2).
  const section = anchor;
  assert.equal(anchor.querySelectorAll("section, h2").length, 0, "no title and no unnamed section");
  assert.ok(section.querySelector("button[aria-pressed]"), "the band's pause toggle");
  assert.equal(section.querySelectorAll("img").length, 0, "no photo tiles");
  assert.equal(section.querySelectorAll("h3").length, 0, "no tile headings");
  const exposed = [...section.querySelectorAll("a")].filter((a) => !a.closest("[aria-hidden='true']"));
  assert.deepEqual(exposed.map(text), services.map((s) => s.label));
  assert.deepEqual(exposed.map((a) => a.getAttribute("href")), services.map((s) => s.href));
  for (const a of exposed) assert.ok(a.getAttribute("href").startsWith("/contact"), a.getAttribute("href"));
});

// updated 2026-12-01: owner - two new home sections
test("/: two worlds - h2, text, the about link and two decorative photos", () => {
  const section = sectionOf(home(), homeWorlds.title);
  assert.ok(section, "the two worlds section");
  assert.equal(text(section.querySelector("p")), homeWorlds.text);
  const link = [...section.querySelectorAll("a")].find((a) => text(a) === homeWorlds.action.label);
  assert.equal(link?.getAttribute("href"), "/#about");
  const imgs = [...section.querySelectorAll("img")];
  assert.equal(imgs.length, 2);
  for (const img of imgs) assert.equal(img.getAttribute("alt"), "");
});

// updated 2026-12-01: owner - two new home sections
test("/: everything for the trip - six tiles in order: four open a window, two lead to the band's prefilled /contact link", () => {
  const section = sectionOf(home(), homeServices.title);
  assert.ok(section, "the trip services section");
  assert.equal(text(section.querySelector("p")), homeServices.intro);
  assert.deepEqual([...section.querySelectorAll("h3")].map(text), services.map((s) => s.label));
  // updated 2026-12-02 (client update): flights, hotels, car rental and transfers open a window (a <button>); its button
  // leads where the tile led. The shows and ski tiles are still links to the prefilled form.
  const windows = homeServices.tiles.filter((tile) => tile.dialogTitle && tile.dialogText).map((tile) => tile.title);
  assert.deepEqual(windows, ["טיסות", "מלונות", "השכרת רכב", "העברות"]);
  assert.deepEqual([...section.querySelectorAll('h3 > button[aria-haspopup="dialog"]')].map(text), windows);
  assert.deepEqual([...section.querySelectorAll("h3 > a")].map((a) => a.getAttribute("href")), services.filter((s) => !windows.includes(s.label)).map((s) => s.href));
  assert.equal(section.querySelectorAll("img").length, 6);
});

// updated 2026-12-01: owner - the services band moved right under the hero.
test("/: services, explore, about, why VACAY in that order", () => {
  const m = home();
  // updated 2026-12-01: owner - two new home sections ("two worlds" after the band, everything-for-the-trip before about).
  const order = [m.querySelector("#services"), sectionOf(m, homeWorlds.title), sectionOf(m, homeExplore.title), sectionOf(m, homeServices.title), m.querySelector("#about"), sectionOf(m, homeWhy.title)];
  assert.ok(order.every(Boolean));
  order.slice(1).forEach((el, i) => assert.ok(before(order[i], el), `section ${i + 1} is out of order`));
});
