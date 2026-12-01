// Fonts v4: Google Sans (SIL OFL) via next/font/google, downloaded at build time and self-hosted.
// The old families are gone and no page calls Google Fonts at runtime.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { TOKENS_PATH } from "./design-tokens.mjs"; // updated 2026-12-01: the internal tokens or their published copy

const walk = (dir) => readdirSync(dir, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => path.join(entry.parentPath, entry.name).replaceAll("\\", "/"));
// Built from parts so this file does not match itself.
// updated 2026-11-30: the first name must not follow a letter, so identifiers like visibleOnly (E4-02) are not a font name.
const OLD = new RegExp(["(?<![a-z])le" + "on", "pol" + "in", "pfen" + "nig"].join("|"), "i");
const GOOGLE = new RegExp(["fonts\\.google" + "apis\\.com", "fonts\\.gst" + "atic\\.com"].join("|"), "i");
const ROOT_FILES = ["package.json", "next.config.ts", "README.md", TOKENS_PATH];
const PRELOAD_BUDGET = 120_000; // bytes, all preloaded woff2 files together
const built = existsSync(".next/server/app");

test("no file or file name in src, public, tests or the root config mentions the old font families", () => {
  const files = [...walk("src"), ...walk("public"), ...walk("tests"), ...ROOT_FILES.filter((file) => existsSync(file))];
  assert.deepEqual(files.filter((file) => OLD.test(path.basename(file))), []);
  const text = files.filter((file) => /\.(c?m?[jt]sx?|json|css|md|txt|svg)$/i.test(file));
  assert.deepEqual(text.filter((file) => OLD.test(readFileSync(file, "utf8"))), []);
});

test("Google Sans loads through next/font/google: hebrew + latin only, variable, no italic, with its licence", () => {
  const fonts = readFileSync("src/app/fonts.ts", "utf8");
  assert.match(fonts, /import \{ Google_Sans \} from "next\/font\/google"/);
  assert.doesNotMatch(fonts, /next\/font\/local/);
  assert.match(fonts, /subsets: \["hebrew", "latin"\]/);
  assert.match(fonts, /style: "normal"/);
  assert.doesNotMatch(fonts, /italic|weight:|axes:/);
  assert.match(fonts, /variable: "--font-brand"/);
  assert.match(fonts, /display: "swap"/);
  assert.match(readFileSync("src/app/fonts/licenses/GoogleSans-OFL.txt", "utf8"), /SIL Open Font License, Version 1\.1/);
  const globals = readFileSync("src/app/globals.css", "utf8");
  assert.match(globals, /--font-sans: var\(--font-brand\)/);
  assert.match(globals, /--font-display: var\(--font-brand\)/);
  assert.match(globals, /font-synthesis: none/);
});

test("the built HTML and CSS self-host the fonts and never reference Google Fonts", { skip: !built && "run npm run build first" }, () => {
  const files = [...walk(".next/server/app").filter((file) => file.endsWith(".html")), ...walk(".next/static").filter((file) => file.endsWith(".css"))];
  assert.ok(files.some((file) => file.endsWith(".html")), "the scan found built pages");
  assert.deepEqual(files.filter((file) => GOOGLE.test(readFileSync(file, "utf8"))), []);
  assert.ok(walk(".next/static/media").some((file) => file.endsWith(".woff2")), "the font files are served from the site");
});

test("the preloaded font files are served from .next/static/media and stay under the budget", { skip: !built && "run npm run build first" }, () => {
  const home = readFileSync(".next/server/app/index.html", "utf8");
  const preloads = [...new Set([...home.matchAll(/\/_next\/static\/media\/([^"'?]+\.woff2)/g)].map((match) => match[1]))];
  assert.ok(preloads.length > 0, "the home page preloads its font files");
  const sizes = preloads.map((name) => statSync(path.join(".next/static/media", name)).size);
  const total = sizes.reduce((sum, size) => sum + size, 0);
  assert.ok(total < PRELOAD_BUDGET, `preloaded woff2 total ${total} bytes`);
});
