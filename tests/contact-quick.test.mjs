// e3-contact (owner 2026-11-30): /contact quick WhatsApp pills by service, below the hero; each opens WhatsApp with the topic.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import createLoader from "./load-source.cjs";

const load = createLoader({});
const { quickContact } = load("src/content/contact.ts");
const { whatsappGreeting } = load("src/content/contact-fields.ts");
const { whatsappUrl } = load("src/content/site.ts");
const HTML = ".next/server/app/contact.html";

// updated 2026-12 (client request): + "קרוז מאורגן" and "קרוז כשר".
test("quick contact: ten service topics", () => {
  assert.equal(quickContact.title, "פנייה מהירה לפי נושא");
  assert.deepEqual([...quickContact.topics], ["טיסות", "מלונות", "השכרת רכב", "העברות", "חופשה בארץ", "חופשה בחו״ל", "קרוז", "קרוז מאורגן", "קרוז כשר", "הופעות וכדורגל"]);
});

// updated 2026-12-01: owner - "שורה אחת, בהתאם לגודל המסך": one fluid row, scrolling inline when it cannot fit.
test("quick contact pills: one row (nowrap + inline overflow), fluid sizes, 44px targets, logical CSS only", () => {
  const css = readFileSync("src/app/contact/contact.module.css", "utf8");
  const row = css.match(/\n\.pills ul\s*\{([^}]+)\}/)[1];
  assert.match(row, /flex-wrap: nowrap;/, "never wraps to a second row");
  assert.match(row, /overflow-x: auto;/, "scrolls inline where it cannot fit");
  assert.match(row, /scroll-snap-type: x proximity;/);
  assert.match(row, /overscroll-behavior-inline: contain;/);
  assert.match(row, /justify-content: safe center;/, "the first chip stays reachable when the row overflows");
  assert.match(row, /gap: clamp\(var\(--space-[^)]+\), [\d.]+cqi, var\(--space-[^)]+\)\);/, "fluid gap from tokens, sized by the section (cqi)");
  const chip = css.match(/\n\.pills li > a\s*\{([^}]+)\}/)[1];
  assert.match(chip, /min-block-size: 44px;/, "44px touch target");
  assert.match(chip, /white-space: nowrap;/);
  assert.match(chip, /font-size: clamp\(var\(--text-[^)]+\), [\d.]+cqi, var\(--text-[^)]+\)\);/, "fluid type from tokens");
  assert.doesNotMatch(css, /\b(left|right)\s*:|(margin|padding)-(left|right)|@media[^{]*width/, "logical properties, no breakpoints");
});

// updated 2026-12-01: owner - all 8 chips fit one row with no overflow from ~40rem (768px) up; measured at 768-1440.
test("quick contact pills: the token minimums that let the row fit from tablet width up", () => {
  const css = readFileSync("src/app/contact/contact.module.css", "utf8");
  const row = css.match(/\n\.pills ul\s*\{([^}]+)\}/)[1];
  const chip = css.match(/\n\.pills li > a\s*\{([^}]+)\}/)[1];
  assert.match(css, /\n\.pills \{ container-type: inline-size; \}/, "cqi is the pills section");
  assert.match(row, /gap: clamp\(var\(--space-3xs\), 0\.6cqi, var\(--space-2xs\)\);/);
  assert.match(chip, /padding-inline: clamp\(var\(--space-3xs\), 1cqi, var\(--space-s\)\);/);
  assert.match(chip, /font-size: clamp\(var\(--text-caption\), 1\.5cqi, var\(--text-nav\)\);/);
});

test("built /contact: the pills follow the hero, open WhatsApp in a new tab with the greeting and the topic", { skip: !existsSync(HTML) && "run npm run build first" }, () => {
  const doc = new JSDOM(readFileSync(HTML, "utf8")).window.document;
  const section = doc.getElementById("quick-title").closest("section");
  assert.equal(section.previousElementSibling?.hasAttribute("data-framed-hero"), true, "right below the hero");
  const links = [...section.querySelectorAll("ul a")];
  assert.deepEqual(links.map((a) => a.textContent), [...quickContact.topics]);
  for (const a of links) {
    const url = new URL(a.getAttribute("href"));
    assert.equal(`${url.origin}${url.pathname}`, whatsappUrl);
    assert.equal(url.searchParams.get("text"), `${whatsappGreeting}\nנושא: ${a.textContent}`);
    assert.equal(a.getAttribute("target"), "_blank");
    assert.deepEqual(a.getAttribute("rel").split(/\s+/).sort(), ["noopener", "noreferrer"]);
    assert.ok(a.getAttribute("aria-label").startsWith(`${a.textContent}: פנייה בוואטסאפ`), "label in name, Hebrew");
  }
  // Owner 2026-12-01: the pills do not touch the footer line; a section spacing token sits below them at every width.
  assert.match(section.className, /(^|\s)pb-\(--section-y(-compact)?\)(\s|$)/);
});
