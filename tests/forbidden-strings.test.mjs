import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

// Patterns are built from parts so this file does not match itself.
const join = (...parts) => parts.join("");
const FORBIDDEN_PARTS = [join("a", "kd"), join("fire", "base"), join("googletag", "manager"), join("connect\\.", "facebook"), join("kf", "ir"), join("mosco", "vich")];
const FORBIDDEN = new RegExp(FORBIDDEN_PARTS.join("|"), "i");
// E4 owner mandate 2026-11-30: Firebase preparation (disabled) is now required, so the word is allowed only in the
// admin and content layers and their tests. AKD's project id stays banned everywhere through NEVER below.
const FIREBASE_OK = /^(src\/lib\/(admin|content|firebase)\/|src\/lib\/images\/firebase-storage\.ts$|src\/lib\/video\/store\.ts$|tests\/video-upload\.test\.mjs$|src\/app\/admin\/|src\/components\/admin\/|tests\/(admin|content|firebase|rules)[-\w]*\.test\.mjs$|tests\/removed-images\.mjs$|next\.config\.ts$|package\.json$|\.gitignore$|src\/content\/legal\.json$|src\/content\/firebase-only\.json$)/;
// updated 2026-12 (cruises hero video): + the video store and its test (the same Storage bucket as the images).
// updated 2026-12-01 (owner): the privacy policy discloses Google Firebase as a processor abroad (legal.test pins it to one mention).
// updated 2026-12-01 (E9-B): + the CONTENT_FIREBASE_ONLY build guard (next.config.ts) and the manifest helper.
// updated 2026-12-01 (E9-B cleanup): + src/content/firebase-only.json, the manifest the cleanup writes (its `firebaseOnly` key).
// E4-06 adds src/lib/firebase; E4-08 adds package.json (the deps and the test:rules script) and .gitignore (the emulator logs) above.
const FORBIDDEN_NO_FIREBASE = new RegExp(FORBIDDEN_PARTS.filter((part) => part !== join("fire", "base")).join("|"), "i");
// Leftovers that must never appear anywhere, with no exception: AKD's Firebase project id, its Meta Pixel id, the studio owner's name.
const NEVER = new RegExp([join("a", "kd-studio-project"), join("451905", "9641640862"), join("kf", "ir"), join("mosco", "vich")].join("|"), "i");

const TEXT = /\.(c?m?[jt]sx?|json|css|md|txt|svg|xml|webmanifest|html)$/i;
const ROOT_FILES = ["package.json", "next.config.ts", "tsconfig.json", "eslint.config.mjs", "vercel.json", ".vercelignore", ".gitignore", ".env.example", "README.md", "AGENTS.md"];
// Tests that assert the AKD/tracking strings are ABSENT from the site; the word in their regex or title is the check itself.
const NEGATIVE_ASSERTIONS = new Set(["tests/forbidden-strings.test.mjs", "tests/geo.test.mjs", "tests/legal.test.mjs", "tests/page-structure.test.mjs", "tests/pages-catalog.test.mjs", "tests/pages-home-about.test.mjs", "tests/seo.test.mjs"]);

// Owner decision: the footer build credit is the one allowed AKD mention. Only these exact strings, only in this file;
// anything else in it (Firebase, ids, other akd- names) still fails. Longest first, so the bare word goes last.
const ALLOWED = new Map([["src/components/layout/SiteFooter.tsx", ["akd-web-studio.com", "akd-logo-white.png", "AKD Studio", "AKD"]]]);
const ALLOWED_PUBLIC = new Set(["public/images/logo/akd-logo-white.png"]);
const read = (file) => (ALLOWED.get(file) ?? []).reduce((text, allowed) => text.replaceAll(allowed, ""), readFileSync(file, "utf8"));

const walk =(dir) => readdirSync(dir, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => path.relative(".", path.join(entry.parentPath, entry.name)).replaceAll("\\", "/"));

const scanned = [...[...walk("src"), ...walk("public"), ...walk("tests")].filter((file) => TEXT.test(file)), ...ROOT_FILES.filter((file) => existsSync(file))];
const hits = (pattern, files) => files.filter((file) => (pattern === FORBIDDEN && FIREBASE_OK.test(file) ? FORBIDDEN_NO_FIREBASE : pattern).test(read(file)));
const rawHits = (pattern, files) => files.filter((file) => pattern.test(readFileSync(file, "utf8")));

test("TC-E1-009 / TC-E1-010 no AKD, Firebase, tracking or studio-owner strings in src, public, tests or the root config", () => {
  assert.ok(scanned.some((file) => file.startsWith("src/")) && scanned.some((file) => file.startsWith("tests/")), "the scan found files");
  assert.deepEqual(hits(FORBIDDEN, scanned.filter((file) => !NEGATIVE_ASSERTIONS.has(file))), []);
  assert.deepEqual(rawHits(NEVER, scanned.filter((file) => file !== "tests/forbidden-strings.test.mjs")), []);
});

test("the AKD build credit is allowed only in the footer, and the allowlist entries are still in use", () => {
  for (const [file, allowed] of ALLOWED) for (const text of allowed) assert.ok(readFileSync(file, "utf8").includes(text), `${file}: ${text}`);
  for (const file of ALLOWED_PUBLIC) assert.ok(existsSync(file), file);
});

test("TC-E1-009 no file under public carries a forbidden name", () => {
  assert.deepEqual(walk("public").filter((file) => !ALLOWED_PUBLIC.has(file) && FORBIDDEN.test(path.basename(file))), []);
});

test("TC-E1-013 the AKD root config, scripts, docs and create-next-app leftovers are gone", () => {
  // updated 2026-11-30: E4 mandate adds the Firebase preparation files (firebase.json, .firebaserc.example,
  // firestore.rules, storage.rules, firestore.indexes.json) and only these two scripts.
  const removed = [".firebaserc", "dependency-audit.json",
    "public/file.svg", "public/globe.svg", "public/next.svg", "public/vercel.svg", "public/window.svg", join("tests/fixtures/a", "kd-icons.json")];
  assert.deepEqual(removed.filter((file) => existsSync(file)), []);
  const SCRIPTS_OK = new Set(["firebase-seed.mjs", "set-admin-claim.mjs", "migrate-to-firebase.mjs", "cleanup-local-content.mjs", "apply-client-update-2026-12.mjs"]); // updated 2026-12-02: + the one-time client update script (update.md part 9) // E9-B: + the Firebase-only cleanup // updated 2026-12-01: + the E9 migration (P-D8)
  assert.deepEqual(existsSync("scripts") ? readdirSync("scripts").filter((file) => !SCRIPTS_OK.has(file)) : [], []);
  // updated 2026-11-30: E4 mandate adds the project docs; the old AKD docs stay banned (only these files may exist).
  const DOCS_OK = new Set(["architecture.md", "customer-guide-he.md", "deployment.md", "firebase-activation.md", "testing.md", "design-tokens.json", "firebase-sync.md"]); // updated 2026-12-01: + the published design tokens; + the E9 Firebase sync guide
  assert.deepEqual(existsSync("docs") ? readdirSync("docs").filter((file) => !DOCS_OK.has(file)) : [], []);
});
