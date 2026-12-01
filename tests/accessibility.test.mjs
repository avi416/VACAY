import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM, VirtualConsole } from "jsdom";
import axe from "axe-core";

const root = path.resolve(".next/server/app");
const pages = readdirSync(root, { recursive: true }).filter((file) => file.endsWith(".html") && !file.includes("[") && !file.includes("_global-error") && !file.endsWith("_empty.html"));
for (const page of pages) test(`WCAG structure: ${page}`, async () => {
  // Static HTML audit only; contrast, responsive layout and keyboard interactions need a real browser.
  const dom = new JSDOM(readFileSync(path.join(root, page), "utf8"), { runScripts: "outside-only", virtualConsole: new VirtualConsole() });
  try {
    dom.window.eval(axe.source);
    const result = await dom.window.axe.run(dom.window.document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
      rules: { "color-contrast": { enabled: false } },
    });
    assert.equal(result.violations.length, 0, JSON.stringify(result.violations.map(({ id, nodes }) => ({ id, elements: nodes.map((node) => node.html) }))));
  } finally { dom.window.close(); }
});
