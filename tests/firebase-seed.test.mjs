// E4-08: the seed script against the local Firestore emulator only (`npm run test:rules`). Moved out of
// firebase-rules.test.mjs (E9-B) so `npm run cleanup:local-content -- --write` removes the seed with its tests.
// Skipped in the plain `npm test`, which runs without an emulator.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { after, before, describe, test } from "node:test";
import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import createLoader from "./load-source.cjs";

const PROJECT = "demo-vacay"; // a `demo-` project id never reaches a real project
const HAS_EMULATOR = Boolean(process.env.FIRESTORE_EMULATOR_HOST);
const load = createLoader();
const KEYS = load("src/lib/content/types.ts").CONTENT_KEYS;
const { SCHEMA_VERSION, validateDoc } = load("src/lib/content/schema.ts");

describe("Firebase seed (emulator)", { skip: !HAS_EMULATOR && "no emulator: run `npm run test:rules`" }, () => {
  let env;
  before(async () => {
    env = await initializeTestEnvironment({ projectId: PROJECT, firestore: { rules: readFileSync("firestore.rules", "utf8") } });
  });
  after(() => env?.cleanup());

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
