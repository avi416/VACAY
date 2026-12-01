// E4-07: the Firestore content provider and the Storage image store, against the local emulators only
// (`npm run test:rules`, project demo-vacay). Skipped in the plain `npm test`, which runs without an emulator.
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { deleteApp, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";
import createLoader from "./load-source.cjs";

const PROJECT = "demo-vacay"; // a `demo-` project id never reaches a real project
const BUCKET = "demo-vacay.appspot.com";
const HAS_EMULATOR = Boolean(process.env.FIRESTORE_EMULATOR_HOST && process.env.FIREBASE_STORAGE_EMULATOR_HOST);

// A minimal valid PNG: signature, IHDR (w x h), IEND.
function png(width, height) {
  const bytes = new Uint8Array(8 + 25 + 12);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const view = new DataView(bytes.buffer);
  view.setUint32(8, 13);
  bytes.set([0x49, 0x48, 0x44, 0x52], 12);
  view.setUint32(16, width);
  view.setUint32(20, height);
  view.setUint32(33, 0);
  bytes.set([0x49, 0x45, 0x4e, 0x44], 37);
  return bytes;
}

describe("Firebase content provider and image store (emulator)", { skip: !HAS_EMULATOR && "no emulator: run `npm run test:rules`" }, () => {
  let app;
  let appForLoader = null;
  const admin = { getFirebaseAdminApp: async () => appForLoader, firebaseAdminReady: () => appForLoader !== null };
  const load = createLoader({ "server-only": {}, "@/lib/firebase/admin": admin });
  const { createFirebaseProvider } = load("src/lib/content/firebase-provider.ts");
  const repo = load("src/lib/content/repository.ts");
  const { defaults } = load("src/lib/content/defaults.ts");
  const images = load("src/lib/images/firebase-storage.ts");
  const provider = createFirebaseProvider();

  before(async () => {
    process.env.FIREBASE_STORAGE_BUCKET = BUCKET;
    app = initializeApp({ projectId: PROJECT }, "e4-07-test");
    appForLoader = app;
    await getFirestore(app).recursiveDelete(getFirestore(app).collection("content"));
  });
  after(async () => {
    delete process.env.FIREBASE_STORAGE_BUCKET;
    await deleteApp(app);
  });

  test("TC-E4-07-01 get/save/publish/discard round trip in the seed layout", async () => {
    assert.equal(await provider.get("settings"), null);
    const first = await repo.getDraftFrom(provider, "settings");
    assert.equal(first.version, 0);
    const data = { ...defaults.settings };
    assert.equal(await repo.saveDraftTo(provider, "settings", data, 0), 1);
    const stored = (await getFirestore(app).doc("content/settings").get()).data();
    assert.deepEqual(Object.keys(stored).sort(), ["draft", "key", "published", "schemaVersion", "version"]);
    assert.equal(stored.version, 1);
    assert.equal(stored.published, null);
    assert.deepEqual(stored.draft.data, data);
    assert.equal(await repo.publishTo(provider, "settings", 1), 2);
    const published = await repo.readDoc(provider, "settings");
    assert.deepEqual(published.published.data, data);
    assert.equal(published.draft, null);
    await assert.rejects(repo.discardDraftFrom(provider, "settings", 2), { code: "no_draft" });
    assert.equal(await repo.saveDraftTo(provider, "settings", data, 2), 3);
    assert.equal(await repo.discardDraftFrom(provider, "settings", 3), 4);
    assert.equal((await repo.getDraftFrom(provider, "settings")).hasUnpublishedChanges, false);
  });

  test("TC-E4-07-02 a stale baseVersion is a conflict and changes nothing", async () => {
    const before = (await provider.get("settings")).version;
    await assert.rejects(repo.saveDraftTo(provider, "settings", defaults.settings, before - 1), { code: "conflict" });
    // The provider's own transaction check, past the repository's read
    await assert.rejects(provider.put("settings", await provider.get("settings"), before - 1), { code: "conflict" });
    assert.equal((await provider.get("settings")).version, before);
  });

  test("TC-E4-07-03 concurrent saves on the same base version: exactly one wins", async () => {
    const base = (await provider.get("settings")).version;
    const doc = await provider.get("settings");
    const results = await Promise.allSettled(Array.from({ length: 5 }, () => provider.put("settings", doc, base)));
    assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
    for (const r of results.filter((r) => r.status === "rejected")) assert.equal(r.reason.code, "conflict");
    assert.equal((await provider.get("settings")).version, base + 1);
  });

  test("TC-E4-07-04 not configured: every call is not_configured, the image store is unavailable", async () => {
    appForLoader = null;
    try {
      await assert.rejects(provider.get("settings"), { code: "not_configured" });
      await assert.rejects(provider.put("settings", {}, 0), { code: "not_configured" });
      assert.equal(images.storageImagesAvailable(), false);
      await assert.rejects(images.saveStorageImage(png(1, 1), "png"), /not configured/);
    } finally {
      appForLoader = app;
    }
  });

  test("TC-E4-07-05 Storage: upload to content-images/<12hex>.png, the src passes the schema, delete removes it", async () => {
    assert.equal(images.storageImagesAvailable(), true);
    const src = await images.saveStorageImage(png(3, 2), "png");
    assert.match(src, new RegExp(`^https://firebasestorage\\.googleapis\\.com/v0/b/${BUCKET}/o/content-images%2F[a-f0-9]{12}\\.png\\?alt=media$`));
    const name = images.storageImageName(src);
    const file = getStorage(app).bucket(BUCKET).file(`content-images/${name}`);
    assert.equal((await file.exists())[0], true);
    assert.equal((await file.getMetadata())[0].contentType, "image/png");
    const { validateDoc } = load("src/lib/content/schema.ts");
    const places = structuredClone(defaults.places);
    places[0].image = { src, alt: "x", width: 3, height: 2 };
    const doc = { schemaVersion: 1, key: "places", version: 1, published: { data: places, updatedAt: new Date().toISOString() }, draft: null };
    assert.equal(validateDoc("places", doc, { provider: "firebase", storageBucket: BUCKET }).ok, true);
    assert.equal(await images.deleteStorageImage(src), true);
    assert.equal((await file.exists())[0], false);
    assert.equal(await images.deleteStorageImage(src), true); // already gone is not an error
  });

  test("TC-E4-07-06 Storage: a delete outside content-images is refused and touches nothing", async () => {
    const other = getStorage(app).bucket(BUCKET).file("private/0123456789ab.png");
    await other.save(Buffer.from(png(1, 1)), { resumable: false });
    const prefix = `https://firebasestorage.googleapis.com/v0/b/${BUCKET}/o/`;
    for (const src of [
      `${prefix}private%2F0123456789ab.png?alt=media`,
      `${prefix}content-images%2F..%2Fprivate%2F0123456789ab.png`,
      `${prefix}content-images%2F0123456789ab.png%2F..`,
      `https://firebasestorage.googleapis.com/v0/b/other-bucket/o/content-images%2F0123456789ab.png`,
      "/uploads-dev/0123456789ab.png",
      "content-images/0123456789ab.png",
    ]) {
      assert.equal(await images.deleteStorageImage(src), false, src);
    }
    assert.equal((await other.exists())[0], true);
    await other.delete();
  });
});
