// E4-02: the content repository (architecture-E4 §4): provider selection, getPublished fallback, drafts and publish.
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import createLoader from "./load-source.cjs";

const tags = [];
const nextCache = { cacheTag: () => {}, cacheLife: () => {}, updateTag: (tag) => tags.push(tag) };
const tempFile = () => path.join(mkdtempSync(path.join(tmpdir(), "content-")), "content.json");

/** Loads index.ts with CONTENT_PROVIDER=local backed by `repo` (or a real local file). */
function loadIndex(repoFactory) {
  process.env.CONTENT_PROVIDER = "local";
  const load = createLoader({ "next/cache": nextCache, ...(repoFactory ? { "./local-provider": { createLocalProvider: repoFactory } } : {}) });
  return load("src/lib/content/index.ts");
}
const { createLocalProvider } = createLoader()("src/lib/content/local-provider.ts");
const { defaults } = createLoader()("src/lib/content/defaults.ts");
const UPDATED = "2026-11-30T10:00:00.000Z";
const docOf = (key, data, version = 1) => ({ schemaVersion: 1, key, version, published: data === null ? null : { data, updatedAt: UPDATED }, draft: null });
const fakeRepo = (get) => () => ({ name: "local", writable: true, get, put: async () => 1 });
const quiet = (fn) => async () => {
  const original = console.error;
  const logged = [];
  console.error = (line) => logged.push(line);
  try { await fn(logged); } finally { console.error = original; }
};

test("default provider: null -> the defaults; read-only", async () => {
  delete process.env.CONTENT_PROVIDER;
  const content = createLoader({ "next/cache": nextCache })("src/lib/content/index.ts");
  assert.equal(content.getRepository().name, "default");
  assert.deepEqual(await content.getPublished("places"), defaults.places);
  await assert.rejects(content.saveDraft("places", [], 0), { code: "read_only" });
});

test("empty on purpose stays empty; all hidden stays empty", async () => {
  const content = loadIndex(fakeRepo(async (key) => docOf(key, [])));
  assert.deepEqual(await content.getPublished("places"), []);
  const hidden = defaults.places.map((item) => ({ ...item, visible: false }));
  const content2 = loadIndex(fakeRepo(async (key) => docOf(key, hidden)));
  assert.deepEqual(await content2.getPublished("places"), []);
});

test("hidden and deleted items do not come back from the defaults; order is applied", async () => {
  const data = defaults.places.slice(0, 3).map((item, i) => ({ ...item, order: 3 - i, visible: i !== 1 }));
  const content = loadIndex(fakeRepo(async (key) => docOf(key, data)));
  const result = await content.getPublished("places");
  assert.deepEqual(result.map((item) => item.id), [data[2].id, data[0].id]);
});

test("unavailable: falls back to the last good copy, then to the defaults; logs the code only", quiet(async (logged) => {
  let fail = false;
  const data = [{ ...defaults.places[0] }];
  const content = loadIndex(fakeRepo(async (key) => {
    if (fail) throw Object.assign(new Error("ECONNRESET secret-host"), {});
    return docOf(key, data);
  }));
  assert.deepEqual(await content.getPublished("places"), data);
  fail = true;
  assert.deepEqual(await content.getPublished("places"), data, "last good copy");
  const cold = loadIndex(fakeRepo(async () => { throw new Error("down"); }));
  assert.deepEqual(await cold.getPublished("places"), defaults.places, "defaults");
  assert.ok(logged.every((line) => !line.includes("secret-host")), logged.join("\n"));
}));

test("invalid: flagged, logged without details, falls back to the defaults", quiet(async (logged) => {
  const content = loadIndex(fakeRepo(async (key) => docOf(key, [{ id: "x", label: "<script>" }])));
  assert.deepEqual(await content.getPublished("places"), defaults.places);
  assert.match(logged.join("\n"), /places: invalid/);
  assert.ok(!logged.join("\n").includes("<script>"));
  // E4-R2 EM#5: the admin is not locked out by one corrupt key: it gets the defaults, flagged as recovered.
  const view = await content.getDraft("places");
  assert.deepEqual(view, { data: defaults.places, version: 1, hasUnpublishedChanges: false, recovered: true });
  assert.match(logged.join("\n"), /places: invalid stored copy, the admin gets the defaults/);
}));

test("E4-R2 EM#6: not_configured at read time is loud, not a silent fallback to the defaults", quiet(async () => {
  let content;
  content = loadIndex(fakeRepo(async () => { throw new content.ContentError("not_configured"); }));
  await assert.rejects(content.getPublished("places"), { code: "not_configured" });
  // updated 2026-12-01: not even a last good copy hides it; other failures still fall back.
  let fail = null;
  content = loadIndex(fakeRepo(async (key) => { if (fail) throw new content.ContentError(fail); return docOf(key, []); }));
  assert.deepEqual(await content.getPublished("places"), []);
  fail = "not_configured";
  await assert.rejects(content.getPublished("places"), { code: "not_configured" });
  fail = "unavailable";
  assert.deepEqual(await content.getPublished("places"), [], "unavailable serves the last good copy");
}));

test("E4-R2 EM#5: a corrupt stored copy is recovered (published kept, bad draft dropped) and the next save overwrites it, still validated", quiet(async (logged) => {
  const file = tempFile();
  const goodPublished = [{ ...defaults.places[0], label: "פורסם" }];
  const corrupt = { ...docOf("places", goodPublished, 7), draft: { data: [{ id: "Bad" }], updatedAt: UPDATED } };
  writeFileSync(file, JSON.stringify({ places: corrupt, settings: { schemaVersion: 1, key: "settings", version: 2, published: "garbage", draft: null } }));
  const content = loadIndex(() => createLocalProvider(file));
  const view = await content.getDraft("places");
  assert.deepEqual(view, { data: goodPublished, version: 7, hasUnpublishedChanges: false, recovered: true });
  assert.deepEqual((await content.getDraft("settings")).data, defaults.settings);
  await assert.rejects(content.saveDraft("places", [{ id: "Bad" }], 7), { code: "invalid" }, "the save path still validates");
  await assert.rejects(content.saveDraft("places", goodPublished, 6), { code: "conflict" }, "the stored version still guards the write");
  assert.equal(await content.saveDraft("places", goodPublished, 7), 8);
  assert.equal((await content.getDraft("places")).recovered, false);
  assert.equal(await content.publish("settings", 2).catch((error) => error.code), "no_draft");
  assert.ok(!logged.join("\n").includes("Bad"));
}));

test("draft is not public before publish; publish revalidates the tag; conflict on a stale version", async () => {
  const file = tempFile();
  const content = loadIndex(() => createLocalProvider(file));
  const data = [{ ...defaults.places[0], label: "טיוטה" }];
  assert.equal(await content.saveDraft("places", data, 0), 1);
  assert.deepEqual(await content.getPublished("places"), defaults.places, "draft hidden from visitors");
  const draft = await content.getDraft("places");
  assert.equal(draft.hasUnpublishedChanges, true);
  assert.equal(draft.data[0].label, "טיוטה");
  await assert.rejects(content.saveDraft("places", data, 0), { code: "conflict" });
  await assert.rejects(content.publish("places", 0), { code: "conflict" });
  assert.equal(await content.publish("places", 1), 2);
  assert.ok(tags.includes("content:places"));
  assert.deepEqual(await content.getPublished("places"), data);
  assert.equal((await content.getDraft("places")).hasUnpublishedChanges, false);
  await assert.rejects(content.publish("places", 2), { code: "no_draft" });
  await assert.rejects(content.saveDraft("places", [{ id: "Bad" }], 2), { code: "invalid" });
});

test("null (never managed) and a missing local file -> defaults; a corrupt file is invalid", async () => {
  const file = tempFile();
  const content = loadIndex(() => createLocalProvider(file));
  assert.equal(await createLocalProvider(file).get("places"), null);
  assert.deepEqual(await content.getDraft("settings"), { data: defaults.settings, version: 0, hasUnpublishedChanges: false, recovered: false });
  writeFileSync(file, "{not json");
  await assert.rejects(createLocalProvider(file).get("places"), { code: "invalid" });
});

test("local and firebase throw in production; an unknown provider is loud", () => {
  const env = process.env.NODE_ENV;
  try {
    process.env.NODE_ENV = "production";
    assert.throws(() => createLocalProvider(tempFile()), { code: "not_configured" });
    process.env.CONTENT_PROVIDER = "local";
    const content = createLoader({ "next/cache": nextCache })("src/lib/content/index.ts");
    assert.throws(() => content.getRepository(), { code: "not_configured" });
    process.env.CONTENT_PROVIDER = "firebase";
    assert.throws(() => content.getRepository(), { code: "not_configured" });
    process.env.CONTENT_PROVIDER = "nope";
    assert.throws(() => content.getRepository(), { code: "not_configured" });
  } finally {
    process.env.NODE_ENV = env;
    delete process.env.CONTENT_PROVIDER;
  }
});
