// The cruises hero video (2026-12): the inspector (type by bytes, size, duration, resolution), the guarded upload
// actions (pieces, then the whole), the content schema, the publish-only rule, the CSP source and the Storage rule.
// The fixtures in tests/fixtures/video/ were made with ffmpeg from a plain colour (a few KB each):
// ok.mp4 / ok.webm (2s, 320x180), long.mp4 / long.webm (31s), wide.mp4 (2560x1440), hevc.mp4 (H.265).
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, test } from "node:test";

const jar = new Map();
let requestHeaders = {};
const nextHeaders = {
  cookies: async () => ({
    get: (name) => (jar.has(name) ? { name, value: jar.get(name) } : undefined),
    set: (name, value) => (value ? jar.set(name, value) : jar.delete(name)),
  }),
  headers: async () => ({ get: (name) => requestHeaders[name.toLowerCase()] ?? null }),
};
const nextNavigation = { redirect: (url) => { throw Object.assign(new Error("NEXT_REDIRECT"), { url }); } };
const nextCache = { cacheTag: () => {}, cacheLife: () => {}, updateTag: () => {} };

const require = createRequire(import.meta.url);
const createLoader = require("./load-source.cjs");
const contentFile = path.join(mkdtempSync(path.join(tmpdir(), "video-")), "content.json");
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
const video = load("src/lib/video/inspect.ts");
const schema = load("src/lib/content/schema.ts");

const ENV_KEYS = ["NODE_ENV", "ADMIN_AUTH_MOCK", "ADMIN_SESSION_SECRET", "VERCEL", "ADMIN_HOST", "CONTENT_PROVIDER", "FIREBASE_STORAGE_BUCKET"];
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
  jar.set(session.SESSION_COOKIE, session.stampSession(session.createSessionValue(MOCK_UID, SECRET)));
  requestHeaders = { ...SAME_ORIGIN };
  limits.resetLimits();
});
afterEach(() => {
  for (const src of created.splice(0)) rmSync(path.join(DEV_UPLOAD_DIR, path.basename(src)), { force: true });
  setEnv(Object.fromEntries(Object.entries(saved).filter(([, value]) => value !== undefined)));
});

const fixture = (name) => new Uint8Array(readFileSync(path.join("tests", "fixtures", "video", name)));
const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...new Array(40).fill(0)]);
let counter = 0;
const uploadId = () => (++counter).toString(16).padStart(32, "0");

/** Sends `bytes` as the browser does: pieces of VIDEO_CHUNK_BYTES, then the finish call. */
async function send(bytes, id = uploadId()) {
  const count = Math.max(1, Math.ceil(bytes.length / video.VIDEO_CHUNK_BYTES));
  for (let index = 0; index < count; index += 1) {
    const piece = await actions.uploadVideoPiece(id, index, new Blob([bytes.subarray(index * video.VIDEO_CHUNK_BYTES, (index + 1) * video.VIDEO_CHUNK_BYTES)]));
    if (!piece.ok) return piece;
  }
  return actions.finishVideoUpload(id, count);
}

test("inspectVideo: MP4 (H.264) and WebM by their bytes, with the size and the duration the header declares", () => {
  assert.deepEqual(video.inspectVideo(fixture("ok.mp4")), { ok: true, type: "mp4", width: 320, height: 180, seconds: 2 });
  assert.deepEqual(video.inspectVideo(fixture("ok.webm")), { ok: true, type: "webm", width: 320, height: 180, seconds: 2 });
});

test("inspectVideo rejects: not a video, H.265, a polyglot tail, a truncated file -> type; 31s -> duration; 2560x1440 -> dimensions; over 15MB -> size", () => {
  const ok = fixture("ok.mp4");
  const rejected = {
    png: PNG,
    html: new Uint8Array(Buffer.from("<!doctype html><script>alert(1)</script>")),
    empty: new Uint8Array(),
    hevc: fixture("hevc.mp4"),
    polyglot: Uint8Array.from([...ok, ...Buffer.from("<script>alert(1)</script>")]),
    truncated: ok.subarray(0, ok.length - 200),
    // The magic bytes alone are not enough: there must be a readable movie header.
    ftypOnly: Uint8Array.from([0, 0, 0, 16, ...Buffer.from("ftypisom"), 0, 0, 2, 0]),
    ebmlOnly: Uint8Array.from([0x1a, 0x45, 0xdf, 0xa3, 0x80]),
  };
  for (const [name, bytes] of Object.entries(rejected)) assert.deepEqual(video.inspectVideo(bytes), { ok: false, error: "type" }, name);
  assert.deepEqual(video.inspectVideo(fixture("long.mp4")), { ok: false, error: "duration" });
  assert.deepEqual(video.inspectVideo(fixture("long.webm")), { ok: false, error: "duration" });
  assert.deepEqual(video.inspectVideo(fixture("wide.mp4")), { ok: false, error: "dimensions" });
  assert.deepEqual(video.inspectVideo(new Uint8Array(video.MAX_VIDEO_BYTES + 1)), { ok: false, error: "size" });
  assert.equal(video.MAX_VIDEO_BYTES, 15 * 1024 * 1024);
  assert.equal(video.MAX_VIDEO_SECONDS, 30);
  assert.deepEqual([video.MAX_VIDEO_LONG, video.MAX_VIDEO_SHORT], [1920, 1080]);
});

test("upload: the stored name is the content hash, the address passes the schema, delete removes the file", async () => {
  const result = await send(fixture("ok.mp4"));
  assert.equal(result.ok, true);
  created.push(result.video.file);
  assert.match(result.video.file, /^\/uploads-dev\/[a-f0-9]{12}\.mp4$/);
  assert.deepEqual([result.video.type, result.video.width, result.video.height], ["mp4", 320, 180]);
  assert.ok(existsSync(path.join(DEV_UPLOAD_DIR, path.basename(result.video.file))));
  const webm = await send(fixture("ok.webm"));
  created.push(webm.video.file);
  assert.match(webm.video.file, /\.webm$/);
  const hero = { ...defaults.cruisesPage.hero, media: "video", video: { ...result.video } };
  assert.deepEqual(await actions.saveDraft("cruisesPage", { ...defaults.cruisesPage, hero }, 0), { ok: true, version: 1 });
  // Publish needs the poster and the description.
  const blocked = await actions.publish("cruisesPage", 1);
  assert.equal(blocked.error, "invalid");
  assert.deepEqual(blocked.issues.map((issue) => issue.path), ["hero.video.poster", "hero.video.description"]);
  const complete = { ...hero, video: { ...result.video, poster: defaults.cruisesPage.hero.image, description: "אוניית קרוזים מפליגה בים" } };
  assert.deepEqual(await actions.saveDraft("cruisesPage", { ...defaults.cruisesPage, hero: complete }, 1), { ok: true, version: 2 });
  assert.deepEqual(await actions.publish("cruisesPage", 2), { ok: true, version: 3 });
  assert.deepEqual(await actions.deleteVideo(result.video.file), { ok: true });
  assert.equal(existsSync(path.join(DEV_UPLOAD_DIR, path.basename(result.video.file))), false);
  assert.equal((await actions.deleteVideo("/uploads-dev/../../package.json")).error, "invalid");
  assert.equal((await actions.deleteVideo("/uploads-dev/0123456789ab.png")).error, "invalid");
});

test("the server refuses: a file that is not a video, a piece that is too big, too many pieces, 31 seconds, 2560x1440", async () => {
  // The first piece must start as an MP4 or a WebM: a renamed image or page is refused before anything is stored.
  for (const bytes of [PNG, new Uint8Array(Buffer.from("<!doctype html>")), new Uint8Array()]) {
    assert.deepEqual(await actions.uploadVideoPiece(uploadId(), 0, new File([bytes], "movie.mp4", { type: "video/mp4" })), { ok: false, error: "type" });
  }
  assert.deepEqual(await actions.uploadVideoPiece(uploadId(), 0, "not a file"), { ok: false, error: "type" });
  assert.deepEqual(await actions.uploadVideoPiece(uploadId(), 0, new Blob([new Uint8Array(video.VIDEO_CHUNK_BYTES + 1)])), { ok: false, error: "size" });
  // At most MAX_VIDEO_CHUNKS pieces of VIDEO_CHUNK_BYTES: together never more than 15MB.
  assert.ok(video.MAX_VIDEO_CHUNKS * video.VIDEO_CHUNK_BYTES <= video.MAX_VIDEO_BYTES);
  assert.equal((await actions.uploadVideoPiece(uploadId(), video.MAX_VIDEO_CHUNKS, new Blob([fixture("ok.mp4")]))).error, "invalid");
  assert.equal((await actions.finishVideoUpload(uploadId(), video.MAX_VIDEO_CHUNKS + 1)).error, "invalid");
  for (const id of ["", "../x", "A".repeat(32), "0".repeat(31)]) assert.equal((await actions.uploadVideoPiece(id, 0, new Blob([fixture("ok.mp4")]))).error, "invalid", id);
  assert.deepEqual(await send(fixture("long.mp4")), { ok: false, error: "duration" });
  assert.deepEqual(await send(fixture("wide.mp4")), { ok: false, error: "dimensions" });
  assert.deepEqual(await send(fixture("hevc.mp4")), { ok: false, error: "type" });
  // A piece that never arrived: nothing is stored.
  const id = uploadId();
  assert.deepEqual(await actions.uploadVideoPiece(id, 0, new Blob([fixture("ok.mp4")])), { ok: true });
  assert.equal((await actions.finishVideoUpload(id, 2)).error, "invalid");
  // The pieces are removed after the finish call, so the same upload cannot be finished twice.
  assert.equal((await actions.finishVideoUpload(id, 1)).error, "invalid");
});

test("the video actions are guarded: no session, a foreign Origin, the write budget, no store in production", async () => {
  const calls = () => [
    ["uploadVideoPiece", () => actions.uploadVideoPiece(uploadId(), 0, new Blob([fixture("ok.mp4")]))],
    ["finishVideoUpload", () => actions.finishVideoUpload(uploadId(), 1)],
    ["deleteVideo", () => actions.deleteVideo("/uploads-dev/0123456789ab.mp4")],
  ];
  jar.clear();
  for (const [name, call] of calls()) assert.deepEqual(await call(), { ok: false, error: "unauthorized" }, name);
  jar.set(session.SESSION_COOKIE, session.stampSession(session.createSessionValue(MOCK_UID, SECRET)));
  requestHeaders = { ...SAME_ORIGIN, origin: "https://evil.example" };
  for (const [name, call] of calls()) assert.deepEqual(await call(), { ok: false, error: "forbidden_origin" }, name);
  requestHeaders = { ...SAME_ORIGIN };
  process.env.CONTENT_PROVIDER = "firebase"; // in development the Firebase stub has no store
  for (const [name, call] of calls()) assert.deepEqual(await call(), { ok: false, error: "not_available" }, name);
  process.env.CONTENT_PROVIDER = "local";
  limits.resetLimits();
  for (let i = 0; i < limits.WRITES_PER_UID; i += 1) await actions.deleteVideo("/uploads-dev/0123456789ab.mp4");
  for (const [name, call] of calls()) assert.deepEqual(await call(), { ok: false, error: "rate_limited" }, name);
});

const BUCKET = "demo-vacay.firebasestorage.app";
const stored = `https://firebasestorage.googleapis.com/v0/b/${BUCKET}/o/content-video%2F0123456789ab.mp4?alt=media`;
const doc = (hero) => ({ schemaVersion: 1, key: "cruisesPage", version: 1, published: null, draft: { data: { ...defaults.cruisesPage, hero }, updatedAt: "2026-12-02T10:00:00.000Z" } });
const heroWith = (file, extra = {}) => ({ ...defaults.cruisesPage.hero, media: "video", video: { file, type: "mp4", width: 1280, height: 720, ...extra } });

test("schema: the hero video is optional; its file is an upload of this project only", () => {
  const firebase = { provider: "firebase", storageBucket: BUCKET };
  assert.equal(schema.validateDoc("cruisesPage", doc(defaults.cruisesPage.hero), firebase).ok, true, "no video: as before");
  assert.equal(schema.validateDoc("cruisesPage", doc({ ...defaults.cruisesPage.hero, media: "image" }), firebase).ok, true);
  assert.equal(schema.validateDoc("cruisesPage", doc(heroWith(stored)), firebase).ok, true);
  assert.equal(schema.validateDoc("cruisesPage", doc(heroWith("/uploads-dev/0123456789ab.webm")), { provider: "local" }).ok, true);
  const refused = [
    "/uploads-dev/0123456789ab.mp4", // a dev upload is not valid with the Firebase provider
    "https://evil.example/movie.mp4",
    stored.replace(BUCKET, "other-bucket"),
    stored.replace("content-video", "content-images"),
    stored.replace("content-video%2F", "content-video%2F..%2Fprivate%2F"),
    `${stored}&token=x`,
    "/images/hero/movie.mp4",
    "javascript:alert(1)",
  ];
  for (const file of refused) assert.equal(schema.validateDoc("cruisesPage", doc(heroWith(file)), firebase).ok, false, file);
  assert.equal(schema.validateDoc("cruisesPage", doc({ ...defaults.cruisesPage.hero, media: "gif" }), firebase).ok, false);
  assert.equal(schema.validateDoc("cruisesPage", doc(heroWith(stored, { autoplay: true })), firebase).ok, false, "an unknown field is refused");
  // The vacations hero has no video.
  const vacations = { schemaVersion: 1, key: "vacationsPage", version: 1, published: null, draft: { data: { ...defaults.vacationsPage, hero: { ...defaults.vacationsPage.hero, media: "video" } }, updatedAt: "2026-12-02T10:00:00.000Z" } };
  assert.equal(schema.validateDoc("vacationsPage", vacations, firebase).ok, false);
});

test("publish rule: a video opening needs the file, a poster and a description; an image opening needs nothing more", () => {
  const paths = (hero) => schema.missingHeroVideo({ hero }).map((issue) => issue.path);
  assert.deepEqual(paths(defaults.cruisesPage.hero), []);
  assert.deepEqual(paths({ ...defaults.cruisesPage.hero, media: "video" }), ["hero.video.file"]);
  assert.deepEqual(paths(heroWith(stored)), ["hero.video.poster", "hero.video.description"]);
  assert.deepEqual(paths(heroWith(stored, { poster: defaults.cruisesPage.hero.image, description: "   " })), ["hero.video.description"]);
  assert.deepEqual(paths(heroWith(stored, { poster: defaults.cruisesPage.hero.image, description: "אונייה בים" })), []);
  // Back to the image: the stored video does not block the publish.
  assert.deepEqual(paths({ ...heroWith(stored), media: "image" }), []);
});

test("CSP: media-src allows this project's bucket path with the Firebase provider only; never the whole host", () => {
  const { siteCsp } = load("src/lib/admin/csp.ts");
  const media = (csp) => csp.split("; ").find((directive) => directive.startsWith("media-src"));
  process.env.CONTENT_PROVIDER = "local";
  assert.equal(media(siteCsp(true)), "media-src 'self'");
  process.env.CONTENT_PROVIDER = "firebase";
  process.env.FIREBASE_STORAGE_BUCKET = BUCKET;
  assert.equal(media(siteCsp(true)), `media-src 'self' https://firebasestorage.googleapis.com/v0/b/${BUCKET}/o/`);
  assert.equal(media(siteCsp(true)).replace("media-src", "img-src").replace("'self'", "'self' data:"), siteCsp(true).split("; ").find((directive) => directive.startsWith("img-src")), "the same source as img-src");
  process.env.FIREBASE_STORAGE_BUCKET = "bad bucket;";
  assert.equal(media(siteCsp(true)), "media-src 'self'");
});

test("storage.rules: content-video is public to get by name and never writable; the upload pieces have no rule", () => {
  const rules = readFileSync("storage.rules", "utf8");
  assert.match(rules, /match \/content-video\/\{file\} \{\s+allow get: if true;\s+allow write: if false;\s+\}/);
  const code = rules.split("\n").filter((line) => !line.trim().startsWith("//")).join("\n");
  assert.doesNotMatch(code, /content-video-tmp/);
  assert.doesNotMatch(code, /allow (read|list)/);
});

test("the site markup: a silent looping video without browser controls, and a pause button with aria-pressed", () => {
  const source = readFileSync("src/components/sections/HeroVideo.tsx", "utf8");
  for (const attribute of ["autoPlay", "muted", "loop", "playsInline", 'preload="metadata"', "poster={posterSrc}", 'aria-hidden="true"']) assert.ok(source.includes(attribute), attribute);
  assert.doesNotMatch(source, /<video[^>]*\scontrols/);
  assert.match(source, /<button type="button"[^>]*aria-label="השהיית הווידאו" aria-pressed=\{isPaused\}/);
  assert.match(source, /onError=\{\(\) => setIsFailed\(true\)\}/);
  assert.match(source, /saveData === true/);
  // Owner 2026-12-02: no blue haze over the video; the heading keeps a stronger shadow instead.
  const css = readFileSync("src/components/sections/vacations-hero.module.css", "utf8");
  assert.match(css, /\.root \.plain\.plain::before \{ background: none; \}/);
  assert.match(css, /\.root \.plain\.plain > \* \{ text-shadow: var\(--tile-text-shadow\); \}/);
  assert.match(readFileSync("src/components/sections/VacationsHero.tsx", "utf8"), /video \? `\$\{home\.copy\} \$\{styles\.plain\}` : home\.copy/);
  // Owner 2026-12-02: the video and its poster fill the stage at any width (no cap from the poster file's own width).
  assert.doesNotMatch(source, /maxInlineSize|frameWidth/);
  assert.match(source, /prefers-reduced-motion: reduce/);
});

// 2026-12-02: an MP4 whose index (`moov`) is at its end starts a round trip later in the browser, so the upload moves
// it to the front. long.mp4 and wide.mp4 were written by ffmpeg without faststart (index last); ok.mp4 with it.
test("fast start: the index of an uploaded MP4 moves to the front, and the video itself is unchanged", () => {
  const { fastStartMp4 } = load("src/lib/video/faststart.ts");
  const top = (bytes) => {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const found = [];
    for (let offset = 0; offset + 8 <= bytes.length; ) {
      const size = view.getUint32(offset);
      found.push({ type: String.fromCharCode(...bytes.subarray(offset + 4, offset + 8)), start: offset, size });
      offset += size;
    }
    return found;
  };
  const find = (bytes, name) => { const at = Buffer.from(bytes).indexOf(name); return { at, first: new DataView(bytes.buffer, bytes.byteOffset).getUint32(at + 4 + 8) }; };
  for (const name of ["long.mp4", "wide.mp4"]) {
    const before = fixture(name);
    const order = top(before).map((box) => box.type);
    assert.ok(order.indexOf("moov") > order.indexOf("mdat"), `${name}: the fixture has its index last`);
    const after = fastStartMp4(before);
    assert.equal(after.length, before.length, name);
    const boxes = top(after);
    assert.deepEqual(boxes.slice(0, 2).map((box) => box.type), ["ftyp", "moov"], name);
    const moov = boxes[1];
    // The sample data is byte-for-byte the same, moved down by the size of the index...
    const [mdatBefore, mdatAfter] = [top(before).find((box) => box.type === "mdat"), boxes.find((box) => box.type === "mdat")];
    assert.equal(mdatAfter.start, mdatBefore.start + moov.size, name);
    assert.deepEqual(Buffer.from(after.subarray(mdatAfter.start, mdatAfter.start + mdatAfter.size)), Buffer.from(before.subarray(mdatBefore.start, mdatBefore.start + mdatBefore.size)), name);
    // ...and the first chunk offset in the index points at the same bytes as before.
    assert.equal(find(after, "stco").first, find(before, "stco").first + moov.size, name);
    // The limits are read from the moved index exactly as before.
    assert.deepEqual(video.inspectVideo(after), video.inspectVideo(before), name);
    assert.equal(fastStartMp4(after), after, "a second pass changes nothing");
  }
  const ready = fixture("ok.mp4");
  assert.equal(fastStartMp4(ready), ready, "an index already in front is left alone");
  // Not an MP4, or a broken one: returned as it is, never thrown.
  for (const bytes of [fixture("ok.webm"), PNG, new Uint8Array(), ready.subarray(0, 100)]) assert.equal(fastStartMp4(bytes), bytes);
  assert.match(readFileSync("src/app/admin/actions.ts", "utf8"), /saveVideo\(store, inspected\.type === "mp4" \? fastStartMp4\(bytes\) : bytes, inspected\.type\)/);
});
