// E4-14c (baseline HDR-A2 amendment 2026-11-30, compensating control 1): the admin runs with 'unsafe-inline'
// scripts and no nonce, so the admin code must hold no HTML or code-evaluation sink. Expected: 0.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const ROOTS = ["src/app/admin", "src/components/admin"];
const SINK = /dangerouslySetInnerHTML|innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(|new Function/;

const files = (dir) => readdirSync(dir, { withFileTypes: true, recursive: true })
  .filter((entry) => entry.isFile() && /\.(?:[cm]?[jt]sx?)$/.test(entry.name))
  .map((entry) => join(entry.parentPath, entry.name));

// Blanks comments, keeps line numbers. shortcut: a "//" or "/*" inside a string literal also counts as a comment;
// that can only hide a sink sitting on the same line after such a string, which review would still catch.
const stripComments = (code) =>
  code.replace(/\/\*[\s\S]*?\*\//g, (block) => block.replace(/[^\n]/g, " ")).replace(/(^|[^:"'`])\/\/.*$/gm, "$1");

function findSinks(roots = ROOTS) {
  return roots.flatMap(files).flatMap((file) =>
    stripComments(readFileSync(file, "utf8")).split("\n")
      .map((line, i) => SINK.test(line) && `${file}:${i + 1}: ${line.trim()}`).filter(Boolean));
}

test("the detector finds a sink in code and ignores one in a comment", () => {
  assert.ok(SINK.test(stripComments('el.innerHTML = x;')));
  assert.ok(SINK.test(stripComments('<div dangerouslySetInnerHTML={{ __html: x }} />')));
  assert.ok(!SINK.test(stripComments('// never use dangerouslySetInnerHTML here')));
  assert.ok(!SINK.test(stripComments('/* no innerHTML\n or eval( */ const a = 1;')));
  assert.ok(SINK.test(stripComments('const url = "https://x"; eval(code);')), "a URL is not a comment");
});

test("admin code has no HTML or code-evaluation sink (expected 0)", () => {
  assert.ok(files("src/app/admin").length > 0 && files("src/components/admin").length > 0, "scanned roots exist");
  assert.deepEqual(findSinks(), []);
});
