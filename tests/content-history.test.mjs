// PR-2 U-L: the publish history (5 versions per key, P-D1), its list and restore to the draft. The local provider on a
// temp file and the Firebase provider on a mocked Firestore run in the plain `npm test`; the last block runs the real
// Firebase provider against the emulator only (`firebase emulators:exec ... "node --test tests/content-history.test.mjs"`).
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, describe, test } from "node:test";
import createLoader from "./load-source.cjs";

const load = createLoader();
const repo = load("src/lib/content/repository.ts");
const { createLocalProvider } = load("src/lib/content/local-provider.ts");
const { defaults } = load("src/lib/content/defaults.ts");
const { DOC_MAX_BYTES } = load("src/lib/content/schema.ts");
const tempFile = () => path.join(mkdtempSync(path.join(tmpdir(), "content-history-")), "content.json");
const fixture = JSON.parse(readFileSync("tests/fixtures/content-v1.json", "utf8"));
const ENTRY_FIELDS = ["key", "published", "publishedAt", "schemaVersion", "version"];

/** History fixture key: testimonials keep no history (PR2 security M1). A distinct, valid copy per publish. */
const KEY = "cruiseExtras";
const extras = (n) => ({ ...defaults.cruiseExtras, tips: [{ id: `tip-${n}`, order: 0, visible: true, title: `טיפ ${n}`, text: `טקסט ${n}` }] });

/** Six save + publish rounds on `key`; returns the doc version after the last one. */
async function publishSix(provider, key = KEY) {
  let version = 0;
  for (let n = 1; n <= 6; n += 1) {
    version = await repo.saveDraftTo(provider, key, extras(n), version);
    version = await repo.publishTo(provider, key, version);
  }
  return version;
}

/** A Firestore stand-in with collections, equality queries, select and buffered transactions. */
function fakeFirestore() {
  const store = new Map();
  const snapshotOf = (ref) => {
    const data = store.get(ref.path);
    return { id: ref.id, ref, exists: data !== undefined, data: () => structuredClone(data), get: (field) => data?.[field] };
  };
  const db = {
    store,
    collection: (name) => {
      const col = {
        doc: (id) => ({ id, path: `${name}/${id}`, firestore: db, get: async () => snapshotOf(col.doc(id)) }),
        where: (field, op, value) => {
          assert.equal(op, "==");
          const query = {
            isQuery: true,
            select: () => query,
            get: async () => ({
              docs: [...store.keys()]
                .filter((p) => p.startsWith(`${name}/`) && store.get(p)[field] === value)
                .map((p) => snapshotOf(col.doc(p.slice(name.length + 1)))),
            }),
          };
          return query;
        },
      };
      return col;
    },
    runTransaction: async (fn) => {
      const writes = [];
      await fn({
        get: async (target) => (target.isQuery ? target.get() : snapshotOf(target)),
        set: (ref, data) => writes.push(() => store.set(ref.path, structuredClone(data))),
        delete: (ref) => writes.push(() => store.delete(ref.path)),
      });
      for (const write of writes) write();
    },
  };
  return db;
}

function fakeFirebase() {
  const db = fakeFirestore();
  const loadFb = createLoader({
    "@/lib/firebase/admin": { getFirebaseAdminApp: async () => ({ name: "mock" }), firebaseAdminReady: () => true },
    "firebase-admin/firestore": { getFirestore: () => db },
  });
  return { db, provider: loadFb("src/lib/content/firebase-provider.ts").createFirebaseProvider(), repo: loadFb("src/lib/content/repository.ts") };
}

const quiet = (fn) => async () => {
  const original = console.error;
  console.error = () => {};
  try { await fn(); } finally { console.error = original; }
};

describe("local provider", () => {
  test("6 publishes keep exactly the 5 newest entries, in the same file write as the doc", async () => {
    const file = tempFile();
    const provider = createLocalProvider(file);
    assert.equal(await publishSix(provider), 12);
    const stored = JSON.parse(readFileSync(file, "utf8"));
    // The first publish replaced nothing (published was null): 5 entries for the 5 later publishes.
    assert.deepEqual(stored.history.map((e) => e.version).sort((a, b) => a - b), [3, 5, 7, 9, 11]);
    for (const entry of stored.history) assert.equal(entry.key, KEY);
    // The newest entry is the copy the 6th publish replaced (the 5th).
    assert.deepEqual(stored.history.find((e) => e.version === 11).published.data, extras(5));
    // Another key's entries are untouched by this key's pruning.
    await repo.saveDraftTo(provider, "places", defaults.places, 0);
    await repo.publishTo(provider, "places", 1);
    await repo.saveDraftTo(provider, "places", defaults.places.slice(0, 2), 2);
    await repo.publishTo(provider, "places", 3);
    const again = JSON.parse(readFileSync(file, "utf8"));
    assert.equal(again.history.filter((e) => e.key === KEY).length, 5);
    assert.equal(again.history.filter((e) => e.key === "places").length, 1);
  });

  test("list: newest first, version and date only, no data", async () => {
    const provider = createLocalProvider(tempFile());
    await publishSix(provider);
    const list = await repo.listHistoryFrom(provider, KEY);
    assert.deepEqual(list.map((item) => item.version), [11, 9, 7, 5, 3]);
    for (const item of list) {
      assert.deepEqual(Object.keys(item).sort(), ["date", "version"]);
      assert.ok(!Number.isNaN(Date.parse(item.date)));
    }
    assert.deepEqual(await repo.listHistoryFrom(provider, "places"), []);
  });

  test("restore writes a valid draft of the entry and never publishes", async () => {
    const provider = createLocalProvider(tempFile());
    const version = await publishSix(provider);
    const result = await repo.restoreToDraftFrom(provider, KEY, 5, version);
    assert.deepEqual(result, { ok: true, version: version + 1 });
    const doc = await repo.readDoc(provider, KEY);
    assert.deepEqual(doc.draft.data, extras(2), "version 5 is the copy published by the 2nd publish");
    assert.deepEqual(doc.published.data, extras(6), "the published copy is unchanged");
    assert.equal((await repo.listHistoryFrom(provider, KEY)).length, 5, "a restore adds no entry");
  });

  test("restore with a stale baseVersion is a conflict and changes nothing", async () => {
    const file = tempFile();
    const provider = createLocalProvider(file);
    const version = await publishSix(provider);
    const before = readFileSync(file, "utf8");
    assert.deepEqual(await repo.restoreToDraftFrom(provider, KEY, 9, version - 1), { ok: false, code: "conflict", issues: [] });
    assert.equal(readFileSync(file, "utf8"), before);
  });

  test("a corrupt, oversized or missing entry is rejected as a result, never thrown; the list skips it", quiet(async () => {
    const file = tempFile();
    const provider = createLocalProvider(file);
    const version = await publishSix(provider);
    const stored = JSON.parse(readFileSync(file, "utf8"));
    const huge = "א".repeat(DOC_MAX_BYTES);
    stored.history.push(
      { schemaVersion: 1, key: KEY, version: 100, publishedAt: "2026-11-01T00:00:00.000Z", published: "garbage" },
      { schemaVersion: 1, key: KEY, version: 101, publishedAt: "2026-11-01T00:00:00.000Z", published: { data: { ...extras(1), tips: [{ ...extras(1).tips[0], text: huge }] }, updatedAt: "2026-11-01T00:00:00.000Z" } },
      { schemaVersion: 1, key: KEY, version: 102, publishedAt: "not a date", published: null },
      "not an entry",
    );
    writeFileSync(file, JSON.stringify(stored));
    for (const bad of [100, 101]) {
      const result = await repo.restoreToDraftFrom(provider, KEY, bad, version);
      assert.equal(result.ok, false);
      assert.equal(result.code, "invalid", String(bad));
    }
    for (const missing of [1, 1.5, -1, Number.NaN]) assert.equal((await repo.restoreToDraftFrom(provider, KEY, missing, version)).code, "not_found");
    assert.equal((await repo.restoreToDraftFrom(provider, "places", 9, version)).code, "not_found", "another key's version");
    assert.equal((await repo.readDoc(provider, KEY)).version, version, "nothing was written");
    const listed = (await repo.listHistoryFrom(provider, KEY)).map((item) => item.version);
    assert.deepEqual(listed, [101, 100, 11, 9, 7], "the corrupt-date entry and the non-object are skipped");
  }));

  test("a stored v1 window entry restores through upgrade() as a valid v2 draft", async () => {
    const file = tempFile();
    const v1 = fixture.vacationCategories;
    writeFileSync(file, JSON.stringify({
      vacationCategories: { ...v1, schemaVersion: 2, version: 4, published: null, draft: null },
      history: [{ schemaVersion: 1, key: "vacationCategories", version: 3, publishedAt: v1.published.updatedAt, published: v1.published }],
    }));
    const provider = createLocalProvider(file);
    const result = await repo.restoreToDraftFrom(provider, "vacationCategories", 3, 4);
    assert.equal(result.ok, true, JSON.stringify(result.issues));
    const doc = await repo.readDoc(provider, "vacationCategories");
    for (const tile of doc.draft.data) assert.ok(Array.isArray(tile.dialog.groups), tile.id);
  });

  test("no personal field is stored in an entry", async () => {
    const file = tempFile();
    await publishSix(createLocalProvider(file));
    for (const entry of JSON.parse(readFileSync(file, "utf8")).history) {
      assert.deepEqual(Object.keys(entry).sort(), ENTRY_FIELDS);
      assert.deepEqual(Object.keys(entry.published).sort(), ["data", "updatedAt"]);
      assert.doesNotMatch(JSON.stringify({ ...entry, published: null }), /uid|email|updatedBy|user/i);
    }
  });

  test("the default provider has no history and cannot restore", async () => {
    const { defaultProvider } = load("src/lib/content/default-provider.ts");
    assert.deepEqual(await repo.listHistoryFrom(defaultProvider, "places"), []);
    assert.equal((await repo.restoreToDraftFrom(defaultProvider, "places", 1, 0)).code, "read_only");
  });
});

describe("Firebase provider (mocked Firestore)", () => {
  test("6 publishes keep 5 entries as content-history/{key}--{version}; list, restore, conflict", async () => {
    const { db, provider, repo: fbRepo } = fakeFirebase();
    let version = 0;
    for (let n = 1; n <= 6; n += 1) {
      version = await fbRepo.saveDraftTo(provider, KEY, extras(n), version);
      version = await fbRepo.publishTo(provider, KEY, version);
    }
    const ids = [...db.store.keys()].filter((p) => p.startsWith("content-history/")).sort();
    assert.deepEqual(ids, [3, 5, 7, 9, 11].map((v) => `content-history/${KEY}--${v}`).sort());
    for (const id of ids) {
      assert.deepEqual(Object.keys(db.store.get(id)).sort(), ENTRY_FIELDS);
      assert.doesNotMatch(JSON.stringify({ ...db.store.get(id), published: null }), /uid|email|updatedBy|user/i);
    }
    const list = await fbRepo.listHistoryFrom(provider, KEY);
    assert.deepEqual(list.map((item) => item.version), [11, 9, 7, 5, 3]);
    for (const item of list) assert.deepEqual(Object.keys(item).sort(), ["date", "version"]);
    assert.deepEqual(await fbRepo.restoreToDraftFrom(provider, KEY, 11, version - 1), { ok: false, code: "conflict", issues: [] });
    assert.deepEqual(await fbRepo.restoreToDraftFrom(provider, KEY, 11, version), { ok: true, version: version + 1 });
    const doc = await fbRepo.readDoc(provider, KEY);
    assert.deepEqual(doc.draft.data, extras(5));
    assert.deepEqual(doc.published.data, extras(6));
  });

  test("a publish that loses the version race writes neither the doc nor the history entry", async () => {
    const { db, provider, repo: fbRepo } = fakeFirebase();
    let version = await fbRepo.saveDraftTo(provider, KEY, extras(1), 0);
    version = await fbRepo.publishTo(provider, KEY, version);
    version = await fbRepo.saveDraftTo(provider, KEY, extras(2), version);
    const doc = await provider.get(KEY);
    const entry = { schemaVersion: 1, key: KEY, version: version - 1, publishedAt: doc.published.updatedAt, published: doc.published };
    await assert.rejects(provider.put(KEY, { ...doc, draft: null }, version - 1, entry), { code: "conflict" });
    assert.equal([...db.store.keys()].some((p) => p.startsWith("content-history/")), false);
  });

  test("a corrupt Firestore entry is a result, not a throw", quiet(async () => {
    const { db, provider, repo: fbRepo } = fakeFirebase();
    db.store.set(`content-history/${KEY}--1`, { key: KEY, version: 1, publishedAt: "2026-11-01T00:00:00.000Z", published: { data: 7 } });
    assert.equal((await fbRepo.restoreToDraftFrom(provider, KEY, 1, 0)).code, "invalid");
  }));
});

describe("testimonials keep no history (PR2 security M1: customer names)", () => {
  const people = (n) => [{ id: `t-${n}`, order: 0, visible: true, name: `לקוח ${n}`, destination: "רומא", text: `טקסט ${n}` }];
  async function publishThree(r, provider) {
    let version = 0;
    for (let n = 1; n <= 3; n += 1) {
      version = await r.saveDraftTo(provider, "testimonials", people(n), version);
      version = await r.publishTo(provider, "testimonials", version);
    }
    assert.deepEqual((await r.readDoc(provider, "testimonials")).published.data, people(3));
    assert.deepEqual(await r.listHistoryFrom(provider, "testimonials"), []);
  }

  test("local provider: 3 publishes write no history entry", async () => {
    const file = tempFile();
    await publishThree(repo, createLocalProvider(file));
    assert.deepEqual(JSON.parse(readFileSync(file, "utf8")).history ?? [], []);
  });

  test("Firebase provider (mocked Firestore): 3 publishes write no content-history doc", async () => {
    const { db, provider, repo: fbRepo } = fakeFirebase();
    await publishThree(fbRepo, provider);
    assert.equal([...db.store.keys()].some((p) => p.startsWith("content-history/")), false);
  });
});

// The real Admin SDK transaction (a query read inside it, select, delete) against the emulator only.
const HAS_EMULATOR = Boolean(process.env.FIRESTORE_EMULATOR_HOST);
describe("Firebase provider history (emulator)", { skip: !HAS_EMULATOR && "no emulator" }, () => {
  let app;
  let getFirestore;
  let provider;
  let fbRepo;
  before(async () => {
    const { initializeApp } = await import("firebase-admin/app");
    ({ getFirestore } = await import("firebase-admin/firestore"));
    app = initializeApp({ projectId: "demo-vacay" }, "u-l-history-test");
    const loadFb = createLoader({ "@/lib/firebase/admin": { getFirebaseAdminApp: async () => app, firebaseAdminReady: () => true } });
    provider = loadFb("src/lib/content/firebase-provider.ts").createFirebaseProvider();
    fbRepo = loadFb("src/lib/content/repository.ts");
    const db = getFirestore(app);
    await db.recursiveDelete(db.collection("content-history"));
    await db.doc(`content/${KEY}`).delete();
  });
  after(async () => {
    const { deleteApp } = await import("firebase-admin/app");
    await deleteApp(app);
  });

  test("6 publishes keep 5 entries; list and restore", async () => {
    let version = 0;
    for (let n = 1; n <= 6; n += 1) {
      version = await fbRepo.saveDraftTo(provider, KEY, extras(n), version);
      version = await fbRepo.publishTo(provider, KEY, version);
    }
    const ids = (await getFirestore(app).collection("content-history").get()).docs.map((d) => d.id).sort();
    assert.deepEqual(ids, [3, 5, 7, 9, 11].map((v) => `${KEY}--${v}`).sort());
    assert.deepEqual((await fbRepo.listHistoryFrom(provider, KEY)).map((i) => i.version), [11, 9, 7, 5, 3]);
    assert.deepEqual(await fbRepo.restoreToDraftFrom(provider, KEY, 3, version), { ok: true, version: version + 1 });
    assert.deepEqual((await fbRepo.readDoc(provider, KEY)).draft.data, extras(1));
  });
});
