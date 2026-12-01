import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

// Inspect emitted CSS, not source imports: Next can split and reorder bundles.
const app = path.resolve(".next/server/app");
// Dynamic route templates are PPR shells, not rendered pages. The concrete
// article HTML files below and the live HTTP checks cover their actual buttons.
const pages = readdirSync(app, { recursive: true }).filter(file => file.endsWith(".html") && !file.includes("_global-error") && !file.includes("[") && !file.endsWith("_empty.html"));

test("production pages were generated before checking the button cascade", () => {
  assert.ok(pages.length >= 3, "Run npm run build before npm run test:buttons");
});

for (const file of pages) {
  test(`${file}: button styles beat the reset while layout utilities still win`, () => {
    const html = readFileSync(path.join(app, file), "utf8");
    const buttons = [...html.matchAll(/<button\b[^>]*>/g)];
    assert.ok(buttons.length > 0);
    for (const [tag] of buttons) {
      if (tag.includes('data-cookie-settings="true"')) continue; // Footer text control intentionally has no pill or hover.
      assert.match(tag, /class="[^"]*\b[\w-]+_button\b/, `Button bypasses the shared component: ${tag}`);
    }
    for (const [tag] of html.matchAll(/<(?:button|a|summary)\b[^>]*>/g)) {
      const classes = tag.match(/class="([^"]*)"/)?.[1] ?? "";
      if (/\b[\w-]+_button\b/.test(classes)) {
        assert.doesNotMatch(classes, /\brounded(?:-|\[|\s|$)/, `Local radius overrides the shared pill: ${tag}`);
      }
    }
    const links = [...html.matchAll(/<link\b[^>]*>/g)]
      .filter(match => /rel="stylesheet"/.test(match[0]))
      .map(match => match[0].match(/href="([^"?]+\.css)(?:\?[^"]*)?"/)?.[1])
      .filter(Boolean);
    assert.ok(links.length > 0, "Expected production stylesheets");
    const layers = [];
    let hasButtonStyles = false;
    for (const link of links) {
      const css = readFileSync(path.resolve(".next", link.replace(/^\/_next\//, "")), "utf8");
      hasButtonStyles ||= /_button\{/.test(css);
      if (/_button\{/.test(css)) {
        assert.match(css, /_button\{[^}]*border-radius:var\(--radius-button,\s*9999px\)/,
          "Every button must use the same pill radius regardless of its size");
      }
      for (const declaration of css.matchAll(/@layer\s+([\w.,\s-]+)[;{]/g)) {
        for (const name of declaration[1].split(",").map(name => name.trim())) {
          if (!layers.includes(name)) layers.push(name);
        }
      }
    }
    assert.ok(hasButtonStyles, "Expected the shared button stylesheet");
    assert.deepEqual(layers.filter(name => ["properties", "theme", "base", "components", "utilities"].includes(name)),
      ["properties", "theme", "base", "components", "utilities"],
      "Reset rules must not override button padding, colors, font or radius");
  });
}
