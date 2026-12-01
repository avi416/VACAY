// E4-R1 (EM HIGH 1): the client check runs with the server's provider and bucket, so a Firebase Storage photo
// passes in the browser exactly when the server would accept it.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import createLoader from "./load-source.cjs";

const load = createLoader({ "server-only": {} });
const { checkKey } = load("src/components/admin/model.ts");
const { defaults } = load("src/lib/content/defaults.ts");

const BUCKET = "vacay-demo.firebasestorage.app";
const storageSrc = `https://firebasestorage.googleapis.com/v0/b/${BUCKET}/o/content-images%2F${"a".repeat(64)}.webp?alt=media`;
const withHeroSrc = (src) => {
  const [first, ...rest] = defaults.home.hero.images;
  return { ...defaults.home, hero: { ...defaults.home.hero, images: [{ ...first, src }, ...rest] } };
};

test("a Storage photo passes the client check with provider=firebase and its bucket", () => {
  assert.deepEqual(checkKey("home", withHeroSrc(storageSrc), { provider: "firebase", storageBucket: BUCKET }), []);
});

test("the same Storage photo is rejected without the bucket, with another bucket, or with provider=local", () => {
  for (const options of [undefined, { provider: "local" }, { provider: "firebase" }, { provider: "firebase", storageBucket: "other-bucket.appspot.com" }]) {
    const issues = checkKey("home", withHeroSrc(storageSrc), options);
    assert.ok(issues.some((issue) => /images\[0\]\.src/.test(issue.path)), JSON.stringify({ options, issues }));
  }
});

// E4-R1 (content reviewer): an upload of this visit that a saved draft refers to is never deleted, so "ביטול השינויים" can bring it back.
test("savedUploads finds only the uploads a saved collection refers to (exact src)", () => {
  const { savedUploads } = load("src/components/admin/model.ts");
  const a = "/uploads-dev/aaaaaaaaaaaa.webp";
  const b = "/uploads-dev/bbbbbbbbbbbb.webp";
  const prefix = "/uploads-dev/aaaa";
  const saved = withHeroSrc(a);
  assert.deepEqual(savedUploads([a, b, prefix], saved), [a]);
  assert.deepEqual(savedUploads(new Set([b]), saved), []);
  assert.deepEqual(savedUploads([a], undefined), []);
});

test("save() drops saved uploads from the deletable set before discardUpload can see them", () => {
  const screen = readFileSync("src/components/admin/AdminScreen.tsx", "utf8");
  assert.match(screen, /for \(const src of savedUploads\(uploads, data\[key\]\)\) uploads\.delete\(src\);/);
  assert.match(screen, /if \(!uploads\.delete\(src\)\) return;/, "discardUpload deletes only what is still in `uploads`");
});

test("the admin page passes the repository's provider and FIREBASE_STORAGE_BUCKET to the screen", () => {
  const page = readFileSync("src/app/admin/page.tsx", "utf8");
  assert.match(page, /provider: getRepository\(\)\.name, storageBucket: process\.env\.FIREBASE_STORAGE_BUCKET/);
  assert.match(page, /validate=\{validate\}/);
});
