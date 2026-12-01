import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { JSDOM } from "jsdom";
import createLoader from "./load-source.cjs";

// Vercel's ISR regeneration renders "/" with usePathname() === "/index"; the browser hydrates it as "/".
test("normalizePathname maps Vercel's ISR root path to the home route only", () => {
  const { normalizePathname } = createLoader({ "next/navigation": { usePathname: () => "/" } })("src/lib/pathname.ts");
  assert.equal(normalizePathname("/index"), "/");
  assert.equal(normalizePathname("/index/"), "/");
  assert.equal(normalizePathname("/"), "/");
  assert.equal(normalizePathname("/legal"), "/legal");
  assert.equal(normalizePathname("/services"), "/services");
  assert.equal(normalizePathname("/resources/articles/index"), "/resources/articles/index");
});

test("server render of the home route as /index matches the client render of /", () => {
  for (const pathname of ["/index", "/"]) {
    const load = createLoader({ "next/navigation": { usePathname: () => pathname } });
    const { SiteFrame } = load("src/components/layout/SiteFrame.tsx");
    const dom = new JSDOM(renderToStaticMarkup(createElement(SiteFrame, {
      header: createElement("header", null, "Site header"), footer: createElement("footer", null, "Site footer"),
    }, createElement("h1", null, "Page"))));
    try {
      assert.equal(dom.window.document.querySelector("[data-site-frame]").dataset.siteFrame, "standard");
      assert.equal(dom.window.document.querySelectorAll("header, footer").length, 2);
    } finally { dom.window.close(); }
  }
});

test("header marks the home link as current for both /index (server) and / (client)", () => {
  // Minimal Next adapters: keep DOM attributes, drop Next-only props.
  const domProps = (props, nextOnly) => Object.fromEntries(Object.entries(props).filter(([key]) => key !== "children" && !nextOnly.includes(key)));
  const link = { __esModule: true, default: (props) => createElement("a", domProps(props, ["prefetch"]), props.children) };
  const image = { __esModule: true, default: (props) => createElement("img", domProps(props, ["priority", "unoptimized"])) };
  const homeLinks = {};
  for (const pathname of ["/index", "/"]) {
    const load = createLoader({ "next/navigation": { usePathname: () => pathname }, "next/link": link, "next/image": image });
    const { SiteHeader } = load("src/components/layout/SiteHeader.tsx");
    const dom = new JSDOM(renderToStaticMarkup(createElement(SiteHeader, { brand: { name: "VACAY", logo: { src: "", alt: "" } }, services: [] })));
    try {
      const current = [...dom.window.document.querySelectorAll('a[aria-current="page"]')].map((a) => a.getAttribute("href"));
      assert.ok(current.length > 0 && current.every((href) => href === "/"), `${pathname}: only home links are current, got ${JSON.stringify(current)}`);
      homeLinks[pathname] = current;
    } finally { dom.window.close(); }
  }
  assert.deepEqual(homeLinks["/index"], homeLinks["/"]);
});

test("header links detect the page being viewed (scroll to top instead of a no-op navigation)", () => {
  const { isCurrentPage } = createLoader({ "next/navigation": { usePathname: () => "/" } })("src/lib/pathname.ts");
  assert.equal(isCurrentPage("/", "/"), true);
  assert.equal(isCurrentPage("/", "/index"), true);
  assert.equal(isCurrentPage("/work", "/work"), true);
  assert.equal(isCurrentPage("/work/", "/work"), true);
  assert.equal(isCurrentPage("/work", "/"), false);
  assert.equal(isCurrentPage("/", "/work"), false);
  assert.equal(isCurrentPage("/services#websites", "/services"), false);
  assert.equal(isCurrentPage("/contact?ref=header", "/contact"), false);
});

// design-spec v2.2 S6: no floating "back to home" button; the header logo, nav and footer lead home.
test("the layout renders no floating return button", () => {
  assert.doesNotMatch(readFileSync("src/app/layout.tsx", "utf8"), /PageReturn/);
});
