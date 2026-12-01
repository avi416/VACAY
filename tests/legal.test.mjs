import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { JSDOM } from "jsdom";
import createLoader from "./load-source.cjs";


test("legal's standalone frame replaces site chrome, including after navigating away", () => {
  let pathname = "/legal";
  const load = createLoader({ "next/navigation": { usePathname: () => pathname } });
  const { SiteFrame } = load("src/components/layout/SiteFrame.tsx");
  for (const route of ["/legal", "/", "/legal/", "/contact"]) {
    pathname = route;
    const legal = route.startsWith("/legal");
    const dom = new JSDOM(renderToStaticMarkup(createElement(SiteFrame, {
      header: createElement("header", null, "Site header"), footer: createElement("footer", null, "Site footer"),
    }, createElement("h1", null, "Page"))));
    try {
      assert.equal(dom.window.document.querySelectorAll("header, footer").length, legal ? 0 : 2);
      assert.equal(dom.window.document.querySelectorAll("main#content").length, 1);
      assert.equal(dom.window.document.querySelector("[data-site-frame]").dataset.siteFrame, legal ? "legal" : "standard");
    } finally { dom.window.close(); }
  }
});

// U8: the VACAY legal page (TC-E1-361, 362, 643, 206; U7b-8; L5 placeholders).
const ANCHORS = ["terms-of-use", "privacy-policy", "accessibility-statement"];
// The fourth section: licences and credits (photo-credits.test checks the photo rows).
const ALL_ANCHORS = [...ANCHORS, "licenses"];
const nextLink = { __esModule: true, default: ({ href, children, ...props }) => createElement("a", { href, ...props, prefetch: undefined }, children) };
const nextImage = { __esModule: true, default: (props) => createElement("img", { ...props, sizes: undefined }) };
const legalSource = readFileSync("src/content/legal.json", "utf8");

function renderLegal() {
  const page = createLoader({ "next/link": nextLink })("src/app/legal/page.tsx");
  return { page, dom: new JSDOM(renderToStaticMarkup(createElement(page.default))) };
}

test("TC-E1-361 one h1, the three documents and the photo credits as labelled sections with stable anchors, and an in-page nav to them", () => {
  const { dom } = renderLegal();
  try {
    const doc = dom.window.document;
    assert.equal(doc.querySelectorAll("h1").length, 1);
    const sections = [...doc.querySelectorAll("article > section")];
    assert.deepEqual(sections.map((section) => section.id), ALL_ANCHORS);
    for (const section of sections) {
      const heading = doc.getElementById(section.getAttribute("aria-labelledby"));
      assert.equal(heading?.tagName, "H2", section.id);
      assert.equal(heading.parentElement, section);
      if (section.id === "licenses") continue;
      assert.match(section.textContent, /VACAY/, `${section.id} names VACAY`);
      assert.ok(section.querySelectorAll("h3").length > 0, `${section.id} has h3 subsections`);
    }
    assert.equal(doc.querySelectorAll("h4, h5, h6").length, 0, "no skipped heading levels");
    // updated 2026-12-01: owner legal layout (a list of three tabs; the licences section is reached by scrolling)
    const nav = doc.querySelector('nav[aria-label="ניווט בדף המשפטי"]');
    assert.deepEqual([...nav.querySelectorAll("ul > li > a")].map((a) => a.getAttribute("href")), ANCHORS.map((id) => `#${id}`));
    // Owner layout: each document title is followed by its "last updated" line (styled by `.article h2 + p`).
    for (const id of ANCHORS) assert.match(doc.querySelector(`#${id} > h2 + p`).textContent, /^תאריך עדכון אחרון: /, id);
    assert.equal(doc.querySelector('[role="note"]').textContent, "המסמכים בעמוד זה הם טיוטה וממתינים לאישור משפטי.", "U8-2: public draft notice at the top");
    assert.doesNotMatch(doc.body.textContent, /קריטריון L5|פריטי צ'קליסט/, "U8-2: no internal terms on the page");
    assert.equal(doc.querySelector("[onclick], div[role=button]"), null);
    for (const th of doc.querySelectorAll("th")) assert.ok(th.getAttribute("scope"), "table headers have scope");
  } finally { dom.window.close(); }
});

test("TC-E1-362 legal.json holds no AKD, Firebase, Google or tracking vendor strings, and no markdown leaks into the page", () => {
  assert.doesNotMatch(legalSource, /akd|firebase|firestore|google|googletagmanager|facebook|meta.?pixel|gtag/i);
  const { dom } = renderLegal();
  try {
    const text = dom.window.document.querySelector("article").textContent;
    assert.doesNotMatch(text, /\*\*|`|\]\(/, "inline markup is rendered, not printed");
    assert.ok(dom.window.document.querySelector('code[dir="ltr"]'), "storage keys and wa.me are LTR islands");
  } finally { dom.window.close(); }
});

test("L5 the draft placeholders are still present and visible, so nobody fills them with invented data", () => {
  // Source of truth: src/content/legal.json (decisions CNT-5, A11Y-1/2): item 7 split in two and the images item
  // gained a marker, so 18 -> 20 public "[יושלם …]" markers; the scroll-storage one was answered (owner 2026-11-30): 19. Change them only together with the approved text.
  const missing = JSON.parse(legalSource).flatMap(collectText).flatMap((text) => text.match(/\[חסר: [^\]]+\]/g) ?? []);
  const pending = JSON.parse(legalSource).flatMap(collectText).flatMap((text) => text.match(/\[יושלם [^\]]+\]/g) ?? []);
  assert.equal(missing.length, 24);
  assert.equal(pending.length, 19);
  assert.equal(new Set(pending).size, 11);
  // CNT-5: no internal wording (agent names, internal IDs, the developer-facing "key check") reaches the page.
  for (const internal of ["a11y-rtl-auditor", "auditor", "אימות מפתח", "Q6", "ימולא"]) assert.ok(!legalSource.includes(internal), internal);
  // CNT-5: the unverified HTTPS claim is gone; CNT-7: the client's own term.
  assert.ok(!legalSource.includes("החיבור לאתר מוצפן (HTTPS)."));
  assert.equal(legalSource.split("סוכנות תיירות").length - 1, 2);
  assert.ok(!legalSource.includes("סוכנות נסיעות"));
  const { dom } = renderLegal();
  try {
    const text = dom.window.document.querySelector("article").textContent;
    // Inline `code` loses its backticks on the page.
    for (const placeholder of [...missing, ...pending]) assert.ok(text.includes(placeholder.replaceAll("`", "")), placeholder);
  } finally { dom.window.close(); }
});

test("A11Y-1 the accessibility statement no longer claims a paused slideshow, and names the moving strip and the redirect", () => {
  const statement = JSON.parse(legalSource).find((section) => section.id === "accessibility-statement");
  const text = collectText(statement).join("\n");
  assert.ok(!text.includes("כפתור עצירה והפעלה, והיא מתחילה במצב עצור"), "F1: the slider has no autoplay");
  assert.match(text, /מצגת התמונות מתחלפת רק כשאתם לוחצים/);
  assert.match(text, /פס השירותים .* נע מעצמו\. יש לו כפתור עצירה והפעלה/);
  assert.match(text, /כולל כפתור הוואטסאפ הצף/, "F4: true once A11Y-3 is in");
  assert.ok(text.includes("`/accessibility` מובילה אליה"), "F3: true once A11Y-4 is in");
  assert.ok(!text.includes("קצר ומציין מה בתמונה"));
});

test("A11Y-5 in high contrast the /legal borders use --color-edge, at least 3:1 on navy-950", () => {
  const css = readFileSync("src/app/legal/legal.module.css", "utf8");
  assert.match(css, /data-contrast="high"\]\) \.nav,\s*:global\(html\[data-contrast="high"\]\) \.article :is\(th, td, \.notice\) \{ border-color: var\(--color-edge\); \}/);
  assert.match(css, /data-contrast="high"\]\) \.article section \+ section \{ border-block-start-color: var\(--color-edge\); \}/);
  const globals = readFileSync("src/app/globals.css", "utf8");
  const high = globals.match(/html\[data-contrast="high"\]\s*\{([^}]+)\}/)[1];
  const hex = (source, name) => source.match(new RegExp(`--color-${name}:\\s*(#[0-9a-f]{6})`, "i"))[1];
  const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  assert.ok(ratio(hex(high, "edge"), hex(globals, "navy-950")) >= 3);
});

function collectText(section) {
  return [section.title, ...section.paragraphs, ...section.blocks.flatMap((block) => [block.text ?? "", ...(block.items ?? []), ...(block.rows ?? []).flat()])];
}

test("TC-E1-643 /legal is noindex, nofollow while the placeholders are open", () => {
  const { page } = renderLegal();
  assert.deepEqual(page.metadata.robots, { index: false, follow: false });
});

test("U7b-8 TC-E1-206 the form's privacy link points at an anchor that exists, and the footer reaches every section through /legal's in-page nav", () => {
  const load = createLoader({ "next/link": nextLink, "next/image": nextImage });
  const { contactFormCopy } = load("src/content/contact.ts");
  const { SiteFooter } = load("src/components/layout/SiteFooter.tsx");
  const { dom } = renderLegal();
  const footer = new JSDOM(renderToStaticMarkup(createElement(SiteFooter)));
  try {
    const doc = dom.window.document;
    const [path, hash] = contactFormCopy.privacy.href.split("#");
    assert.equal(path, "/legal");
    assert.equal(doc.getElementById(hash)?.tagName, "SECTION");
    const links = [...footer.window.document.querySelectorAll('nav[aria-label="קישורים בתחתית"] a')].map((a) => a.getAttribute("href"));
    assert.deepEqual(links, ["/legal"]);
    assert.equal(doc.getElementById("privacy-policy")?.tagName, "SECTION", "the cookie note (no consent dialog yet, E2-5)");
    // The accessibility statement included: after the footer change it is reached only through this nav.
    // updated 2026-12-01: owner legal layout (three tabs; #licenses and #photo-credits stay as anchors)
    const inPage = [...doc.querySelectorAll("nav a")].map((a) => a.getAttribute("href"));
    assert.deepEqual(inPage, ANCHORS.map((id) => `#${id}`));
    for (const id of ALL_ANCHORS) assert.ok(doc.getElementById(id), id);
  } finally { dom.window.close(); footer.window.close(); }
});

test("footer bottom row (owner 2026-11-30): legal, cookie preferences, copyright and the AKD build credit, and no other link but the VACAY logo", () => {
  const load = createLoader({ "next/link": nextLink, "next/image": nextImage });
  const { SiteFooter } = load("src/components/layout/SiteFooter.tsx");
  const doc = new JSDOM(renderToStaticMarkup(createElement(SiteFooter))).window.document;
  const footer = doc.querySelector("footer");
  const year = new Date().getFullYear();
  assert.ok([...footer.querySelectorAll("p")].some((p) => p.textContent === `© ${year} VACAY · כל הזכויות שמורות`), "copyright");
  const links = [...footer.querySelectorAll("a")];
  assert.deepEqual(links.map((a) => a.getAttribute("href")), ["/", "/legal", "https://akd-web-studio.com"]);
  const [home, legal, credit] = links;
  assert.equal(home.querySelector("img").getAttribute("alt"), "VACAY - לעמוד הבית");
  assert.equal(legal.textContent, "מידע משפטי");
  assert.equal(credit.closest("p").textContent.trim(), "נבנה ועוצב ע״י");
  assert.equal(credit.getAttribute("target"), "_blank");
  assert.equal(credit.getAttribute("rel"), "noopener noreferrer");
  assert.equal(credit.getAttribute("aria-label"), "AKD Studio, האתר נפתח בלשונית חדשה");
  // Palette v5: the white AKD mark is a decorative mask filled with the row's text colour (visible on the light footer).
  const logo = credit.querySelector("[data-mark]");
  assert.equal(logo.getAttribute("data-mark"), "/images/logo/akd-logo-white.png");
  assert.equal(logo.getAttribute("aria-hidden"), "true");
  assert.match(logo.getAttribute("style"), /mask-image:\s*url\(\/images\/logo\/akd-logo-white\.png\)/);
  assert.match(logo.className, /\bbg-current\b/);
  assert.match(logo.className, /\bmask-contain\b/);
  assert.match(logo.className, /\bmask-no-repeat\b/);
  assert.match(logo.className, /aspect-\[879\/324\]/);
  assert.equal(credit.querySelector("img"), null);
  assert.match(credit.className, /min-h-11/);
});

test("U8-L1: inline site links accept /path but never a protocol-relative //host", () => {
  const source = readFileSync("src/app/legal/page.tsx", "utf8");
  const lines = source.split("\n").filter((line) => /const INLINE = \/|part\.match\(\//.test(line));
  const literals = lines.map((line) => new RegExp(line.slice(line.indexOf("/") + 1, line.lastIndexOf("/"))));
  assert.equal(literals.length, 2, "both regexes found");
  for (const re of literals) {
    assert.ok(re.test("[צור קשר](/contact)"), `${re} accepts /contact`);
    assert.ok(!re.test("[x](//evil.com)"), `${re} rejects //evil.com`);
    assert.ok(!re.test("[x](/\\evil.com)") && !re.test("[x](/a\\b)"), `${re} rejects a backslash (/\\evil.com)`);
  }
});

test("cubes: the legal article is one white cube on the light-blue page, ~70ch of text", () => {
  const css = readFileSync("src/app/legal/legal.module.css", "utf8");
  assert.match(css, /\.article \{[^}]*max-inline-size: calc\(70ch \+ 2 \* var\(--space-l\)\);[^}]*border-radius: var\(--radius-card\);[^}]*background: var\(--cube-surface\);[^}]*box-shadow: var\(--cube-shadow\);/);
  assert.match(css, /\.page \{[^}]*background: var\(--color-ground\);/);
  // Owner layout 2026-12-01: centred text and a sticky light tab bar.
  assert.match(css, /\.article \{[^}]*text-align: center;/);
  assert.match(css, /\.nav \{[^}]*position: sticky;[^}]*background: var\(--cube-surface\);/);
});

test("owner: one licences-and-credits section with photos, font and icons subsections, keeping the #photo-credits anchor", () => {
  const { dom } = renderLegal();
  try {
    const doc = dom.window.document;
    const section = doc.getElementById("licenses");
    assert.equal(doc.getElementById(section.getAttribute("aria-labelledby")).textContent, "רישיונות וקרדיטים");
    assert.deepEqual([...section.querySelectorAll("h3")].map((h) => h.textContent), ["תמונות", "גופן", "אייקונים"]);
    const photos = doc.getElementById("photo-credits");
    assert.equal(photos.tagName, "SECTION");
    assert.equal(photos.parentElement, section);
    // updated 2026-12-01: owner legal layout (the tab bar holds the three documents; #licenses is reached by scrolling)
    assert.equal(doc.querySelector('nav a[href="#licenses"]'), null);
    const text = section.textContent;
    for (const s of ["Unsplash License", "Google Sans", "SIL Open Font License 1.1", "Copyright 2025 The Google Sans Project Authors", "Lucide", "ISC", "Copyright (c) Lucide Contributors"]) assert.ok(text.includes(s), s);
    for (const href of ["https://unsplash.com/license", "https://openfontlicense.org", "https://lucide.dev/license"]) {
      const a = section.querySelector(`a[href="${href}"]`);
      assert.ok(a, href);
      assert.equal(a.getAttribute("rel"), "noopener noreferrer");
    }
  } finally { dom.window.close(); }
});
