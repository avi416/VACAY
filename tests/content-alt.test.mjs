// PR-2 U-N: alt text is checked on publish only (missingAlt, schema.ts), with decorative images allowed; and the optional
// Google site-verification token in settings. The publish path runs the real actions.ts as in admin-actions.test.mjs.
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeEach, test } from "node:test";

const require = createRequire(import.meta.url);
const createLoader = require("./load-source.cjs");
const jar = new Map();
const nextHeaders = {
  cookies: async () => ({ get: (name) => (jar.has(name) ? { name, value: jar.get(name) } : undefined), set: (name, value) => (value ? jar.set(name, value) : jar.delete(name)) }),
  headers: async () => ({ get: (name) => ({ origin: "https://admin.example.com", host: "admin.example.com", "x-forwarded-for": "9.9.9.9" })[name.toLowerCase()] ?? null }),
};
const nextCache = { cacheTag: () => {}, cacheLife: () => {}, updateTag: () => {} };
const contentFile = path.join(mkdtempSync(path.join(tmpdir(), "alt-")), "content.json");
const localProvider = createLoader()("src/lib/content/local-provider.ts");
const content = createLoader({ "next/cache": nextCache, "./local-provider": { createLocalProvider: () => localProvider.createLocalProvider(contentFile) } })("src/lib/content/index.ts");
const load = createLoader({ "next/headers": nextHeaders, "next/navigation": { redirect: () => { throw new Error("redirect"); } }, "@/lib/content": content });
const actions = load("src/app/admin/actions.ts");
const session = load("src/lib/admin/session.ts");
const limits = load("src/lib/admin/limits.ts");
const { MOCK_UID } = load("src/lib/admin/auth.ts");
const { defaults } = load("src/lib/content/defaults.ts");
const { missingAlt, validateDoc, SCHEMA_VERSION } = load("src/lib/content/schema.ts");
const { siteVerification } = createLoader({ "@/content/site": { site: {} } })("src/lib/seo.ts");

const SECRET = "s".repeat(32);
beforeEach(() => {
  for (const key of ["VERCEL", "FIREBASE_STORAGE_BUCKET"]) delete process.env[key];
  Object.assign(process.env, { NODE_ENV: "development", ADMIN_AUTH_MOCK: "1", ADMIN_SESSION_SECRET: SECRET, ADMIN_HOST: "admin.example.com", CONTENT_PROVIDER: "local" });
  rmSync(contentFile, { force: true });
  jar.clear();
  jar.set(session.SESSION_COOKIE, session.stampSession(session.createSessionValue(MOCK_UID, SECRET)));
  limits.resetLimits();
});

const docOf = (key, data) => ({ schemaVersion: SCHEMA_VERSION[key], key, version: 1, published: null, draft: { data, updatedAt: "2026-12-01T10:00:00.000Z" } });

test("every image in the defaults is described or decorative, so publishing the defaults passes the alt check", () => {
  let images = 0;
  for (const [key, data] of Object.entries(defaults)) {
    assert.deepEqual(missingAlt(data), [], key);
    JSON.stringify(data, (k, v) => { if (v && typeof v.src === "string") images += 1; return v; });
  }
  assert.ok(images > 50, `walked ${images} images`);
});

test("the rule: text, or alt \"\" not marked `decorative: false`; missing, blank or undescribed uploads are blocked", () => {
  const img = (extra) => ({ src: "/images/a.webp", width: 1, height: 1, ...extra });
  assert.deepEqual(missingAlt(img({ alt: "חוף" })), []);
  assert.deepEqual(missingAlt(img({ alt: "" })), [], "legacy alt \"\" = decorative");
  assert.deepEqual(missingAlt(img({ alt: "", decorative: true })), []);
  for (const bad of [img({}), img({ alt: "   " }), img({ alt: "", decorative: false }), img({ alt: " ", decorative: false })]) {
    assert.equal(missingAlt(bad).length, 1, JSON.stringify(bad));
  }
  const nested = { hero: { images: [img({ alt: "x" }), img({ alt: "", decorative: false })] } };
  assert.deepEqual(missingAlt(nested), [{ path: "hero.images[1].alt", message: "חסר טקסט חלופי לתמונה: hero.images[1]" }]);
});

test("the schema accepts the decorative flag and keeps rejecting unknown image keys", () => {
  const data = structuredClone(defaults.home);
  data.hero.images[0] = { ...data.hero.images[0], alt: "", decorative: true };
  assert.equal(validateDoc("home", docOf("home", data)).ok, true);
  data.hero.images[0] = { ...data.hero.images[0], decorative: "yes" };
  assert.equal(validateDoc("home", docOf("home", data)).ok, false);
});

test("failure path: an informative image without alt saves as a draft, publish is blocked with the Hebrew list", async () => {
  const data = structuredClone(defaults.home);
  data.hero.images[0] = { ...data.hero.images[0], alt: "", decorative: false };
  assert.deepEqual(await actions.saveDraft("home", data, 0), { ok: true, version: 1 });
  const result = await actions.publish("home", 1);
  assert.equal(result.ok, false);
  assert.equal(result.error, "invalid");
  assert.deepEqual(result.issues, [{ path: "hero.images[0].alt", message: "חסר טקסט חלופי לתמונה: hero.images[0]" }]);
  // Described: the same draft publishes.
  data.hero.images[0].alt = "נוף חוף";
  assert.deepEqual(await actions.saveDraft("home", data, 1), { ok: true, version: 2 });
  assert.deepEqual(await actions.publish("home", 2), { ok: true, version: 3 });
});

test("publishing the defaults succeeds, every collection", async () => {
  for (const [key, data] of Object.entries(defaults)) {
    limits.resetLimits();
    assert.deepEqual(await actions.saveDraft(key, structuredClone(data), 0), { ok: true, version: 1 }, key);
    assert.deepEqual(await actions.publish(key, 1), { ok: true, version: 2 }, key);
  }
});

test("googleVerification: optional, the Search Console token pattern, and the root metadata", () => {
  const withToken = (token) => {
    const data = structuredClone(defaults.settings);
    data.seo.googleVerification = token;
    return validateDoc("settings", docOf("settings", data));
  };
  assert.equal(validateDoc("settings", docOf("settings", defaults.settings)).ok, true, "absent is fine");
  assert.equal(withToken("aB3_-xYz0123456789AbCdEfGhIjKlMnOpQrStUv").ok, true);
  for (const bad of ["short_token_123", "a".repeat(101), "abc def ghi jkl mno pqr", "<meta name=\"google-site-verification\">", ""]) {
    assert.equal(withToken(bad).ok, false, bad);
  }
  assert.deepEqual(siteVerification("aB3_-xYz0123456789AbCdEf"), { google: "aB3_-xYz0123456789AbCdEf" });
  assert.equal(siteVerification(undefined), undefined);
});
