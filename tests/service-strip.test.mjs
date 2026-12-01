// The services band after the original word band: a full-width tilted strip of icon + text links with even
// space between, two identical runs for a seamless loop, one exposed copy of the links, a pause toggle, no motion when reduced.
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { JSDOM } from "jsdom";
import createLoader from "./load-source.cjs";

const load = createLoader({
  "next/link": { __esModule: true, default: ({ href, ...props }) => createElement("a", { ...props, href: String(href) }) },
});
const { ServiceStrip } = load("src/components/sections/ServiceStrip.tsx");
const { services } = load("src/content/shared.ts");
const css = readFileSync("src/components/sections/service-strip.module.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const render = (props) => new JSDOM(renderToStaticMarkup(createElement(ServiceStrip, props))).window.document;
const rule = (selector) => {
  const start = css.indexOf(`\n${selector} {`);
  return start < 0 ? "" : css.slice(start, css.indexOf("}", start));
};

for (const props of [{}, { title: "מה תרצו לשלב בחופשה?" }]) {
  test(`one focusable, exposed copy of the six links with icons (${props.title ? "title" : "plain"})`, () => {
    const doc = render(props);
    const lists = doc.querySelectorAll("ul");
    assert.equal(lists.length, 4, "two runs, each the services twice");
    const exposed = [...doc.querySelectorAll("a")].filter((a) => !a.closest("[aria-hidden=true], [inert]"));
    assert.deepEqual(exposed.map((a) => a.textContent), services.map((s) => s.label));
    assert.deepEqual(exposed.map((a) => a.getAttribute("href")), services.map((s) => s.href));
    for (const a of exposed) assert.equal(a.firstElementChild.tagName, "svg", "the icon comes before the text");
    // Owner: the Lucide icons, stroke 2, 1em, hidden from assistive tech.
    const byLabel = { "טיסות": "plane", "מלונות": "bed-double", "השכרת רכב": "car", "העברות": "bus", "הופעות וכדורגל": "tickets", "חופשות סקי": "snowflake" };
    for (const a of exposed) {
      const svg = a.firstElementChild;
      assert.ok(svg.classList.contains(`lucide-${byLabel[a.textContent]}`), a.textContent);
      assert.equal(svg.getAttribute("stroke-width"), "2");
      assert.equal(svg.getAttribute("width"), "1em");
      assert.equal(svg.getAttribute("aria-hidden"), "true");
    }
    for (const list of [...lists].slice(1)) {
      assert.equal(list.getAttribute("aria-hidden"), "true");
      assert.ok(list.hasAttribute("inert"));
      for (const a of list.querySelectorAll("a")) assert.equal(a.getAttribute("tabindex"), "-1");
    }
  });
}

test("two identical runs; no separators, the same trailing space after every item", () => {
  const doc = render({});
  const runs = doc.querySelectorAll("[data-paused] > div");
  assert.equal(runs.length, 2);
  const strip = (html) => html.replace(/ aria-hidden="true"| inert=""| tabindex="-1"/g, "");
  assert.equal(strip(runs[0].innerHTML), strip(runs[1].innerHTML));
  for (const li of doc.querySelectorAll("li")) assert.equal(li.children.length, 1, "only the link, no mark");
  assert.match(rule(".item"), /padding-inline-end: var\(--space-l\)/);
  assert.doesNotMatch(css, /\.mark\b/);
});

test("a pause toggle outside the band with type, aria-controls, aria-pressed and a constant Hebrew label", () => {
  const doc = render({});
  const button = doc.querySelector("button");
  assert.equal(button.getAttribute("type"), "button");
  assert.equal(button.getAttribute("aria-pressed"), "false");
  assert.equal(button.getAttribute("aria-label"), "עצירת התנועה");
  assert.equal(button.getAttribute("aria-controls"), doc.querySelector("[data-paused]").id);
  assert.equal(button.closest(".band"), null);
  assert.ok(button.closest(".rail"), "the disc tilts with the band, on its axis");
});

test("full width and tilted, clipped so the page never scrolls sideways; only transform moves", () => {
  const outer = render({}).body.firstElementChild;
  assert.doesNotMatch(outer.className, /max-w-page/);
  assert.match(rule(".stage"), /overflow: hidden/);
  assert.match(rule(".rail"), /inline-size: calc\(100% \+ 4rem\);\s*margin-inline: -2rem;[\s\S]*transform: rotate\(-1\.2deg\)/);
  const keyframes = css.match(/@keyframes service-marquee\s*\{([\s\S]*?)\n\}/)[1];
  assert.deepEqual([...keyframes.matchAll(/([\w-]+):/g)].map(([, p]) => p), ["transform", "transform"]);
  assert.match(css, /animation: service-marquee var\(--service-marquee-duration\) linear infinite/);
  assert.match(css, /\.track\[data-paused="true"\], \.band:hover \.track \{ animation-play-state: paused; \}/);
  assert.match(css, /\.band:focus-within \.track \{ animation: none; \}/);
  assert.match(rule(".link"), /text-decoration: none/);
});

test("reduced motion (media query and data-motion): no animation and no button", () => {
  const media = css.match(/@media \(prefers-reduced-motion: reduce\)\s*\{([\s\S]*?)\n\}/)?.[1] ?? "";
  assert.match(media, /\.track \{ animation: none; \}/);
  assert.match(media, /\.toggle \{ display: none; \}/);
  assert.match(css, /html\[data-motion="reduce"\]\) \.track \{ animation: none; \}/);
  assert.match(css, /html\[data-motion="reduce"\]\) \.toggle \{ display: none; \}/);
});
