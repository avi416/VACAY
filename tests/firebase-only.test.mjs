// E9-B: the CONTENT_FIREBASE_ONLY=1 switch (pure units, always) and scripts/cleanup-local-content.mjs (emulator only:
// `npm run test:firebase-only`). The cleanup only ever runs --write on a temp copy of the repo files (--root), with a
// controlled env (never .env.local).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, describe, test } from "node:test";
import { deleteApp, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import createLoader from "./load-source.cjs";
import { firebaseOnlyManifest } from "./removed-images.mjs";

const nextCache = { cacheTag: () => {}, cacheLife: () => {}, updateTag: () => {} };
const FULL_CONFIG = {
  CONTENT_PROVIDER: "firebase",
  FIREBASE_PROJECT_ID: "p",
  FIREBASE_WEB_API_KEY: "k",
  FIREBASE_CLIENT_EMAIL: "e",
  FIREBASE_PRIVATE_KEY: "pk",
  FIREBASE_STORAGE_BUCKET: "b",
};
const SWITCH_ENV = ["CONTENT_FIREBASE_ONLY", "NODE_ENV", ...Object.keys(FULL_CONFIG)];

/** Runs fn with exactly these switch-related env values (the rest untouched), then restores them. */
async function withEnv(values, fn) {
  const saved = Object.fromEntries(SWITCH_ENV.map((name) => [name, process.env[name]]));
  for (const name of SWITCH_ENV) delete process.env[name];
  Object.assign(process.env, values);
  try {
    return await fn();
  } finally {
    for (const [name, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  }
}

const quiet = async (fn) => {
  const original = console.error;
  console.error = () => {};
  try {
    return await fn();
  } finally {
    console.error = original;
  }
};

const UPDATED = "2026-12-01T10:00:00.000Z";
const { defaults } = createLoader()("src/lib/content/defaults.ts");
const docOf = (key, data) => ({ schemaVersion: 1, key, version: 1, published: data === null ? null : { data, updatedAt: UPDATED }, draft: null });
/** index.ts with the Firebase provider replaced by `get`. */
const loadIndex = (get) =>
  createLoader({ "next/cache": nextCache, "./firebase-provider": { createFirebaseProvider: () => ({ name: "firebase", writable: true, get, put: async () => 1 }) } })(
    "src/lib/content/index.ts",
  );

describe("CONTENT_FIREBASE_ONLY=1 (units)", () => {
  test("a missing doc errors: no defaults on the public read or the admin draft", () =>
    withEnv({ ...FULL_CONFIG, CONTENT_FIREBASE_ONLY: "1" }, async () => {
      const content = loadIndex(async () => null);
      await assert.rejects(content.getPublished("places"), { code: "unavailable" });
      await assert.rejects(content.getDraft("places"), { code: "unavailable" });
      // A doc whose published copy is null is missing too.
      const unpublished = loadIndex(async (key) => docOf(key, null));
      await assert.rejects(unpublished.getPublished("places"), { code: "unavailable" });
    }));

  test("a failed read serves the last good copy; with no last good copy it errors", () =>
    withEnv({ ...FULL_CONFIG, CONTENT_FIREBASE_ONLY: "1" }, () =>
      quiet(async () => {
        let fail = false;
        const data = [{ ...defaults.places[0] }];
        const content = loadIndex(async (key) => {
          if (fail) throw new Error("ECONNRESET");
          return docOf(key, data);
        });
        assert.deepEqual(await content.getPublished("places"), data);
        fail = true;
        assert.deepEqual(await content.getPublished("places"), data, "the last good copy");
        await assert.rejects(content.getPublished("faq"), { code: "unavailable" }, "never loaded: no defaults");
      })));

  test("the switch with a wrong config is an error at runtime, never the in-code content", async () => {
    const wrong = [
      { CONTENT_FIREBASE_ONLY: "1" },
      { ...FULL_CONFIG, CONTENT_PROVIDER: "local", CONTENT_FIREBASE_ONLY: "1" },
      { ...FULL_CONFIG, FIREBASE_STORAGE_BUCKET: "", CONTENT_FIREBASE_ONLY: "1" },
    ];
    for (const env of wrong) {
      await withEnv(env, async () => {
        const content = loadIndex(async (key) => docOf(key, defaults[key]));
        assert.throws(() => content.getRepository(), { code: "not_configured" });
        await assert.rejects(content.getPublished("places"), { code: "not_configured" });
      });
    }
  });

  test("the switch off: a missing doc still shows the defaults (unchanged behaviour)", () =>
    withEnv({ ...FULL_CONFIG }, async () => {
      const content = loadIndex(async () => null);
      assert.deepEqual(await content.getPublished("places"), defaults.places);
      assert.deepEqual((await content.getDraft("places")).data, defaults.places);
    }));

  test("the production build guard fails on the switch with a wrong config, beside the existing guard", async () => {
    const { assertFirebaseOnlyConfig } = createLoader()("src/lib/admin/env.ts");
    await withEnv({ NODE_ENV: "production", CONTENT_FIREBASE_ONLY: "1", CONTENT_PROVIDER: "firebase" }, () =>
      assert.throws(assertFirebaseOnlyConfig, /CONTENT_FIREBASE_ONLY=1 needs CONTENT_PROVIDER=firebase, FIREBASE_PROJECT_ID/));
    await withEnv({ ...FULL_CONFIG, NODE_ENV: "production", CONTENT_PROVIDER: "default", CONTENT_FIREBASE_ONLY: "1" }, () =>
      assert.throws(assertFirebaseOnlyConfig, /CONTENT_FIREBASE_ONLY=1 needs/));
    await withEnv({ ...FULL_CONFIG, NODE_ENV: "production", CONTENT_FIREBASE_ONLY: "1" }, () => assert.doesNotThrow(assertFirebaseOnlyConfig));
    await withEnv({ NODE_ENV: "production" }, () => assert.doesNotThrow(assertFirebaseOnlyConfig));
    const config = fs.readFileSync("next.config.ts", "utf8");
    assert.match(config, /^assertNoDevOnlyFlagsInProduction\(\);\n(\/\/.*\n)?assertFirebaseOnlyConfig\(\);$/m);
  });

  test("after the cleanup (manifest present): CONTENT_FIREBASE_ONLY is documented and the public read has no defaults fallback", async (t) => {
    if (!firebaseOnlyManifest()) return t.skip("no src/content/firebase-only.json (cleanup:local-content not run)");
    assert.equal(firebaseOnlyManifest().firebaseOnly, true);
    assert.ok(fs.readFileSync("docs/firebase-sync.md", "utf8").includes("CONTENT_FIREBASE_ONLY"));
    await withEnv({ ...FULL_CONFIG, CONTENT_FIREBASE_ONLY: "1" }, async () => {
      await assert.rejects(loadIndex(async () => null).getPublished("places"), { code: "unavailable" });
    });
  });
});

// ---- scripts/cleanup-local-content.mjs, against the emulators ----------------------------------------------------
const HAS_EMULATOR = Boolean(process.env.FIRESTORE_EMULATOR_HOST && process.env.FIREBASE_STORAGE_EMULATOR_HOST);
const BUCKET = "bkt-sentinel-e9b.appspot.com";
// Sentinel values: none of them may appear in any output.
const ENV = {
  NODE_ENV: "development",
  FIREBASE_PROJECT_ID: "demo-vacay",
  FIREBASE_WEB_API_KEY: "web-key-sentinel-e9b-41c2",
  FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099",
  FIREBASE_STORAGE_BUCKET: BUCKET,
  // Set (empty) so an env file never fills them: the shell's env wins over env files.
  FIREBASE_CLIENT_EMAIL: "",
  FIREBASE_PRIVATE_KEY: "",
};
const SECRET_VALUES = [ENV.FIREBASE_WEB_API_KEY, BUCKET];
const COPY = ["src", "public", "scripts", "tests", "package.json"];

/** Every file under dir, as "/"-separated paths relative to it. */
const listFiles = (dir) => fs.readdirSync(dir, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => path.relative(dir, path.join(entry.parentPath, entry.name)).replaceAll("\\", "/"))
  .sort();

describe("cleanup:local-content (emulator)", { skip: !HAS_EMULATOR && "no emulator: run `npm run test:firebase-only`" }, () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "fb-only-"));
  const root = path.join(temp, "repo");
  const backupDir = path.join(temp, "backup");
  const outputs = [];
  let app, db;

  const node = (script, ...args) => {
    const result = spawnSync(process.execPath, [script, ...args], { env: { ...process.env, ...ENV }, encoding: "utf8" });
    outputs.push(result.stdout, result.stderr);
    return result;
  };
  const migrate = () => node("scripts/migrate-to-firebase.mjs", "--write", "--backup-dir", backupDir);
  const cleanup = (...args) => node("scripts/cleanup-local-content.mjs", "--root", root, ...args);

  before(async () => {
    for (const entry of COPY) fs.cpSync(entry, path.join(root, entry), { recursive: true });
    app = initializeApp({ projectId: ENV.FIREBASE_PROJECT_ID }, "fb-only-test");
    db = getFirestore(app);
    for (const doc of (await db.collection("content").get()).docs) await doc.ref.delete();
    const result = migrate();
    assert.equal(result.status, 0, result.stderr);
  });
  after(async () => {
    if (app) await deleteApp(app);
    fs.rmSync(temp, { recursive: true, force: true });
  });

  test("the preflight refuses when one key is missing, and removes nothing", async () => {
    const ref = db.collection("content").doc("home");
    const saved = (await ref.get()).data();
    await ref.delete();
    try {
      const before = listFiles(root);
      const result = cleanup("--write");
      assert.equal(result.status, 1);
      assert.match(result.stderr, /content\/home: /);
      assert.match(result.stderr, /migrate:firebase -- --write/);
      assert.match(result.stderr, /run migrate:firebase --write first/);
      assert.deepEqual(listFiles(root), before);
    } finally {
      await ref.set(saved);
    }
  });

  test("the preflight refuses a content image that is still local", async () => {
    const ref = db.collection("content").doc("places");
    const saved = (await ref.get()).data();
    const local = JSON.parse(JSON.stringify(saved));
    local.published.data[0].dialog.image.src = "/images/cards/beach.webp";
    await ref.set(local);
    try {
      const result = cleanup();
      assert.equal(result.status, 1);
      assert.match(result.stderr, /local image/);
    } finally {
      await ref.set(saved);
    }
  });

  let dryRun;
  test("dry-run (default) lists the plan and removes nothing", () => {
    const before = listFiles(root);
    const pkg = fs.readFileSync(path.join(root, "package.json"), "utf8");
    dryRun = cleanup();
    assert.equal(dryRun.status, 0, dryRun.stderr);
    assert.match(dryRun.stdout, /dry-run: nothing removed/);
    assert.match(dryRun.stdout, /scripts\/firebase-seed\.mjs/);
    assert.match(dryRun.stdout, /tests\/firebase-seed\.test\.mjs/);
    assert.match(dryRun.stdout, /src\/content\/firebase-only\.json/);
    assert.deepEqual(listFiles(root), before);
    assert.equal(fs.readFileSync(path.join(root, "package.json"), "utf8"), pkg);
  });

  test("--write on a temp copy removes exactly the planned files, keeps code-mapped images and SVGs, writes the manifest", () => {
    const before = listFiles(root);
    const planned = [...dryRun.stdout.matchAll(/^ {2}public(\/images\/\S+)$/gm)].map((match) => match[1]);
    const result = cleanup("--write");
    assert.equal(result.status, 0, result.stderr);
    const afterList = listFiles(root);
    const manifest = JSON.parse(fs.readFileSync(path.join(root, "src/content/firebase-only.json"), "utf8"));
    assert.equal(manifest.firebaseOnly, true);
    assert.deepEqual(manifest.removedImages, planned);
    assert.ok(planned.length > 0, "some images are only in the in-code content");

    const removed = before.filter((file) => !afterList.includes(file));
    const expected = ["scripts/firebase-seed.mjs", "tests/firebase-seed.test.mjs", ...planned.map((src) => `public${src}`)].sort();
    assert.deepEqual(removed, expected);
    assert.deepEqual(afterList.filter((file) => !before.includes(file)), ["src/content/firebase-only.json"]);

    // Kept: every SVG, logo and icon, and every image the site code maps itself (hires-media.ts).
    assert.ok(!removed.some((file) => /\.svg$|logo|icon|favicon/i.test(file)));
    const hires = createLoader()("src/lib/hires-media.ts");
    const mapped = new Set();
    (function walk(value, seen = new Set()) {
      if (!value || typeof value !== "object" || seen.has(value)) return;
      seen.add(value);
      if (typeof value.src === "string" && value.src.startsWith("/images/")) mapped.add(value.src);
      Object.values(value).forEach((child) => walk(child, seen));
    })(hires);
    assert.ok(mapped.size > 10);
    for (const src of mapped) assert.ok(fs.existsSync(path.join(root, "public", src)), `kept: ${src}`);

    // The seed's tests left the npm script; the rest of it is unchanged.
    const scripts = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8")).scripts;
    assert.ok(!scripts["test:rules"].includes("firebase-seed"));
    assert.match(scripts["test:rules"], /tests\/firebase-rules\.test\.mjs tests\/firebase-provider\.test\.mjs"$/);
    for (const command of ["npm run lint -- --max-warnings=0", "npx tsc --noEmit", "npm run build", "npm test", "git push"]) {
      assert.ok(result.stdout.includes(command), command);
    }
  });

  test("no env value appears in any output", () => {
    const all = outputs.join("\n");
    assert.ok(all.length > 0);
    for (const value of SECRET_VALUES) assert.ok(!all.includes(value), "an env value leaked");
  });
});
