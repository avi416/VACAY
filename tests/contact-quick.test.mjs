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

test("quick contact: eight service topics", () => {
  assert.equal(quickContact.title, "פנייה מהירה לפי נושא");
  assert.deepEqual([...quickContact.topics], ["טיסות", "מלונות", "השכרת רכב", "העברות", "חופשה בארץ", "חופשה בחו״ל", "קרוז", "הופעות וכדורגל"]);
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
