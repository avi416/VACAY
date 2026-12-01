// E9: scripts/migrate-to-firebase.mjs against the local emulators only (`npm run test:migrate`, project demo-vacay).
// Skipped in the plain `npm test`, which runs without an emulator. The script runs as a child process with a controlled
// env (never .env.local) and writes its backups to a temp dir.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, describe, test } from "node:test";
import { deleteApp, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";
import createLoader from "./load-source.cjs";
import { firebaseOnlyManifest } from "./removed-images.mjs";

const HAS_EMULATOR = Boolean(process.env.FIRESTORE_EMULATOR_HOST && process.env.FIREBASE_STORAGE_EMULATOR_HOST);
const SCRIPT = path.resolve("scripts/migrate-to-firebase.mjs");
const BUCKET = "bkt-sentinel-e9.appspot.com";
// Sentinel values: none of them may appear in the script's output.
const ENV = {
  NODE_ENV: "development",
  FIREBASE_PROJECT_ID: "demo-vacay",
  FIREBASE_WEB_API_KEY: "web-key-sentinel-7f3a91",
  FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099",
  FIREBASE_STORAGE_BUCKET: BUCKET,
  // Set (empty) so a .env.local in the checkout never fills them: the shell's env wins over env files.
  FIREBASE_CLIENT_EMAIL: "",
  FIREBASE_PRIVATE_KEY: "",
};
const SECRET_VALUES = [ENV.FIREBASE_PROJECT_ID, ENV.FIREBASE_WEB_API_KEY, BUCKET];

// E9-B: after cleanup:local-content the migrated local images are gone, so there is nothing left to migrate.
describe("migrate-to-firebase (emulator)", { skip: !HAS_EMULATOR ? "no emulator: run `npm run test:migrate`" : firebaseOnlyManifest() ? "firebase-only: the content is migrated" : false }, () => {
  const load = createLoader();
  const { defaults } = load("src/lib/content/defaults.ts");
  const { CONTENT_KEYS } = load("src/lib/content/types.ts");
  const { validateDoc } = load("src/lib/content/schema.ts");
  const { storageImageName } = createLoader({ "server-only": {}, "@/lib/firebase/admin": {} })("src/lib/images/firebase-storage.ts");
  const backupDir = fs.mkdtempSync(path.join(os.tmpdir(), "mig-backup-"));
  const outputs = [];
  let app, db, bucket, saved;

  const run = (...args) => {
    const env = { ...process.env, ...ENV };
    const result = spawnSync(process.execPath, [SCRIPT, "--backup-dir", backupDir, ...args], { env, encoding: "utf8" });
    outputs.push(result.stdout, result.stderr);
    return result;
  };
  const backups = () => fs.readdirSync(backupDir).filter((name) => name.endsWith(".json")).sort();
  const imageCount = async () => (await bucket.getFiles({ prefix: "content-images/" }))[0].length;
  const contentCount = async () => (await db.collection("content").get()).size;
  const expectedNames = () => {
    const srcs = new Set();
    (function walk(value) {
      if (Array.isArray(value)) return value.forEach(walk);
      if (!value || typeof value !== "object") return;
      if (typeof value.src === "string" && /^\/images\/.+\.(webp|png)$/.test(value.src)) srcs.add(value.src);
      Object.values(value).forEach(walk);
    })(defaults);
    return new Set([...srcs].map((src) => createHash("sha256").update(fs.readFileSync(path.join("public", src))).digest("hex").slice(0, 12)));
  };

  before(async () => {
    saved = { ...process.env };
    Object.assign(process.env, ENV);
    app = initializeApp({ projectId: "demo-vacay" }, "e9-migrate-test");
    db = getFirestore(app);
    bucket = getStorage(app).bucket(BUCKET);
    for (const name of ["content", "content-history", "site"]) await db.recursiveDelete(db.collection(name));
    await bucket.deleteFiles({ prefix: "content-images/" }).catch(() => {});
    await db.doc("site/home").set({ title: "their old home" });
    await db.doc("site/home/sections/hero").set({ text: "nested" });
  });
  after(async () => {
    for (const key of Object.keys(process.env)) if (!(key in saved)) delete process.env[key];
    Object.assign(process.env, saved);
    await deleteApp(app);
    fs.rmSync(backupDir, { recursive: true, force: true });
  });

  test("a doc over DOC_MAX_BYTES aborts with no writes", async () => {
    const { migrate } = await import("../scripts/migrate-to-firebase.mjs");
    const content = { ...defaults, testimonials: [{ id: "big", name: "x", destination: "x", text: "x".repeat(300 * 1024), order: 0, visible: true }] };
    await assert.rejects(migrate({ args: ["--write", "--backup-dir", backupDir], log: () => {}, content }), /DOC_MAX|גדול מדי|Validation failed/);
    assert.equal(await contentCount(), 0);
    assert.equal(await imageCount(), 0);
  });

  test("dry-run writes nothing except the backup file", async () => {
    const before = backups().length;
    const result = run();
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /dry-run/);
    assert.match(result.stdout, /אין שגיאות \(no errors\)\n$/);
    for (const key of CONTENT_KEYS) assert.match(result.stdout, new RegExp(`^  ${key}: תמונות \\d+ חדשות / \\d+ קיימות \\(images new/present\\), [\\d.]+KB/256KB, ייווצר v1 \\(new\\)$`, "m"));
    assert.equal(backups().length, before + 1);
    assert.equal(await contentCount(), 0);
    assert.equal(await imageCount(), 0);
    assert.ok(await db.doc("site/home").get().then((s) => s.exists));
  });

  test("--write uploads each image once; a second run uploads 0", async () => {
    const names = expectedNames();
    const first = run("--write");
    assert.equal(first.status, 0, first.stderr);
    assert.match(first.stdout, new RegExp(`\\(uploaded ${names.size} images\\)`));
    const files = (await bucket.getFiles({ prefix: "content-images/" }))[0];
    assert.deepEqual(new Set(files.map((file) => file.name.slice("content-images/".length).replace(/\.(webp|png)$/, ""))), names);
    const [meta] = await files[0].getMetadata();
    assert.equal(meta.cacheControl, "public, max-age=31536000, immutable");
    assert.match(meta.contentType, /^image\/(webp|png)$/);
    const second = run("--write");
    assert.equal(second.status, 0, second.stderr);
    assert.match(second.stdout, /\(uploaded 0 images\)/);
    assert.match(second.stdout, /הוחלף v1->v2 \(replaced\)/);
    assert.equal(await imageCount(), names.size);
  });

  test("every content/<key> validates and every raster src points at content-images/", async () => {
    for (const key of CONTENT_KEYS) {
      const doc = (await db.doc(`content/${key}`).get()).data();
      assert.equal(doc.version, 2);
      assert.equal(doc.draft, null);
      assert.equal(validateDoc(key, doc, { provider: "firebase", storageBucket: BUCKET }).ok, true, key);
      (function walk(value) {
        if (Array.isArray(value)) return value.forEach(walk);
        if (!value || typeof value !== "object") return;
        if (typeof value.src === "string" && !/\.svg$|^data:/.test(value.src)) {
          assert.ok(storageImageName(value.src), `${key}: ${value.src}`);
          assert.equal(typeof value.width, "number");
          assert.equal(typeof value.height, "number");
          assert.equal(typeof value.alt, "string");
        }
        Object.values(value).forEach(walk);
      })(doc.published.data);
    }
  });

  test("site/* stays unless --remove-old, which deletes it after a backup", async () => {
    assert.ok((await db.doc("site/home").get()).exists);
    const content = (await db.doc("content/settings").get()).data().version;
    const before = backups().length;
    const removed = run("--remove-old");
    assert.equal(backups().length, before + 1, "backup first");
    assert.equal(removed.status, 0, removed.stderr);
    assert.equal((await db.collection("site").listDocuments()).length, 0);
    assert.equal((await db.doc("content/settings").get()).data().version, content, "--remove-old writes no content");
    const last = JSON.parse(fs.readFileSync(path.join(backupDir, backups().at(-1)), "utf8"));
    assert.equal(last.collections.site.home.data.title, "their old home");
    assert.equal(last.collections.site.home.collections.sections.hero.data.text, "nested");
  });

  test("refuses without FIREBASE_STORAGE_BUCKET or with one emulator only", () => {
    const env = { ...process.env, ...ENV, FIREBASE_STORAGE_BUCKET: "" };
    const noBucket = spawnSync(process.execPath, [SCRIPT, "--backup-dir", backupDir], { env, encoding: "utf8" });
    assert.notEqual(noBucket.status, 0);
    assert.match(noBucket.stderr, /FIREBASE_STORAGE_BUCKET/);
    const oneEmulator = spawnSync(process.execPath, [SCRIPT], { env: { ...env, FIREBASE_STORAGE_EMULATOR_HOST: "" }, encoding: "utf8" });
    assert.notEqual(oneEmulator.status, 0);
    outputs.push(noBucket.stdout, noBucket.stderr, oneEmulator.stdout, oneEmulator.stderr);
  });

  test("no env value appears in the output", () => {
    const all = outputs.join("\n");
    assert.ok(all.length > 0);
    for (const value of SECRET_VALUES) assert.equal(all.includes(value), false, "an env value leaked");
  });
});
