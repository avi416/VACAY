// /vacations "המלצות": real testimonials only, so the section is hidden until the list has one.
import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { JSDOM } from "jsdom";
import createLoader from "./load-source.cjs";

const load = createLoader();
const { Testimonials } = load("src/components/sections/Testimonials.tsx");
const { testimonials } = load("src/content/testimonials.ts");
const render = (props) => new JSDOM(renderToStaticMarkup(createElement(Testimonials, props))).window.document;

test("no testimonial is invented: the content list ships empty", () => {
  assert.deepEqual(testimonials, []);
});

test("an empty list renders nothing at all", () => {
  assert.equal(renderToStaticMarkup(createElement(Testimonials, {})), "");
  assert.equal(renderToStaticMarkup(createElement(Testimonials, { items: [] })), "");
});

test("one testimonial renders the section: h2, quote, first name and destination on an edge rule", () => {
  const doc = render({ items: [{ name: "דנה", destination: "יוון", text: "חופשה מושלמת." }] });
  const section = doc.querySelector("section[aria-labelledby=testimonials-title]");
  assert.ok(section);
  assert.equal(section.querySelector("h2#testimonials-title").textContent, "המלצות");
  const item = section.querySelector("ul > li");
  assert.match(item.className, /\bborder-t\b/);
  assert.match(item.className, /\bborder-edge\b/);
  assert.equal(item.querySelector("figure > blockquote").textContent, "חופשה מושלמת.");
  assert.equal(item.querySelector("figcaption").textContent, "דנה, יוון");
});
