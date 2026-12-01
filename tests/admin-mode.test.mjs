// E4-14b (baseline FC-01, FC-02, FC-04): the admin mode fails closed, the mock exists only in local development, and
// the mock module never reaches a client bundle. Actions -> `unavailable` when disabled: tests/admin-actions.test.mjs.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { test } from "node:test";

const require = createRequire(import.meta.url);
const createLoader = require("./load-source.cjs");
const KEYS = ["NODE_ENV", "ADMIN_AUTH_MOCK", "ADMIN_SESSION_SECRET", "VERCEL", "FIREBASE_PROJECT_ID", "FIREBASE_WEB_API_KEY",
  "FIREBASE_CLIENT_EMAIL", "FIREBASE_PRIVATE_KEY", "FIREBASE_AUTH_EMULATOR_HOST"];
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
  const firebase = { FIREBASE_PROJECT_ID: "demo", FIREBASE_WEB_API_KEY: "k", FIREBASE_CLIENT_EMAIL: "e", FIREBASE_PRIVATE_KEY: "p" };
  withEnv({ NODE_ENV: "production", ...firebase }, (mode) => {
    assert.equal(mode.adminAvailable(), true);
    assert.equal(mode.adminMode(), "disabled", "no registered adapter -> disabled");
    mode.setFirebaseAdminAuth({ signIn: async () => null, verifySession: async () => null, revoke: async () => {} });
    assert.equal(mode.adminMode(), "firebase");
  });
  const emulator = { FIREBASE_PROJECT_ID: "demo", FIREBASE_WEB_API_KEY: "k", FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099" };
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
  assert.equal(imgSrc("firebase"), "img-src 'self' data: https://firebasestorage.googleapis.com");
});

test("the production build guard also refuses every Firebase emulator host", () => {
  const guard = readFileSync("src/lib/admin/env.ts", "utf8");
  for (const flag of ["FIRESTORE_EMULATOR_HOST", "FIREBASE_AUTH_EMULATOR_HOST", "FIREBASE_STORAGE_EMULATOR_HOST"]) assert.ok(guard.includes(`"${flag}"`), flag);
});
