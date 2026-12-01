// E6 U-D: the home page reads the managed `homePage` content. Rendered from src/app/page.tsx over the real data layer
// (getPublished, CONTENT_PROVIDER=local on a temp fixture), not with a build: `next build` runs with
// NODE_ENV=production, where the local provider throws.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { JSDOM } from "jsdom";
import createLoader from "./load-source.cjs";

const nextCache = { cacheTag: () => {}, cacheLife: () => {}, updateTag: () => {} };
const nextUi = {
  "next/image": { __esModule: true, default: (props) => createElement("img", { ...props, priority: undefined, fill: undefined }) },
  "next/link": { __esModule: true, default: ({ href, ...props }) => createElement("a", { ...props, href: String(href) }) },
};
const { defaults } = createLoader()("src/lib/content/defaults.ts");
const doc = (key, data) => ({ schemaVersion: 1, key, version: 1, published: { data, updatedAt: "2026-12-01T10:00:00.000Z" }, draft: null });

/** Renders the home page with `homePage` published as `data` (local provider over a temp `.content-dev/content.json`). */
async function renderHome(data) {
  const file = path.join(mkdtempSync(path.join(tmpdir(), "home-managed-")), ".content-dev", "content.json");
  mkdirSync(path.dirname(file));
  writeFileSync(file, JSON.stringify({ homePage: doc("homePage", data) }));
  process.env.CONTENT_PROVIDER = "local";
  try {
    const { createLocalProvider } = createLoader()("src/lib/content/local-provider.ts");
    const content = createLoader({ "next/cache": nextCache, "./local-provider": { createLocalProvider: () => createLocalProvider(file) } })("src/lib/content/index.ts");
    const { default: HomePage } = createLoader({ ...nextUi, "@/lib/content": content })("src/app/page.tsx");
    return new JSDOM(renderToStaticMarkup(await HomePage())).window.document;
  } finally {
    delete process.env.CONTENT_PROVIDER;
  }
}

const photo = (name) => ({ src: `/images/test/${name}.webp`, alt: `תמונה ${name}`, width: 800, height: 600 });
const texts = (nodes) => [...nodes].map((node) => node.textContent.trim());

test("a changed homePage changes the rendered text, links and images; hidden items do not render", async () => {
  const home = structuredClone(defaults.homePage);
  home.features.vacay = { title: "עולם החופשות", action: "בואו נצא", image: photo("vacay") };
  home.services[0].visible = false;
  home.services[1] = { ...home.services[1], label: "בתי מלון", topic: "מלון בוטיק" };
  home.explore.title = "לאן נוסעים?";
  home.explore.tiles[0].visible = false; // six tiles -> five, still a TileGrid layout
  home.explore.tiles[1] = { ...home.explore.tiles[1], title: "אירופה הקלאסית", image: photo("europe"), topic: "אירופה הקלאסית" };
  home.aboutImage = photo("about");
  home.whyAction = "דברו איתנו";
  home.faqTitle = "שאלות ותשובות";
  home.benefits[3].visible = false;
  home.benefits[0] = { ...home.benefits[0], text: "שירות אישי" };

  const page = await renderHome(home);
  const html = page.body.innerHTML;

  // 1 the worlds cards: managed title, button text and photo; the link stays in code.
  const vacay = page.querySelector('a[href="/vacations"]');
  assert.match(vacay.textContent, /עולם החופשות/);
  assert.match(vacay.textContent, /בואו נצא/);
  assert.ok(vacay.querySelector('img[src="/images/test/vacay.webp"]'));
  // 2 the services band (first, exposed run): the hidden service is gone, the edited one links by its new topic.
  const band = page.querySelector("#services ul:not([aria-hidden])");
  assert.equal(band.querySelectorAll("li").length, defaults.homePage.services.length - 1);
  assert.doesNotMatch(band.textContent, new RegExp(defaults.homePage.services[0].label));
  assert.ok(band.querySelector(`a[href="/contact?type=${encodeURIComponent(home.services[1].type)}&topic=${encodeURIComponent("מלון בוטיק")}"]`));
  // 3 explore: managed heading, five tiles, the managed photo wins over homeTilePhotos.
  const explore = page.querySelector('section[aria-labelledby="explore-title"]');
  assert.equal(explore.querySelector("#explore-title").textContent, "לאן נוסעים?");
  assert.doesNotMatch(explore.textContent, new RegExp(defaults.homePage.explore.tiles[0].title));
  assert.match(explore.textContent, /אירופה הקלאסית/);
  assert.ok(explore.querySelector('img[src="/images/test/europe.webp"]'));
  // 4 the about photo, the why-VACAY button label, the FAQ heading.
  assert.ok(page.querySelector('#about img[src="/images/test/about.webp"][alt="תמונה about"]'));
  assert.match(html, /דברו איתנו/);
  assert.equal(page.querySelector("#faq-title").textContent, "שאלות ותשובות");
  // 5 the benefits strip: three items, the edited text first.
  const benefits = texts([...page.querySelectorAll("ul")].at(-1).querySelectorAll("li"));
  assert.deepEqual(benefits, ["שירות אישי", ...defaults.homePage.benefits.slice(1, 3).map((item) => item.text)]);
});

test("with the defaults the page renders the in-code content", async () => {
  const page = await renderHome(defaults.homePage);
  assert.equal(page.querySelector("#explore-title").textContent, defaults.homePage.explore.title);
  assert.equal(page.querySelector("#faq-title").textContent, defaults.homePage.faqTitle);
  assert.equal(page.querySelectorAll("#services ul:not([aria-hidden]) li").length, defaults.homePage.services.length);
});
