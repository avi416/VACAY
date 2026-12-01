// E4-09 admin Server Actions + dev image store (architecture-E4 §5, §6; baseline SES-05/09, UPL-01..04).
// The real actions.ts runs through the TS loader with next/headers, next/navigation and next/cache replaced by fakes
// (a cookie jar, request headers, a throwing redirect); the content layer runs the local provider on a temp file.
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, test } from "node:test";

const jar = new Map();
let requestHeaders = {};
const tags = [];
const nextHeaders = {
  cookies: async () => ({
    get: (name) => (jar.has(name) ? { name, value: jar.get(name) } : undefined),
    set: (name, value) => (value ? jar.set(name, value) : jar.delete(name)),
  }),
  headers: async () => ({ get: (name) => requestHeaders[name.toLowerCase()] ?? null }),
};
const nextNavigation = { redirect: (url) => { throw Object.assign(new Error("NEXT_REDIRECT"), { url }); } };
const nextCache = { cacheTag: () => {}, cacheLife: () => {}, updateTag: (tag) => tags.push(tag) };

const require = createRequire(import.meta.url);
const createLoader = require("./load-source.cjs");
// One file for the run: getRepository() caches the provider per setting, so the path must not change between tests.
const contentFile = path.join(mkdtempSync(path.join(tmpdir(), "actions-")), "content.json");
const localProvider = createLoader()("src/lib/content/local-provider.ts");
const content = createLoader({ "next/cache": nextCache, "./local-provider": { createLocalProvider: () => localProvider.createLocalProvider(contentFile) } })(
  "src/lib/content/index.ts",
);
const load = createLoader({ "server-only": {}, "next/headers": nextHeaders, "next/navigation": nextNavigation, "@/lib/content": content });
const actions = load("src/app/admin/actions.ts");
const session = load("src/lib/admin/session.ts");
const limits = load("src/lib/admin/limits.ts");
const { MOCK_UID } = load("src/lib/admin/auth.ts");
const { DEV_UPLOAD_DIR } = load("src/lib/images/dev-local.ts");
const { defaults } = load("src/lib/content/defaults.ts");

const ENV_KEYS = ["NODE_ENV", "ADMIN_AUTH_MOCK", "ADMIN_SESSION_SECRET", "VERCEL", "ADMIN_HOST", "CONTENT_PROVIDER"];
const saved = Object.fromEntries(ENV_KEYS.map((key) => [key, process.env[key]]));
const SECRET = "s".repeat(32);
const SAME_ORIGIN = { origin: "https://admin.example.com", host: "admin.example.com", "x-forwarded-for": "9.9.9.9" };
const created = [];

function setEnv(values) {
  for (const key of ENV_KEYS) delete process.env[key];
  Object.assign(process.env, values);
}

beforeEach(() => {
  setEnv({ NODE_ENV: "development", ADMIN_AUTH_MOCK: "1", ADMIN_SESSION_SECRET: SECRET, ADMIN_HOST: "admin.example.com", CONTENT_PROVIDER: "local" });
  rmSync(contentFile, { force: true });
  jar.clear();
  // updated 2026-12-01: the cookie carries a signed activity stamp (SES-04 idle limit, E4-R2).
  jar.set(session.SESSION_COOKIE, session.stampSession(session.createSessionValue(MOCK_UID, SECRET)));
  requestHeaders = { ...SAME_ORIGIN };
  tags.length = 0;
  limits.resetLimits();
});
afterEach(() => {
  for (const src of created.splice(0)) rmSync(path.join(DEV_UPLOAD_DIR, path.basename(src)), { force: true });
  setEnv(Object.fromEntries(Object.entries(saved).filter(([, value]) => value !== undefined)));
});

// Image fixtures built from bytes: CRCs are not checked (the browser re-encodes; the server only reads headers).
const u32 = (n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const chunk = (type, data = []) => [...u32(data.length), ...Buffer.from(type, "ascii"), ...data, 0, 0, 0, 0];
const png = (width, height, extra = []) =>
  Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...chunk("IHDR", [...u32(width), ...u32(height), 8, 6, 0, 0, 0]), ...extra, ...chunk("IDAT", [1, 2, 3]), ...chunk("IEND")]);
function webp(width, height) {
  const le24 = (n) => [n & 255, (n >>> 8) & 255, (n >>> 16) & 255];
  const body = [...Buffer.from("WEBPVP8X", "ascii"), 10, 0, 0, 0, 0, 0, 0, 0, ...le24(width - 1), ...le24(height - 1)];
  return Uint8Array.from([...Buffer.from("RIFF", "ascii"), body.length & 255, body.length >>> 8, 0, 0, ...body]);
}
const file = (bytes, name = "photo.png", type = "image/png") => new File([bytes], name, { type });

const writeCalls = () => [
  ["saveDraft", () => actions.saveDraft("places", defaults.places, 0)],
  ["publish", () => actions.publish("places", 0)],
  ["discardDraft", () => actions.discardDraft("places", 0)],
  ["uploadImage", () => actions.uploadImage(file(png(10, 10)))],
  ["deleteImage", () => actions.deleteImage("/uploads-dev/0123456789ab.png")],
  // added 2026-12-01 (U-M): restore writes a draft, so it is guarded like every write.
  ["restoreVersion", () => actions.restoreVersion("places", 1, 0)],
];

test("every write action without a session -> unauthorized; nothing is written", async () => {
  jar.clear();
  for (const [name, call] of writeCalls()) assert.deepEqual(await call(), { ok: false, error: "unauthorized" }, name);
  jar.set(session.SESSION_COOKIE, "v1.1.dev-admin.forged");
  for (const [name, call] of writeCalls()) assert.deepEqual(await call(), { ok: false, error: "unauthorized" }, name);
  assert.equal(existsSync(contentFile), false);
});

// updated 2026-11-30 (E4-14, baseline FC-01): a disabled admin is `unavailable`, not `unauthorized`.
test("admin disabled (no mock, no Firebase) -> unavailable; login -> not_configured", async () => {
  setEnv({ NODE_ENV: "production", ADMIN_HOST: "admin.example.com", CONTENT_PROVIDER: "default" });
  for (const [name, call] of writeCalls()) assert.deepEqual(await call(), { ok: false, error: "unavailable" }, name);
  assert.deepEqual(await actions.login(null, new FormData()), { error: "not_configured" });
});

test("a foreign or missing Origin -> forbidden_origin on every export, before any work", async () => {
  for (const headers of [{ ...SAME_ORIGIN, origin: "https://evil.example" }, { host: "admin.example.com" }, { ...SAME_ORIGIN, "sec-fetch-site": "cross-site" }]) {
    requestHeaders = headers;
    for (const [name, call] of writeCalls()) assert.deepEqual(await call(), { ok: false, error: "forbidden_origin" }, name);
    assert.deepEqual(await actions.login(null, new FormData()), { error: "forbidden_origin" });
    assert.equal(await actions.logout(), undefined);
    assert.ok(jar.has(session.SESSION_COOKIE), "a cross-site logout does not clear the cookie");
  }
  assert.equal(existsSync(contentFile), false);
});

test("the default provider is read-only: saves, publish, discard and uploads -> read_only", async () => {
  process.env.CONTENT_PROVIDER = "default";
  for (const [name, call] of writeCalls()) assert.deepEqual(await call(), { ok: false, error: "read_only" }, name);
});

test("invalid input -> invalid with issues: unknown key, bad baseVersion, data that fails the schema", async () => {
  const unknownKey = await actions.saveDraft("__proto__", [], 0);
  assert.equal(unknownKey.error, "invalid");
  assert.deepEqual(unknownKey.issues.map((issue) => issue.path), ["key"]);
  for (const version of [-1, 1.5, "0", null]) assert.equal((await actions.publish("places", version)).error, "invalid");
  const bad = await actions.saveDraft("places", [{ id: "../x", visible: "yes" }], 0);
  assert.equal(bad.ok, false);
  assert.equal(bad.error, "invalid");
  assert.ok(bad.issues.length > 0 && bad.issues.every((issue) => typeof issue.path === "string" && typeof issue.message === "string"));
  assert.equal((await actions.deleteImage("/uploads-dev/../../.env")).error, "invalid");
});

// updated 2026-12-01: new (E4-R2) - at most 160 images per content document, checked on the server before save.
test("image cap: 160 images per document save; 161 -> invalid with an `images` issue and nothing is written", async () => {
  const places = (n) => Array.from({ length: n }, (_, i) => ({ ...defaults.places[0], order: i, id: `p-${i}`, dialog: { ...defaults.places[0].dialog, id: `country-p-${i}` } })); // one dialog image each;
  const over = await actions.saveDraft("places", places(161), 0);
  assert.equal(over.error, "invalid");
  assert.deepEqual(over.issues.map((issue) => issue.path), ["images"]);
  assert.equal(existsSync(contentFile), false);
  assert.deepEqual(await actions.saveDraft("places", places(160), 0), { ok: true, version: 1 }, "160 passes the cap");
  const nested = { src: "x", next: [] };
  let cursor = nested;
  for (let i = 0; i < 100_000; i++) { const next = { src: "x", next: [] }; cursor.next.push(next); cursor = next; }
  assert.equal((await actions.saveDraft("places", nested, 0)).error, "invalid", "a deep payload is counted without a stack overflow");
});

// E4-R4 N1: keepAlive has the checks of every action, re-issues the idle stamp, writes nothing and takes no write budget.
test("keepAlive: no session -> unauthorized; foreign Origin -> forbidden_origin; a session -> ok with a fresh stamp", async () => {
  const old = session.stampSession(session.createSessionValue(MOCK_UID, SECRET), Math.floor(Date.now() / 1000) - 60);
  jar.set(session.SESSION_COOKIE, old);
  for (let i = 0; i < limits.WRITES_PER_UID + 1; i++) assert.deepEqual(await actions.keepAlive(), { ok: true });
  assert.notEqual(jar.get(session.SESSION_COOKIE), old, "the stamp was re-issued");
  assert.equal((await actions.saveDraft("places", defaults.places, 0)).ok, true, "keepAlive used no write budget");
  requestHeaders = { ...SAME_ORIGIN, origin: "https://evil.example" };
  assert.deepEqual(await actions.keepAlive(), { ok: false, error: "forbidden_origin" });
  requestHeaders = { ...SAME_ORIGIN };
  jar.clear();
  assert.deepEqual(await actions.keepAlive(), { ok: false, error: "unauthorized" });
});

// E4-R4 N2: the image walk runs on raw input, so it is bounded: a cycle, 13 levels, 10,001 objects or a shared-object
// blow-up (2^40 paths through 40 objects) -> invalid, never a hang.
test("image walk is bounded: cyclic, too deep, too many nodes or a shared blow-up -> invalid", async () => {
  const cyclic = [{ id: "a" }];
  cyclic[0].self = cyclic;
  let deep = {};
  for (let i = 0; i < 13; i++) deep = { child: deep };
  const wide = Array.from({ length: 10_001 }, () => ({}));
  let blowUp = { src: "x" };
  for (let i = 0; i < 40; i++) blowUp = [blowUp, blowUp];
  for (const [name, value] of [["cyclic", cyclic], ["deep", [deep]], ["wide", wide], ["shared blow-up", blowUp]]) {
    const result = await actions.saveDraft("places", value, 0);
    assert.equal(result.error, "invalid", name);
  }
  assert.equal(existsSync(contentFile), false);
});

test("happy path: save -> publish -> updateTag; a stale baseVersion -> conflict; publish without a draft -> no_draft", async () => {
  assert.deepEqual(await actions.saveDraft("places", defaults.places, 0), { ok: true, version: 1 });
  assert.deepEqual(await actions.saveDraft("places", defaults.places, 0), { ok: false, error: "conflict" });
  assert.deepEqual(await actions.publish("places", 1), { ok: true, version: 2 });
  assert.deepEqual(tags, ["content:places"]);
  assert.deepEqual(await actions.publish("places", 2), { ok: false, error: "no_draft" });
  assert.deepEqual(await actions.saveDraft("places", defaults.places.slice(0, 2), 2), { ok: true, version: 3 });
  assert.deepEqual(await actions.discardDraft("places", 3), { ok: true, version: 4 });
});

test("saves are rate limited per uid (60 writes an hour)", async () => {
  for (let i = 0; i < limits.WRITES_PER_UID; i += 1) assert.notEqual((await actions.publish("places", 0)).error, "rate_limited");
  assert.deepEqual(await actions.publish("places", 0), { ok: false, error: "rate_limited" });
  // updated 2026-12-01 (PR2 EM M1): reading the history is not a write - it still answers with the budget spent.
  assert.equal((await actions.listVersions("places")).ok, true, "listVersions is not counted as a write");
});

test("upload: PNG and WebP by their bytes; the stored name is the content hash, never the user's name", async () => {
  const result = await actions.uploadImage(file(png(1600, 1000), "../../evil.html", "text/html"));
  assert.equal(result.ok, true);
  created.push(result.image.src);
  assert.match(result.image.src, /^\/uploads-dev\/[a-f0-9]{12}\.png$/);
  assert.deepEqual([result.image.width, result.image.height], [1600, 1000]);
  assert.ok(existsSync(path.join(DEV_UPLOAD_DIR, path.basename(result.image.src))));
  const fromWebp = await actions.uploadImage(file(webp(800, 600), "x.png"));
  created.push(fromWebp.image.src);
  assert.match(fromWebp.image.src, /\.webp$/);
  assert.deepEqual([fromWebp.image.width, fromWebp.image.height], [800, 600]);
  // The stored src passes the content schema, and delete removes the file.
  assert.deepEqual(await actions.saveDraft("places", [{ ...defaults.places[0], image: { ...result.image, alt: "תמונה" } }], 0), { ok: true, version: 1 });
  assert.deepEqual(await actions.deleteImage(result.image.src), { ok: true });
  assert.equal(existsSync(path.join(DEV_UPLOAD_DIR, path.basename(result.image.src))), false);
});

test("upload rejects by bytes: renamed JPEG, SVG, HTML, a polyglot tail, metadata chunks -> type; oversize -> size; 10000px -> dimensions", async () => {
  const rejected = {
    jpegAsPng: file(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, ...new Array(64).fill(0)])),
    svg: file(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>'), "x.png"),
    html: file(Buffer.from("<!doctype html><script>alert(1)</script>"), "x.webp", "image/webp"),
    polyglot: file(Uint8Array.from([...png(10, 10), ...Buffer.from("<script>alert(1)</script>")])),
    exif: file(png(10, 10, chunk("eXIf", [1, 2, 3, 4]))),
    text: file(png(10, 10, chunk("tEXt", [...Buffer.from("Comment\0hi")]))),
    empty: file(new Uint8Array()),
  };
  for (const [name, upload] of Object.entries(rejected)) assert.deepEqual(await actions.uploadImage(upload), { ok: false, error: "type" }, name);
  assert.deepEqual(await actions.uploadImage(file(new Uint8Array(900 * 1024 + 1))), { ok: false, error: "size" });
  assert.deepEqual(await actions.uploadImage(file(png(10000, 10000))), { ok: false, error: "dimensions" });
  assert.deepEqual(await actions.uploadImage(file(webp(2401, 100))), { ok: false, error: "dimensions" });
  assert.deepEqual(await actions.uploadImage("not a file"), { ok: false, error: "type" });
});

test("no image store outside development -> not_available; the dev store itself throws on Vercel", async () => {
  process.env.CONTENT_PROVIDER = "firebase"; // in development the Firebase content stub starts, but has no image store
  assert.deepEqual(await actions.uploadImage(file(png(10, 10))), { ok: false, error: "not_available" });
  assert.deepEqual(await actions.deleteImage("/uploads-dev/0123456789ab.png"), { ok: false, error: "not_available" });
  const store = load("src/lib/images/dev-local.ts");
  for (const env of [{ VERCEL: "1" }, { NODE_ENV: "production" }]) {
    Object.assign(process.env, env);
    assert.equal(store.devImagesAvailable(), false);
    await assert.rejects(store.saveDevImage(png(1, 1), "png"), /development only/);
    await assert.rejects(store.deleteDevImage("/uploads-dev/0123456789ab.png"), /development only/);
    delete process.env.VERCEL;
    process.env.NODE_ENV = "development";
  }
});

test("login (mock) sets the session and redirects to /admin; logout expires it and redirects to the login page", async () => {
  jar.clear();
  await assert.rejects(actions.login(null, new FormData()), { message: "NEXT_REDIRECT", url: "/admin" });
  assert.ok(jar.has(session.SESSION_COOKIE));
  await assert.rejects(actions.logout(), { message: "NEXT_REDIRECT", url: "/admin/login" });
  assert.equal(jar.has(session.SESSION_COOKIE), false);
});

test("errors never leak: an unexpected failure is `unavailable` and the log holds the action, the key and the code only", async () => {
  const original = console.error;
  const logged = [];
  console.error = (line) => logged.push(line);
  try {
    process.env.CONTENT_PROVIDER = "bogus";
    assert.deepEqual(await actions.saveDraft("places", defaults.places, 0), { ok: false, error: "unavailable" });
  } finally {
    console.error = original;
  }
  assert.deepEqual(logged, ["[admin] saveDraft places: not_configured"]);
});

// 2026-12-01 U-M (history in the admin): listVersions and restoreVersion go through guarded + requireAdmin + checkInput.
test("history: no session -> unauthorized; bad key or version -> invalid; publish -> listed -> restored to the draft", async () => {
  jar.clear();
  assert.deepEqual(await actions.listVersions("places"), { ok: false, error: "unauthorized" });
  jar.set(session.SESSION_COOKIE, session.stampSession(session.createSessionValue(MOCK_UID, SECRET)));
  requestHeaders = { ...SAME_ORIGIN, origin: "https://evil.example" };
  assert.deepEqual(await actions.listVersions("places"), { ok: false, error: "forbidden_origin" });
  requestHeaders = { ...SAME_ORIGIN };
  for (const key of ["__proto__", "leads", 7, null]) {
    assert.equal((await actions.listVersions(key)).error, "invalid", `list ${key}`);
    assert.equal((await actions.restoreVersion(key, 1, 0)).error, "invalid", `restore ${key}`);
  }
  for (const version of [0, -1, 1.5, "1", null, Number.MAX_SAFE_INTEGER + 1]) {
    const result = await actions.restoreVersion("places", version, 0);
    assert.equal(result.error, "invalid", `version ${version}`);
    assert.deepEqual(result.issues.map((issue) => issue.path), ["version"]);
  }
  assert.equal((await actions.restoreVersion("places", 1, -1)).error, "invalid", "bad baseVersion");
  assert.equal(existsSync(contentFile), false, "nothing written");

  assert.deepEqual(await actions.listVersions("places"), { ok: true, versions: [] });
  await actions.saveDraft("places", defaults.places, 0);
  await actions.publish("places", 1);
  await actions.saveDraft("places", defaults.places.slice(0, 2), 2);
  await actions.publish("places", 3);
  const listed = await actions.listVersions("places");
  assert.equal(listed.ok, true);
  assert.deepEqual(listed.versions.map((item) => item.version), [3]);
  assert.deepEqual(await actions.restoreVersion("places", 9, 4), { ok: false, error: "not_found" });
  assert.deepEqual(await actions.restoreVersion("places", 3, 1), { ok: false, error: "conflict" });
  assert.deepEqual(await actions.restoreVersion("places", 3, 4), { ok: true, version: 5 });
});
