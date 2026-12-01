// Home FAQ (owner: "FAQ above the benefits") from the built HTML (run after `npm run build`).
import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync, readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import createLoader from "./load-source.cjs";

const load = createLoader({});
const { faqItems, faqTitle } = load("src/content/faq.ts");
const { benefits } = load("src/content/shared.ts");

const html = ".next/server/app/index.html";
const text = (el) => el.textContent.replace(/\s+/g, " ").trim();
function home() {
  assert.ok(existsSync(html), `${html} is missing: run npm run build first`);
  return new JSDOM(readFileSync(html, "utf8")).window.document;
}

test("FAQ content: 1 to 6 items, each with a question and an answer, marked as draft", () => {
  assert.ok(faqItems.length >= 1 && faqItems.length <= 6);
  for (const { q, a } of faqItems) assert.ok(q.trim() && a.trim());
  assert.match(readFileSync("src/content/faq.ts", "utf8"), /\/\/ DRAFT copy, pending owner approval/);
});

test("/: FAQ sits after why-VACAY and before the benefits, with an h2 and details/summary", () => {
  const doc = home();
  const faq = doc.querySelector('section[aria-labelledby="faq-title"]');
  assert.ok(faq, "FAQ section");
  const h2 = faq.querySelector("h2#faq-title");
  assert.equal(text(h2), faqTitle);
  const why = doc.querySelector('section[aria-labelledby="cta-title"]');
  const benefit = [...doc.querySelectorAll("main li")].find((li) => text(li) === benefits[0].text);
  assert.ok(why && benefit, "why-VACAY and benefits present");
  assert.ok(why.compareDocumentPosition(faq) & 4, "FAQ after why-VACAY");
  assert.ok(faq.compareDocumentPosition(benefit) & 4, "FAQ before the benefits");
  const details = [...faq.querySelectorAll("details")];
  assert.equal(details.length, faqItems.length);
  details.forEach((d, i) => {
    const summary = d.querySelector(":scope > summary");
    assert.ok(summary, "summary is the first child");
    assert.equal(text(summary), faqItems[i].q);
    assert.equal(summary.querySelector("svg")?.getAttribute("aria-hidden"), "true");
    assert.ok(text(d).includes(faqItems[i].a));
  });
});

test("/: valid FAQPage JSON-LD with the same questions and answers", () => {
  const doc = home();
  const pages = [...doc.querySelectorAll('script[type="application/ld+json"]')]
    .map((s) => JSON.parse(s.textContent))
    .filter((d) => d["@type"] === "FAQPage");
  assert.equal(pages.length, 1);
  const [ld] = pages;
  assert.equal(ld["@context"], "https://schema.org");
  assert.deepEqual(
    ld.mainEntity.map((e) => [e["@type"], e.name, e.acceptedAnswer["@type"], e.acceptedAnswer.text]),
    faqItems.map(({ q, a }) => ["Question", q, "Answer", a]),
  );
});
