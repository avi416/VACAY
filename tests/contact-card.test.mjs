// Owner 2026-12-01: the small contact card in the /contact hero: no white fade at the top of its photo, the title, the
// phone (icon + tel link), the WhatsApp pill and the social icon links the owner filled in the managed settings.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { JSDOM } from "jsdom";
import createLoader from "./load-source.cjs";

const nextCache = { cacheTag: () => {}, cacheLife: () => {}, updateTag: () => {} };
const { defaults } = createLoader()("src/lib/content/defaults.ts");

/** The card rendered from settings published through the local provider (the data layer the page uses). */
async function renderCard(social) {
  const file = path.join(mkdtempSync(path.join(tmpdir(), "contact-card-")), ".content-dev", "content.json");
  mkdirSync(path.dirname(file));
  const data = { ...defaults.settings, social };
  writeFileSync(file, JSON.stringify({ settings: { schemaVersion: 1, key: "settings", version: 1, published: { data, updatedAt: "2026-12-01T10:00:00.000Z" }, draft: null } }));
  process.env.CONTENT_PROVIDER = "local";
  try {
    const { createLocalProvider } = createLoader()("src/lib/content/local-provider.ts");
    const content = createLoader({ "next/cache": nextCache, "./local-provider": { createLocalProvider: () => createLocalProvider(file) } })("src/lib/content/index.ts");
    const { ContactAside } = createLoader({ "@/lib/content": content })("src/components/contact/ContactAside.tsx");
    const element = await ContactAside({ titleClassName: "title", actionClassName: "action" });
    return new JSDOM(renderToStaticMarkup(element)).window.document;
  } finally {
    delete process.env.CONTENT_PROVIDER;
  }
}

test("filled socials: one https icon link per network, Hebrew label, new tab, 44px, icon hidden", async () => {
  const doc = await renderCard({ instagram: "https://instagram.com/vacay", youtube: "https://youtube.com/@vacay" });
  const links = [...doc.querySelectorAll('aside ul[aria-label="רשתות חברתיות"] a')];
  assert.deepEqual(links.map((a) => a.getAttribute("aria-label")), ["אינסטגרם (נפתח בלשונית חדשה)", "יוטיוב (נפתח בלשונית חדשה)"]);
  for (const a of links) {
    assert.equal(new URL(a.href).protocol, "https:");
    assert.equal(a.getAttribute("target"), "_blank");
    assert.equal(a.getAttribute("rel"), "noopener noreferrer");
    assert.match(a.className, /\bsize-11\b/, "a 44x44 target");
    const svg = a.querySelector("svg");
    assert.equal(svg.getAttribute("aria-hidden"), "true");
    assert.equal(svg.getAttribute("stroke"), "currentColor");
  }
});

test("no socials: no social links; the phone is a tel link with an icon, ltr", async () => {
  const doc = await renderCard(undefined);
  assert.equal(doc.querySelector('ul[aria-label="רשתות חברתיות"]'), null);
  assert.equal([...doc.querySelectorAll("a")].filter((a) => /instagram|facebook|tiktok|youtube/.test(a.href)).length, 0);
  const tel = doc.querySelector('a[href^="tel:"]');
  assert.equal(tel.getAttribute("dir"), "ltr");
  assert.ok(tel.querySelector('svg[aria-hidden="true"]'), "the phone icon is decorative");
  assert.equal(tel.textContent.trim(), defaults.settings.phoneDisplay);
});

test("an http (non-https) social is rejected by the schema, so no link is rendered", async () => {
  const doc = await renderCard({ instagram: "http://instagram.com/vacay" });
  assert.equal(doc.querySelector('ul[aria-label="רשתות חברתיות"]'), null);
});

test("the card has no top white fade; the home world cards keep theirs", () => {
  const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "");
  const css = strip(readFileSync("src/components/sections/contact-hero.module.css", "utf8"));
  assert.match(css, /\.root \.detail::after \{ content: none; \}/);
  assert.doesNotMatch(css, /\.root \.detail::before \{/, "the bottom navy fade stays as on home");
  const home = strip(readFileSync("src/components/sections/home-hero.module.css", "utf8"));
  assert.match(home, /\.world::after \{\s*background: linear-gradient\(to bottom,/, "home cards unchanged");
});

test("SOCIAL_LABELS is defined once and shared by the footer", () => {
  const footer = readFileSync("src/components/layout/SiteFooter.tsx", "utf8");
  assert.doesNotMatch(footer, /SOCIAL_LABELS:/);
  assert.match(footer, /from "@\/components\/ui\/SocialLinks"/);
});
