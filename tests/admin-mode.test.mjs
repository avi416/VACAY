// E4-14b (baseline FC-01, FC-02, FC-04): the admin mode fails closed, the mock exists only in local development, and
// the mock module never reaches a client bundle. Actions -> `unavailable` when disabled: tests/admin-actions.test.mjs.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { test } from "node:test";

const require = createRequire(import.meta.url);
const createLoader = require("./load-source.cjs");
const KEYS = ["NODE_ENV", "ADMIN_AUTH_MOCK", "ADMIN_SESSION_SECRET", "VERCEL", "FIREBASE_PROJECT_ID", "FIREBASE_WEB_API_KEY",
  "FIREBASE_CLIENT_EMAIL", "FIREBASE_PRIVATE_KEY", "FIREBASE_AUTH_EMULATOR_HOST", "GOOGLE_OAUTH_CLIENT_ID", "GOOGLE_OAUTH_CLIENT_SECRET"];
const SECRET = "s".repeat(32);

function withEnv(env, fn) {
  const saved = Object.fromEntries(KEYS.map((key) => [key, process.env[key]]));
  for (const key of KEYS) delete process.env[key];
  Object.assign(process.env, env);
  try {
    return fn(createLoader({ "server-only": {} })("src/lib/admin/mode.ts"));
  } finally {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

test("empty env in production -> disabled, and the proxy treats it as unavailable", () => {
  withEnv({ NODE_ENV: "production" }, (mode) => {
    assert.equal(mode.adminMode(), "disabled");
    assert.equal(mode.adminAvailable(), false);
  });
});

test("mock only with NODE_ENV=development + ADMIN_AUTH_MOCK=1 + VERCEL unset", () => {
  withEnv({ NODE_ENV: "development", ADMIN_AUTH_MOCK: "1", ADMIN_SESSION_SECRET: SECRET }, (mode) => {
    assert.equal(mode.adminMode(), "mock");
    assert.equal(mode.adminAvailable(), true);
  });
  const refused = [
    { NODE_ENV: "production", ADMIN_AUTH_MOCK: "1", ADMIN_SESSION_SECRET: SECRET },
    { NODE_ENV: "test", ADMIN_AUTH_MOCK: "1", ADMIN_SESSION_SECRET: SECRET },
    { NODE_ENV: "development", ADMIN_AUTH_MOCK: "true", ADMIN_SESSION_SECRET: SECRET },
    { NODE_ENV: "development", ADMIN_AUTH_MOCK: "1", ADMIN_SESSION_SECRET: SECRET, VERCEL: "1" },
    { NODE_ENV: "development", ADMIN_AUTH_MOCK: "1", ADMIN_SESSION_SECRET: "short" },
  ];
  for (const env of refused) {
    withEnv(env, (mode) => {
      assert.throws(() => mode.adminMode(), JSON.stringify(env));
      assert.equal(mode.adminAvailable(), false, `a bad mock flag is 503, never mock: ${JSON.stringify(env)}`);
    });
  }
});

test("Firebase mode needs full credentials (or the Auth emulator in development only) and the adapter", () => {
  const firebase = { FIREBASE_PROJECT_ID: "demo", FIREBASE_WEB_API_KEY: "k", FIREBASE_CLIENT_EMAIL: "e", FIREBASE_PRIVATE_KEY: "p",
    GOOGLE_OAUTH_CLIENT_ID: "gid", GOOGLE_OAUTH_CLIENT_SECRET: "gsecret" }; // updated 2026-12-01 (P-D9): + the Google OAuth client
  withEnv({ NODE_ENV: "production", ...firebase }, (mode) => {
    assert.equal(mode.adminAvailable(), true);
    assert.equal(mode.adminMode(), "disabled", "no registered adapter -> disabled");
    mode.setFirebaseAdminAuth({ signInWithGoogle: async () => null, verifySession: async () => null, revoke: async () => {} });
    assert.equal(mode.adminMode(), "firebase");
  });
  const emulator = { FIREBASE_PROJECT_ID: "demo", FIREBASE_WEB_API_KEY: "k", FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099",
    GOOGLE_OAUTH_CLIENT_ID: "gid", GOOGLE_OAUTH_CLIENT_SECRET: "gsecret" }; // updated 2026-12-01 (P-D9)
  withEnv({ NODE_ENV: "production", ...emulator }, (mode) => assert.equal(mode.adminAvailable(), false));
  withEnv({ NODE_ENV: "development", ...emulator }, (mode) => assert.equal(mode.adminAvailable(), true));
});

const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(dir, e.name)) : [path.join(dir, e.name)]));

test("FC-04: the mock marker is absent from every client asset", { skip: !existsSync(".next/static") && "no build" }, () => {
  const hits = files(".next/static").filter((file) => readFileSync(file).includes("VACAY_ADMIN_MOCK_MARKER"));
  assert.deepEqual(hits, []);
});

// E4-14c gap closed 2026-12-01: the Storage image host enters img-src only with the Firebase content provider.
test("img-src allows the Storage host only when CONTENT_PROVIDER=firebase", () => {
  const imgSrc = (provider) => {
    const saved = process.env.CONTENT_PROVIDER;
    if (provider === undefined) delete process.env.CONTENT_PROVIDER;
    else process.env.CONTENT_PROVIDER = provider;
    try {
      return createLoader({})("src/lib/admin/csp.ts").siteCsp(true).split("; ").find((d) => d.startsWith("img-src"));
    } finally {
      if (saved === undefined) delete process.env.CONTENT_PROVIDER;
      else process.env.CONTENT_PROVIDER = saved;
    }
  };
  assert.equal(imgSrc(undefined), "img-src 'self' data:");
  assert.equal(imgSrc("local"), "img-src 'self' data:");
  // updated 2026-12-01 (E9 review): only this project's bucket path, and nothing without a valid bucket.
  const savedBucket = process.env.FIREBASE_STORAGE_BUCKET;
  try {
    delete process.env.FIREBASE_STORAGE_BUCKET;
    assert.equal(imgSrc("firebase"), "img-src 'self' data:");
    process.env.FIREBASE_STORAGE_BUCKET = "demo-vacay.firebasestorage.app";
    assert.equal(imgSrc("firebase"), "img-src 'self' data: https://firebasestorage.googleapis.com/v0/b/demo-vacay.firebasestorage.app/o/");
    process.env.FIREBASE_STORAGE_BUCKET = "bad bucket/..";
    assert.equal(imgSrc("firebase"), "img-src 'self' data:");
  } finally {
    if (savedBucket === undefined) delete process.env.FIREBASE_STORAGE_BUCKET;
    else process.env.FIREBASE_STORAGE_BUCKET = savedBucket;
  }
});

test("E9: a hero crop is found by its local path and by its migrated Storage name", () => {
  const { heroCrop } = createLoader({})("src/components/ui/hero-crop.ts");
  const local = { src: "/images/hero/hero-greece.webp", width: 542, height: 231 };
  const stored = { ...local, src: "https://firebasestorage.googleapis.com/v0/b/demo-vacay.firebasestorage.app/o/content-images%2F8d63d8c75a83.webp?alt=media" };
  assert.deepEqual(heroCrop(stored), heroCrop(local));
  assert.equal(heroCrop({ ...local, src: "https://firebasestorage.googleapis.com/v0/b/x/o/content-images%2F000000000000.webp" }), undefined);
  // The stored names are the migration's sha256:12 of the files; a changed file needs a new name here.
  const source = readFileSync("src/components/ui/hero-crop.ts", "utf8");
  for (const file of ["hero-greece", "hero-inspiration"]) {
    const name = createHash("sha256").update(readFileSync(`public/images/hero/${file}.webp`)).digest("hex").slice(0, 12);
    assert.ok(source.includes(`"${name}.webp": "/images/hero/${file}.webp"`), `${file}: stored name is current`);
  }
});

test("the production build guard also refuses every Firebase emulator host", () => {
  const guard = readFileSync("src/lib/admin/env.ts", "utf8");
  for (const flag of ["FIRESTORE_EMULATOR_HOST", "FIREBASE_AUTH_EMULATOR_HOST", "FIREBASE_STORAGE_EMULATOR_HOST"]) assert.ok(guard.includes(`"${flag}"`), flag);
});
