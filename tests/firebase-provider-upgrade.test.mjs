// E6 U-I (architecture-E6 §2.4), 2026-12-01: the Firebase provider's read path goes through readDoc's upgrade(), so a
// stored schemaVersion 1 document reads as v2 before validation. Firestore is mocked: runs in the plain `npm test`.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { test } from "node:test";
import createLoader from "./load-source.cjs";

const fixture = JSON.parse(readFileSync("tests/fixtures/content-v1.json", "utf8"));

/** A Firestore stand-in: `content/{key}` returns the stored fixture; records the paths read. */
function mockedProvider(stored) {
  const reads = [];
  const firestore = {
    collection: (name) => ({
      doc: (key) => ({
        get: async () => {
          reads.push(`${name}/${key}`);
          const data = stored[key];
          return { exists: data !== undefined, data: () => structuredClone(data) };
        },
      }),
    }),
  };
  const load = createLoader({
    "@/lib/firebase/admin": { getFirebaseAdminApp: async () => ({ name: "mock" }), firebaseAdminReady: () => true },
    "firebase-admin/firestore": { getFirestore: () => firestore },
  });
  return { provider: load("src/lib/content/firebase-provider.ts").createFirebaseProvider(), repo: load("src/lib/content/repository.ts"), reads };
}

test("TC-E6-UI-01 a v1 Firestore doc reads as v2 through the Firebase provider, published and draft", async () => {
  const { provider, repo, reads } = mockedProvider(fixture);
  assert.equal((await provider.get("vacationCategories")).schemaVersion, 1, "the provider returns the stored doc as is");
  const doc = await repo.readDoc(provider, "vacationCategories");
  assert.deepEqual(reads, ["content/vacationCategories", "content/vacationCategories"]);
  assert.equal(doc.schemaVersion, 2);
  for (const side of ["published", "draft"]) {
    for (const tile of doc[side].data) {
      assert.ok(Array.isArray(tile.dialog.groups), `${side} ${tile.id}: groups`);
      assert.equal("cards" in tile.dialog, false, `${side} ${tile.id}: no v1 cards`);
    }
  }
  const view = await repo.getDraftFrom(provider, "vacationCategories");
  assert.equal(view.recovered, false, "the admin read upgrades too, nothing is recovered");
  assert.equal(view.version, fixture.vacationCategories.version);
});

test("TC-E6-UI-02 the other v2 keys upgrade, a missing doc is null (defaults), a v1-only key keeps 1", async () => {
  const { provider, repo } = mockedProvider(fixture);
  assert.equal((await repo.readDoc(provider, "israelVacations")).schemaVersion, 2);
  assert.equal((await repo.readDoc(provider, "cruiseCategories")).schemaVersion, 2);
  assert.equal(await repo.readDoc(provider, "homePage"), null);
  const settings = { schemaVersion: 1, key: "settings", version: 1, published: null, draft: null };
  assert.equal((await repo.readDoc(mockedProvider({ settings }).provider, "settings")).schemaVersion, 1);
});
