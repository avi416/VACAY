// E4-08: Firestore and Storage rules and the seed script, against the local emulators only (`npm run test:rules`).
// Skipped in the plain `npm test`, which runs without an emulator.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { after, before, describe, test } from "node:test";
import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { setLogLevel } from "firebase/firestore";
import createLoader from "./load-source.cjs";

setLogLevel("silent"); // the expected PERMISSION_DENIED errors are asserted, not logged

const PROJECT = "demo-vacay"; // a `demo-` project id never reaches a real project
const HAS_EMULATOR = Boolean(process.env.FIRESTORE_EMULATOR_HOST && process.env.FIREBASE_STORAGE_EMULATOR_HOST);
const load = createLoader();
const KEYS = load("src/lib/content/types.ts").CONTENT_KEYS;
const { SCHEMA_VERSION, validateDoc } = load("src/lib/content/schema.ts");
// E6 U-I: the 4 page keys are content keys too. The rules deny every client on every path, so there is no per-key or
// per-version rule to extend; these tests pin that for every E6 key.
const E6_PAGE_KEYS = ["homePage", "vacationsPage", "cruisesPage", "contactPage"];

describe("Firebase rules and seed (emulator)", { skip: !HAS_EMULATOR && "no emulator: run `npm run test:rules`" }, () => {
  let env;
  before(async () => {
    env = await initializeTestEnvironment({
      projectId: PROJECT,
      firestore: { rules: readFileSync("firestore.rules", "utf8") },
      storage: { rules: readFileSync("storage.rules", "utf8") },
    });
  });
  after(() => env?.cleanup());

  const clients = () => [
    ["unauthenticated", env.unauthenticatedContext()],
    ["authenticated", env.authenticatedContext("user-1")],
    ["authenticated with an admin claim", env.authenticatedContext("admin-1", { admin: true })],
  ];

  test("TC-E6-UI-03 the content keys under test are the 12 E6 keys, the window keys at schemaVersion 2", () => {
    assert.equal(KEYS.length, 12);
    for (const key of E6_PAGE_KEYS) assert.ok(KEYS.includes(key), key);
    assert.deepEqual(KEYS.filter((key) => SCHEMA_VERSION[key] === 2), ["vacationCategories", "israelVacations", "cruiseCategories"]);
  });

  test("TC-E6-UI-04 Firestore: every client is denied every E6 key, published and draft, v1 and v2", async () => {
    for (const key of KEYS) {
      const stored = { schemaVersion: SCHEMA_VERSION[key], key, version: 1, published: { data: {}, updatedAt: "x" }, draft: { data: {}, updatedAt: "x" } };
      await env.withSecurityRulesDisabled((ctx) => ctx.firestore().doc(`content/${key}`).set(stored));
      for (const [, ctx] of clients()) {
        const ref = ctx.firestore().doc(`content/${key}`);
        await assertFails(ref.get());
        await assertFails(ref.set({ ...stored, schemaVersion: 2, version: 2 }));
        await assertFails(ref.update({ draft: null }));
        await assertFails(ref.delete());
      }
    }
  });

  test("TC-PR2-UL-01 Firestore: content-history is denied to every client: list, query, get, create, update, delete", async () => {
    const entry = { schemaVersion: 1, key: "settings", version: 3, publishedAt: "2026-11-30T10:00:00.000Z", published: { data: {}, updatedAt: "2026-11-30T10:00:00.000Z" } };
    await env.withSecurityRulesDisabled((ctx) => ctx.firestore().doc("content-history/settings--3").set(entry));
    for (const [, ctx] of clients()) {
      const db = ctx.firestore();
      const ref = db.doc("content-history/settings--3");
      await assertFails(db.collection("content-history").get());
      await assertFails(db.collection("content-history").where("key", "==", "settings").get());
      await assertFails(ref.get());
      await assertFails(db.doc("content-history/settings--4").set({ ...entry, version: 4 }));
      await assertFails(ref.update({ published: null }));
      await assertFails(ref.delete());
      // Not as a subcollection of a content doc either.
      await assertFails(db.doc("content/settings/history/3").get());
    }
  });

  test("TC-E4-08-01 Firestore: every client is denied read and write on content paths", async () => {
    await env.withSecurityRulesDisabled((ctx) => ctx.firestore().doc("content/settings").set({ version: 1 }));
    for (const [, ctx] of clients()) {
      const db = ctx.firestore();
      await assertFails(db.doc("content/settings").get());
      await assertFails(db.collection("content").get());
      await assertFails(db.doc("content/settings").set({ version: 2 }));
      await assertFails(db.doc("content/settings").update({ version: 2 }));
      await assertFails(db.doc("content/settings").delete());
      await assertFails(db.doc("content/new-key").set({ version: 1 }));
      await assertFails(db.doc("other/x").get());
    }
  });

  test("TC-E4-08-02 Storage: content-images is public to get, nobody lists or writes, other paths are denied", async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await ctx.storage().ref("content-images/x.webp").putString("img");
      await ctx.storage().ref("private/x.webp").putString("img");
    });
    await assertSucceeds(env.unauthenticatedContext().storage().ref("content-images/x.webp").getMetadata());
    // updated 2026-12-01: get only (E4-R2): a file by its name is public, listing the folder is denied for everyone.
    await assertSucceeds(env.unauthenticatedContext().storage().ref("content-images/x.webp").getDownloadURL());
    for (const [, ctx] of clients()) {
      const storage = ctx.storage();
      await assertFails(storage.ref("content-images/y.webp").putString("img"));
      await assertFails(storage.ref("content-images/x.webp").delete());
      await assertFails(storage.ref("content-images").listAll());
      await assertFails(storage.ref("content-images").list({ maxResults: 10 }));
      await assertFails(storage.ref().listAll());
      await assertFails(storage.ref("private/x.webp").getMetadata());
      await assertFails(storage.ref("private/y.webp").putString("img"));
      await assertFails(storage.ref("x.webp").getMetadata());
    }
  });

  test("TC-E4-08-03 seed: writes every key once as published v1 at its schemaVersion; a second run does not overwrite", async () => {
    await env.clearFirestore();
    // An existing document must survive the seed untouched.
    await env.withSecurityRulesDisabled((ctx) => ctx.firestore().doc("content/testimonials").set({ version: 7, marker: "kept" }));
    // E6 U-I: an owner's published and draft on a page key, and a stored v1 window doc, survive too.
    const owned = { schemaVersion: 1, key: "homePage", version: 4, published: { data: { mark: "pub" }, updatedAt: "p" }, draft: { data: { mark: "draft" }, updatedAt: "d" } };
    const v1Window = { schemaVersion: 1, key: "cruiseCategories", version: 9, published: null, draft: { data: [], updatedAt: "d" } };
    await env.withSecurityRulesDisabled(async (ctx) => {
      await ctx.firestore().doc("content/homePage").set(owned);
      await ctx.firestore().doc("content/cruiseCategories").set(v1Window);
    });
    const run = () => spawnSync(process.execPath, ["scripts/firebase-seed.mjs", "--project", PROJECT], { encoding: "utf8" });
    const first = run();
    assert.equal(first.status, 0, first.stderr);
    const read = async () => {
      let docs; // withSecurityRulesDisabled does not return the callback's value
      await env.withSecurityRulesDisabled(async (ctx) => { docs = (await ctx.firestore().collection("content").get()).docs; });
      return Object.fromEntries(docs.map((doc) => [doc.id, doc.data()]));
    };
    const seeded = await read();
    assert.deepEqual(Object.keys(seeded).sort(), [...KEYS].sort());
    assert.deepEqual(seeded.testimonials, { version: 7, marker: "kept" });
    assert.deepEqual(seeded.homePage, owned);
    assert.deepEqual(seeded.cruiseCategories, v1Window);
    assert.match(first.stdout, /9 created, 3 kept/);
    for (const key of KEYS.filter((k) => !["testimonials", "homePage", "cruiseCategories"].includes(k))) {
      const doc = seeded[key];
      assert.equal(doc.schemaVersion, SCHEMA_VERSION[key], key);
      const valid = validateDoc(key, doc, { provider: "firebase" });
      assert.equal(valid.ok, true, `${key}: ${JSON.stringify(valid.issues)}`);
      assert.equal(doc.key, key);
      assert.equal(doc.version, 1, key);
      assert.equal(doc.draft, null, key);
      assert.ok(doc.published.data && !Number.isNaN(Date.parse(doc.published.updatedAt)), key);
    }

    await env.withSecurityRulesDisabled((ctx) => ctx.firestore().doc("content/settings").update({ version: 5 }));
    const second = run();
    assert.equal(second.status, 0, second.stderr);
    assert.match(second.stdout, /0 created, 12 kept/);
    const again = await read();
    assert.equal(again.settings.version, 5);
    assert.deepEqual(again.home, seeded.home);
    assert.deepEqual(again.homePage, owned);
  });

  test("TC-E4-08-04 seed refuses to run without an emulator host or without --confirm", () => {
    const env = { ...process.env };
    delete env.FIRESTORE_EMULATOR_HOST;
    for (const args of [[], ["--project", "some-project"]]) {
      const result = spawnSync(process.execPath, ["scripts/firebase-seed.mjs", ...args], { encoding: "utf8", env });
      assert.equal(result.status, 1);
      assert.match(result.stderr, /Refusing to run/);
    }
  });
});
