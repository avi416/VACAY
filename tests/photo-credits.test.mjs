// Owner decision: no photo credit anywhere on the site's photos; the CC BY / BY-SA attribution is one list on
// /legal#photo-credits, built from the content records, linked from the footer.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { JSDOM } from "jsdom";
import createLoader from "./load-source.cjs";

const nextLink = { __esModule: true, default: ({ href, children, ...props }) => createElement("a", { href, ...props, prefetch: undefined }, children) };
const nextImage = { __esModule: true, default: (props) => createElement("img", { ...props, sizes: undefined }) };
const load = createLoader({ "next/link": nextLink, "next/image": nextImage });

/** Every `credit` record in every content module, found by walking the data (independent of lib/photo-credits). */
function contentCredits() {
  const files = readdirSync("src/content", { recursive: true }).filter((f) => f.endsWith(".ts")).map((f) => `src/content/${f.replaceAll("\\", "/")}`);
  const found = new Map();
  const seen = new Set();
  const walk = (value) => {
    if (!value || typeof value !== "object" || seen.has(value)) return;
    seen.add(value);
    // Unsplash needs no attribution: one sentence on /legal, not a row.
    // 2026-12-01: the owner's own photos (author "owner") need none either and are skipped the same way.
    if (value.credit && !["Unsplash", "owner"].includes(value.credit.author) && typeof value.src === "string") found.set(value.credit.sourceUrl ?? value.src, value.credit);
    for (const child of Object.values(value)) walk(child);
  };
  for (const file of files) walk(load(file));
  return found;
}

const visibleText = (html) => {
  const dom = new JSDOM(html);
  for (const el of dom.window.document.querySelectorAll("script, style, template")) el.remove();
  const text = dom.window.document.body.textContent;
  dom.window.close();
  return text;
};

test("(a) no built page shows a credit on or beside a photo", { skip: !existsSync(".next/server/app/index.html") && "run npm run build first" }, () => {
  const authors = [...contentCredits().values()].map((credit) => credit.author);
  const pages = readdirSync(".next/server/app").filter((f) => f.endsWith(".html") && f !== "legal.html");
  assert.ok(pages.includes("index.html") && pages.includes("vacations.html") && pages.includes("cruises.html"));
  for (const page of pages) {
    const text = visibleText(readFileSync(`.next/server/app/${page}`, "utf8"));
    assert.doesNotMatch(text, /צילום:|Unsplash|Open Font License|Lucide/, page);
    for (const author of authors) assert.equal(text.includes(author), false, `${page}: "${author}" is shown outside /legal`);
  }
});

test("(a) the card components render no credit", () => {
  const { ships } = load("src/content/dialogs/ships.ts");
  const { dialog } = load("src/content/dialogs/vacation-city.ts");
  const { ShipCard } = load("src/components/sections/ShipCard.tsx");
  const { TripCard } = load("src/components/sections/TripCard.tsx");
  const { FeatureCards } = load("src/components/ui/FeatureCard.tsx");
  const { TileCard } = load("src/components/ui/TileCard.tsx");
  const image = ships[0].image;
  const html = [
    createElement(ShipCard, { ship: ships[0] }),
    createElement(TripCard, { card: dialog.cards[0] }),
    createElement(FeatureCards, { items: [{ title: "t", logo: "vacay", image, action: { href: "/x", label: "x" } }] }),
    createElement(TileCard, { title: "t", image, href: "/x", variant: "photo" }),
  ].map((el) => renderToStaticMarkup(el)).join("");
  assert.doesNotMatch(html, /צילום:/);
  assert.equal(html.includes(image.credit.author) || html.includes(dialog.cards[0].image.credit.author), false);
});

test("(b) every content credit is one row on /legal#photo-credits with author, licence and source link", () => {
  const credits = contentCredits();
  const page = load("src/app/legal/page.tsx");
  const dom = new JSDOM(renderToStaticMarkup(createElement(page.default)));
  try {
    const section = dom.window.document.getElementById("photo-credits");
    assert.equal(section?.tagName, "SECTION");
    assert.equal(dom.window.document.getElementById(section.getAttribute("aria-labelledby")).textContent, "תמונות");
    const rows = [...section.querySelectorAll("ul > li")];
    assert.equal(rows.length, credits.size, "one row per unique photo");
    for (const [key, credit] of credits) {
      assert.ok(credit.author?.trim() && credit.sourceUrl, `${key}: author and source`);
      const row = rows.find((li) => li.querySelector(`a[href="${credit.sourceUrl}"]`));
      assert.ok(row, `${key}: listed`);
      const author = [...row.querySelectorAll('bdi[dir="ltr"][lang="en"]')].find((b) => b.textContent === credit.author);
      assert.ok(author, `${key}: author in an LTR island`);
      if (credit.license.trim()) {
        assert.match(row.textContent, new RegExp(credit.license.replace(/[.+]/g, "\\$&")), `${key}: licence`);
        if (credit.licenseUrl) assert.equal(row.querySelector(`a[href="${credit.licenseUrl}"]`)?.textContent.startsWith(credit.license), true, `${key}: licence link`);
      }
      for (const a of row.querySelectorAll("a")) {
        assert.equal(a.getAttribute("target"), "_blank");
        assert.equal(a.getAttribute("rel"), "noopener noreferrer");
      }
    }
    // updated 2026-12-01: owner legal layout has three tabs; the licences section (holding the credits) is reached by scrolling.
    assert.equal(section.closest("#licenses")?.tagName, "SECTION");
  } finally { dom.window.close(); }
});

test("(c) the footer links to /legal, and /legal keeps the photo-credits anchor inside the licences section", () => {
  const { SiteFooter } = load("src/components/layout/SiteFooter.tsx");
  const doc = new JSDOM(renderToStaticMarkup(createElement(SiteFooter))).window.document;
  const links = [...doc.querySelectorAll('nav[aria-label="קישורים בתחתית"] a')];
  assert.deepEqual(links.map((a) => [a.getAttribute("href"), a.textContent]), [["/legal", "מידע משפטי"]]);
  const legal = new JSDOM(renderToStaticMarkup(createElement(load("src/app/legal/page.tsx").default)));
  try {
    assert.equal(legal.window.document.getElementById("photo-credits")?.tagName, "SECTION");
    assert.equal(legal.window.document.getElementById("photo-credits").closest("#licenses")?.tagName, "SECTION");
  } finally { legal.window.close(); }
});
