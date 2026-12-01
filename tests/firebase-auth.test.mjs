// E4-06 Firebase Auth adapter, disabled until configured (architecture-E4 §6, §9; baseline SES-01..04, FB-04).
// The admin SDK and fetch are stubs: no network, no Firebase project, no real keys.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { afterEach, beforeEach, test } from "node:test";

const require = createRequire(import.meta.url);
const createLoader = require("./load-source.cjs");

const ENV_KEYS = ["NODE_ENV", "ADMIN_AUTH_MOCK", "VERCEL", "ADMIN_HOST", "FIREBASE_PROJECT_ID", "FIREBASE_WEB_API_KEY",
  "FIREBASE_CLIENT_EMAIL", "FIREBASE_PRIVATE_KEY", "FIREBASE_AUTH_EMULATOR_HOST"];
const saved = Object.fromEntries(ENV_KEYS.map((key) => [key, process.env[key]]));
const savedFetch = globalThis.fetch;
const configured = { NODE_ENV: "production", ADMIN_HOST: "admin.example.com", FIREBASE_PROJECT_ID: "demo-p", FIREBASE_WEB_API_KEY: "web-key",
  FIREBASE_CLIENT_EMAIL: "svc@demo-p.example", FIREBASE_PRIVATE_KEY: "-----BEGIN TEST-----\\nnot-a-key\\n-----END TEST-----" };

function setEnv(values) {
  for (const key of ENV_KEYS) delete process.env[key];
  Object.assign(process.env, values);
}

// A fake firebase-admin. Tokens: "id-admin" / "id-user" from sign-in; session cookies "sc-<idToken>"; "sc-revoked" throws.
let sdk;
function fakeSdk() {
  const calls = { init: [], cert: [], revoked: [], verifyId: [] };
  const now = () => Math.floor(Date.now() / 1000);
  // updated 2026-12-01: the admin claim counts only on a verified email (AppSec#7); "unverified" has the claim without it.
  const claimsFor = (token) => (token.endsWith("admin") ? { uid: "u-admin", admin: true, email_verified: true, auth_time: now() }
    : token.endsWith("stale") ? { uid: "u-admin", admin: true, email_verified: true, auth_time: now() - 600 }
      : token.endsWith("unverified") ? { uid: "u-admin", admin: true, email_verified: false, auth_time: now() }
        : { uid: "u-user", email_verified: true, auth_time: now() });
  const auth = {
    verifyIdToken: async (token, checkRevoked) => { calls.verifyId.push(checkRevoked); return claimsFor(token); },
    createSessionCookie: async (token, { expiresIn }) => { calls.expiresIn = expiresIn; return `sc-${token}`; },
    verifySessionCookie: async (cookie, checkRevoked) => {
      assert.equal(checkRevoked, true, "revocation is always checked");
      if (cookie === "sc-down") throw Object.assign(new Error("socket hang up secret-detail"), { code: "app/network-error" });
      if (cookie === "sc-revoked" || !cookie.startsWith("sc-")) throw Object.assign(new Error("auth/session-cookie-revoked"), { code: "auth/session-cookie-revoked" });
      return claimsFor(cookie);
    },
    revokeRefreshTokens: async (uid) => { calls.revoked.push(uid); },
  };
  return {
    calls,
    app: {
      getApps: () => [],
      cert: (value) => { calls.cert.push(value); return { cert: true }; },
      initializeApp: (options, name) => { calls.init.push({ options, name }); return { name }; },
    },
    auth: { getAuth: () => auth },
  };
}

function loadAdapter() {
  const load = createLoader({ "server-only": {}, "next/headers": {}, "firebase-admin/app": sdk.app, "firebase-admin/auth": sdk.auth });
  return { firebase: load("src/lib/firebase/auth.ts"), admin: load("src/lib/admin/auth.ts"), app: load("src/lib/firebase/admin.ts") };
}

// Identity Toolkit stub: records the request; a wrong password gets Google's error body, which must never surface.
let requests;
function stubFetch() {
  requests = [];
  globalThis.fetch = async (url, init) => {
    requests.push({ url: String(url), body: JSON.parse(init.body) });
    const { email, password } = JSON.parse(init.body);
    if (password !== "right-password") {
      return new Response(JSON.stringify({ error: { message: "INVALID_PASSWORD : secret-detail" } }), { status: 400 });
    }
    const idToken = email.startsWith("admin") ? "id-admin" : email.startsWith("stale") ? "id-stale" : email.startsWith("unverified") ? "id-unverified" : "id-user";
    return new Response(JSON.stringify({ idToken }), { status: 200 });
  };
}

beforeEach(() => {
  sdk = fakeSdk();
  stubFetch();
});
afterEach(() => {
  globalThis.fetch = savedFetch;
  setEnv(Object.fromEntries(Object.entries(saved).filter(([, value]) => value !== undefined)));
});

test("not configured: no registration, no SDK, no fetch; the admin stays not_configured", async () => {
  for (const env of [{ NODE_ENV: "production" }, { ...configured, FIREBASE_WEB_API_KEY: "" }, { ...configured, FIREBASE_PRIVATE_KEY: "" },
    { NODE_ENV: "production", FIREBASE_PROJECT_ID: "p", FIREBASE_WEB_API_KEY: "k", FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099" },
    // Credentials plus an emulator host in production: refused (the SDK would skip signature checks).
    { ...configured, FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099" }]) {
    setEnv(env);
    const { firebase, admin, app } = loadAdapter();
    assert.equal(firebase.registerFirebaseAdminAuth(), false, JSON.stringify(env));
    assert.equal(admin.adminMode(), "disabled");
    assert.equal(await app.getFirebaseAdminAuth(), null);
    assert.equal(await firebase.firebaseAdminAuth.signIn("admin@example.com", "right-password"), null);
    assert.equal(await firebase.firebaseAdminAuth.verifySession("sc-id-admin"), null);
  }
  assert.equal(sdk.calls.init.length, 0);
  assert.equal(requests.length, 0);
});

test("configured: registered at import, private key \\n restored, one named app", async () => {
  setEnv(configured);
  const { admin, app } = loadAdapter();
  assert.equal(admin.adminMode(), "firebase");
  await app.getFirebaseAdminAuth();
  await app.getFirebaseAdminAuth();
  assert.equal(sdk.calls.init.length, 1);
  assert.equal(sdk.calls.init[0].name, "vacay-admin");
  assert.equal(sdk.calls.cert[0].privateKey, "-----BEGIN TEST-----\nnot-a-key\n-----END TEST-----");
});

test("happy path: server-side Identity Toolkit sign-in, fresh auth_time, 8h session cookie, then verified", async () => {
  setEnv(configured);
  const { firebase } = loadAdapter();
  assert.deepEqual(await firebase.firebaseAdminAuth.signIn("admin@example.com", "right-password"), { sessionCookie: "sc-id-admin" });
  assert.equal(requests[0].url, "https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=web-key");
  assert.deepEqual(requests[0].body, { email: "admin@example.com", password: "right-password", returnSecureToken: true });
  assert.deepEqual(sdk.calls.verifyId, [true]);
  assert.equal(sdk.calls.expiresIn, 8 * 60 * 60 * 1000);
  assert.deepEqual(await firebase.firebaseAdminAuth.verifySession("sc-id-admin"), { uid: "u-admin" });
  await firebase.firebaseAdminAuth.revoke("u-admin");
  assert.deepEqual(sdk.calls.revoked, ["u-admin"]);
});

// updated 2026-12-01: an admin claim on an unverified email is refused too (AppSec#7).
test("missing admin claim or unverified email -> unauthorized, at sign-in and on every request", async () => {
  setEnv(configured);
  const { firebase } = loadAdapter();
  assert.equal(await firebase.firebaseAdminAuth.signIn("user@example.com", "right-password"), null);
  assert.equal(await firebase.firebaseAdminAuth.verifySession("sc-id-user"), null);
  assert.equal(await firebase.firebaseAdminAuth.signIn("unverified@example.com", "right-password"), null);
  assert.equal(await firebase.firebaseAdminAuth.verifySession("sc-id-unverified"), null);
  assert.equal(sdk.calls.expiresIn, undefined, "no session cookie minted without the claim");
});

test("revoked or expired cookie, and a stale sign-in (auth_time > 5 min), are rejected", async () => {
  setEnv(configured);
  const { firebase } = loadAdapter();
  assert.equal(await firebase.firebaseAdminAuth.verifySession("sc-revoked"), null);
  assert.equal(await firebase.firebaseAdminAuth.verifySession("forged"), null);
  assert.equal(await firebase.firebaseAdminAuth.signIn("stale@example.com", "right-password"), null);
});

// updated 2026-12-01: an infrastructure failure throws (EM#3) so admin/auth.ts answers `unavailable` instead of `invalid`.
test("Identity Toolkit error text never reaches the client: a wrong password is a plain null; a network or 5xx failure throws", async () => {
  setEnv(configured);
  const { firebase, admin } = loadAdapter();
  const wrong = await firebase.firebaseAdminAuth.signIn("admin@example.com", "wrong");
  assert.equal(wrong, null);
  globalThis.fetch = async () => { throw new Error("ECONNREFUSED secret-detail"); };
  await assert.rejects(firebase.firebaseAdminAuth.signIn("admin@example.com", "right-password"));
  globalThis.fetch = async () => new Response(JSON.stringify({ error: { message: "secret-detail" } }), { status: 503 });
  await assert.rejects(firebase.firebaseAdminAuth.signIn("admin@example.com", "right-password"), { code: "identitytoolkit/503" });
  await assert.rejects(firebase.firebaseAdminAuth.verifySession("sc-down"), { code: "app/network-error" });
  assert.equal(sdk.calls.verifyId.length, 0);
  // Through the admin layer the client sees `unavailable` and the log has the code only.
  const original = console.error;
  const logged = [];
  console.error = (line) => logged.push(line);
  const headers = { origin: "https://admin.example.com", "x-forwarded-for": "9.9.9.9" };
  const load = createLoader({ "server-only": {}, "firebase-admin/app": sdk.app, "firebase-admin/auth": sdk.auth,
    "next/headers": { cookies: async () => ({ get: () => undefined, set: () => {} }), headers: async () => ({ get: (name) => headers[name] ?? null }) } });
  load("src/lib/firebase/auth.ts");
  try {
    assert.deepEqual(await load("src/lib/admin/auth.ts").adminLogin("admin@example.com", "right-password"), { ok: false, error: "unavailable" });
  } finally {
    console.error = original;
  }
  assert.deepEqual(logged, ["[admin] signIn: identitytoolkit/503"]);
  assert.equal(admin.adminMode(), "firebase");
});

test("the Auth emulator is used only in development", async () => {
  setEnv({ NODE_ENV: "development", FIREBASE_PROJECT_ID: "demo-p", FIREBASE_WEB_API_KEY: "fake", FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099" });
  const { firebase, admin } = loadAdapter();
  assert.equal(admin.adminMode(), "firebase");
  await firebase.firebaseAdminAuth.signIn("admin@example.com", "right-password");
  assert.equal(requests[0].url, "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=fake");
  assert.deepEqual(sdk.calls.init[0].options, { projectId: "demo-p" }, "no credentials against the emulator");
});

test("set-admin-claim refuses a real project without --project and --confirm, before loading any SDK", async () => {
  const { parseArgs } = await import("../scripts/set-admin-claim.mjs");
  assert.match(parseArgs(["admin@example.com"], {}).error, /--project <id> --confirm/);
  assert.match(parseArgs(["admin@example.com", "--project", "p"], {}).error, /owner-only/);
  assert.match(parseArgs(["not-an-email"], {}).error, /usage/);
  assert.deepEqual(parseArgs(["admin@example.com", "--project", "p", "--confirm"], {}), { email: "admin@example.com", projectId: "p", real: true });
  assert.deepEqual(parseArgs(["admin@example.com"], { FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099" }),
    { email: "admin@example.com", emulator: "127.0.0.1:9099", projectId: "demo-vacay" });
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith("FIREBASE_")));
  const run = spawnSync(process.execPath, ["scripts/set-admin-claim.mjs", "admin@example.com"], { env, encoding: "utf8" });
  assert.equal(run.status, 2);
  assert.match(run.stderr, /owner-only/);
});

test("FB-04 server-only proof: no admin SDK or key material in the client bundle", { skip: !existsSync(".next/static") && "no build" }, () => {
  const files = readdirSync(".next/static", { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile())
    .map((entry) => path.join(entry.parentPath, entry.name));
  assert.ok(files.length > 0);
  const hits = files.filter((file) => /firebase-admin|private_key|FIREBASE_PRIVATE_KEY|client_email/.test(readFileSync(file, "latin1")));
  assert.deepEqual(hits, []);
});
