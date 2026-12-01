// E4-05 admin auth: fail closed, dev-only mock, requireAdmin, __Host- cookie, Origin, rate limit
// (architecture-E4 §6, baseline SES-03, SES-05, SES-09, FC-01, FC-02).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { afterEach, beforeEach, test } from "node:test";

// A fake request: the cookie jar and the headers that next/headers returns.
const jar = new Map();
const setCalls = [];
let requestHeaders = {};
const nextHeaders = {
  cookies: async () => ({
    get: (name) => (jar.has(name) ? { name, value: jar.get(name) } : undefined),
    set: (name, value, options) => { setCalls.push({ name, value, options }); jar.set(name, value); },
  }),
  headers: async () => ({ get: (name) => requestHeaders[name.toLowerCase()] ?? null }),
};

const require = createRequire(import.meta.url);
const load = require("./load-source.cjs")({ "server-only": {}, "next/headers": nextHeaders });
const auth = load("src/lib/admin/auth.ts");
const session = load("src/lib/admin/session.ts");
const limits = load("src/lib/admin/limits.ts");
const { isSameOrigin, clientIp } = load("src/lib/admin/request.ts");

const ENV_KEYS = ["NODE_ENV", "ADMIN_AUTH_MOCK", "ADMIN_SESSION_SECRET", "VERCEL", "ADMIN_HOST", "FIREBASE_PROJECT_ID",
  "FIREBASE_WEB_API_KEY", "FIREBASE_CLIENT_EMAIL", "FIREBASE_PRIVATE_KEY", "FIREBASE_AUTH_EMULATOR_HOST"];
const saved = Object.fromEntries(ENV_KEYS.map((key) => [key, process.env[key]]));
const SECRET = "s".repeat(32);
// updated 2026-12-01: the cookie is the session value wrapped in a signed activity stamp (SES-04 idle limit, E4-R2).
const stamped = (value, now) => session.stampSession(value, now);
const ADMIN_ORIGIN = { origin: "https://admin.example.com", host: "admin.example.com", "x-forwarded-for": "9.9.9.9" };

function setEnv(values) {
  for (const key of ENV_KEYS) delete process.env[key];
  Object.assign(process.env, values);
}
const mockEnv = { NODE_ENV: "development", ADMIN_AUTH_MOCK: "1", ADMIN_SESSION_SECRET: SECRET, ADMIN_HOST: "admin.example.com" };
const firebaseEnv = { NODE_ENV: "production", ADMIN_HOST: "admin.example.com", FIREBASE_PROJECT_ID: "p", FIREBASE_WEB_API_KEY: "k", FIREBASE_CLIENT_EMAIL: "e", FIREBASE_PRIVATE_KEY: "pk" };

// A stub of the E4-06 adapter: one admin user, one valid session cookie.
const stub = {
  revoked: [],
  signIn: async (email, password) => (email === "admin@example.com" && password === "right-password" ? { sessionCookie: "fb-session" } : null),
  verifySession: async (cookie) => (cookie === "fb-session" ? { uid: "fb-uid" } : null),
  revoke: async (uid) => { stub.revoked.push(uid); },
};

beforeEach(() => {
  jar.clear();
  setCalls.length = 0;
  requestHeaders = { ...ADMIN_ORIGIN };
  limits.resetLimits();
  auth.setFirebaseAdminAuth(null);
});
afterEach(() => setEnv(Object.fromEntries(Object.entries(saved).filter(([, value]) => value !== undefined))));

test("production without Firebase is not_configured: requireAdmin and login both fail closed, even with a forged cookie", async () => {
  setEnv({ NODE_ENV: "production", ADMIN_HOST: "admin.example.com", ADMIN_SESSION_SECRET: SECRET });
  jar.set(session.SESSION_COOKIE, session.createSessionValue("dev-admin", SECRET));
  assert.equal(auth.adminMode(), "disabled");
  assert.deepEqual(await auth.requireAdmin(), { status: "not_configured" });
  assert.deepEqual(await auth.adminLogin("admin@example.com", "right-password"), { ok: false, error: "not_configured" });
  assert.equal(setCalls.length, 0);
  // Firebase env without a registered adapter (E4-06 not wired) is still not_configured.
  setEnv(firebaseEnv);
  assert.deepEqual(await auth.requireAdmin(), { status: "not_configured" });
  // An emulator host does not count in production.
  setEnv({ NODE_ENV: "production", FIREBASE_PROJECT_ID: "p", FIREBASE_WEB_API_KEY: "k", FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099" });
  auth.setFirebaseAdminAuth(stub);
  assert.equal(auth.firebaseConfigured(), false);
});

test("the mock is off unless NODE_ENV=development, ADMIN_AUTH_MOCK=1 and VERCEL unset; any other state throws", () => {
  setEnv(mockEnv);
  assert.equal(auth.adminMode(), "mock");
  for (const env of [
    { ...mockEnv, NODE_ENV: "production" },
    { ...mockEnv, NODE_ENV: "test" },
    { ...mockEnv, VERCEL: "1" },
    { ...mockEnv, VERCEL: "" },
    { ...mockEnv, ADMIN_AUTH_MOCK: "true" },
    { ...firebaseEnv, ADMIN_AUTH_MOCK: "1" },
  ]) {
    setEnv(env);
    assert.throws(() => auth.adminMode(), /ADMIN_AUTH_MOCK/, JSON.stringify(env));
  }
  setEnv({ ...mockEnv, ADMIN_SESSION_SECRET: "x".repeat(31) });
  assert.throws(() => auth.adminMode(), /ADMIN_SESSION_SECRET/);
  setEnv({ ...mockEnv, ADMIN_AUTH_MOCK: "" });
  assert.equal(auth.adminMode(), "disabled", "an empty flag is off, not mock");
});

test("the mock branch is guarded by literal process.env checks that a production build can drop", () => {
  const source = readFileSync("src/lib/admin/env.ts", "utf8"); // updated 2026-11-30: the env decision moved to env.ts (FC-01)
  assert.match(source, /process\.env\.NODE_ENV === "development" && process\.env\.ADMIN_AUTH_MOCK === "1" && process\.env\.VERCEL === undefined/);
  for (const file of ["auth", "session", "limits", "request", "mode", "mock"]) { // updated 2026-11-30
    assert.match(readFileSync(`src/lib/admin/${file}.ts`, "utf8"), /^import "server-only";\n/, file);
  }
});

// updated 2026-12-01: Max-Age is the 30-minute idle limit (SES-04, E4-R2); the 8 h cap is on the signed inner value.
test("mock login sets the __Host- cookie with HttpOnly, Secure, SameSite=Strict, Path=/, no Domain, 30 minutes idle, 8 h cap; requireAdmin is ok", async () => {
  setEnv(mockEnv);
  assert.deepEqual(await auth.adminLogin(undefined, undefined), { ok: true });
  assert.equal(setCalls.length, 1);
  const [{ name, value, options }] = setCalls;
  assert.equal(name, "__Host-vacay_admin");
  assert.deepEqual(options, { httpOnly: true, secure: true, sameSite: "strict", path: "/", maxAge: 30 * 60 });
  assert.equal(session.IDLE_SECONDS, 30 * 60);
  assert.equal(session.SESSION_SECONDS, 8 * 60 * 60);
  const inner = session.unstampSession(value);
  assert.ok(inner, "the cookie carries a valid activity stamp");
  const exp = Number(inner.split(".")[1]);
  assert.ok(Math.abs(exp - (Math.floor(Date.now() / 1000) + 8 * 60 * 60)) <= 2, "the inner value expires 8 hours after login");
  assert.equal("domain" in options, false);
  assert.deepEqual(await auth.requireAdmin(), { status: "ok", uid: "dev-admin" });
});

test("an expired session, a missing cookie and an oversized cookie are unauthorized", async () => {
  setEnv(mockEnv);
  assert.deepEqual(await auth.requireAdmin(), { status: "unauthorized" });
  const now = Math.floor(Date.now() / 1000);
  // updated 2026-12-01: a fresh stamp does not extend an expired inner value (the 8 h cap holds).
  jar.set(session.SESSION_COOKIE, stamped(session.createSessionValue("dev-admin", SECRET, now - session.SESSION_SECONDS - 1)));
  assert.deepEqual(await auth.requireAdmin(), { status: "unauthorized" });
  const value = session.createSessionValue("dev-admin", SECRET, 1_800_000_000);
  assert.ok(session.verifySessionValue(value, SECRET, 1_800_000_000));
  assert.equal(session.verifySessionValue(value, SECRET, 1_800_000_000 + session.SESSION_SECONDS), null, "expired");
  assert.equal(session.verifySessionValue(session.createSessionValue("dev-admin", SECRET, 1_800_000_060), SECRET, 1_800_000_000), null, "exp > now + 8h");
  jar.set(session.SESSION_COOKIE, "x".repeat(session.MAX_COOKIE_LENGTH + 1));
  assert.deepEqual(await auth.requireAdmin(), { status: "unauthorized" });
});

test("a forged signature, another secret, another version or a cut value is unauthorized", async () => {
  setEnv(mockEnv);
  const value = session.createSessionValue("dev-admin", SECRET);
  const [v, exp, uid, mac] = value.split(".");
  const forged = [
    `${v}.${exp}.${uid}.${mac.slice(0, -1)}${mac.endsWith("A") ? "B" : "A"}`,
    `${v}.${exp}.other-admin.${mac}`,
    `${v}.${Number(exp) + 1}.${uid}.${mac}`,
    `v2.${exp}.${uid}.${mac}`,
    session.createSessionValue("dev-admin", "t".repeat(32)),
    `${v}.${exp}.${uid}`,
    "",
  ];
  for (const cookie of forged) {
    jar.set(session.SESSION_COOKIE, stamped(cookie)); // updated 2026-12-01: validly stamped, so the inner check refuses it
    assert.deepEqual(await auth.requireAdmin(), { status: "unauthorized" }, cookie);
  }
});

test("a missing or foreign Origin is forbidden_origin, before the session is read", async () => {
  setEnv(mockEnv);
  jar.set(session.SESSION_COOKIE, stamped(session.createSessionValue("dev-admin", SECRET))); // updated 2026-12-01: stamped cookie
  for (const headers of [
    { host: "admin.example.com" },
    { ...ADMIN_ORIGIN, origin: "https://example.com" },
    { ...ADMIN_ORIGIN, origin: "https://evil.example.com" },
    { ...ADMIN_ORIGIN, origin: "null" },
    { ...ADMIN_ORIGIN, "sec-fetch-site": "same-site" },
  ]) {
    requestHeaders = headers;
    assert.deepEqual(await auth.requireAdmin(), { status: "forbidden_origin" }, JSON.stringify(headers));
    assert.deepEqual(await auth.adminLogin(undefined, undefined), { ok: false, error: "forbidden_origin" });
  }
  requestHeaders = { host: "admin.example.com" };
  assert.deepEqual(await auth.requireAdmin({ origin: "skip" }), { status: "ok", uid: "dev-admin" }, "page render (GET) skips Origin");
});

test("isSameOrigin: production needs https://ADMIN_HOST exactly and ignores the Host header; dev without ADMIN_HOST compares to Host", () => {
  const h = (map) => ({ get: (name) => map[name] ?? null });
  setEnv({ NODE_ENV: "production", ADMIN_HOST: "admin.example.com" });
  assert.equal(isSameOrigin(h({ origin: "https://admin.example.com", "sec-fetch-site": "same-origin" })), true);
  assert.equal(isSameOrigin(h({ origin: "http://admin.example.com" })), false);
  assert.equal(isSameOrigin(h({ origin: "https://example.com", host: "example.com" })), false, "HOST-03: any host of the deployment");
  setEnv({ NODE_ENV: "production" });
  assert.equal(isSameOrigin(h({ origin: "https://admin.example.com", host: "admin.example.com" })), false, "no ADMIN_HOST, no write");
  setEnv({ NODE_ENV: "development" });
  assert.equal(isSameOrigin(h({ origin: "http://localhost:3000", host: "localhost:3000" })), true);
  assert.equal(isSameOrigin(h({ origin: "http://localhost:3001", host: "localhost:3000" })), false);
  assert.equal(clientIp(h({ "x-forwarded-for": "1.2.3.4, 10.0.0.1" })), "1.2.3.4");
  assert.equal(clientIp(h({})), "unknown");
});

// updated 2026-12-01: a throwing adapter is `unavailable` (EM#3: infrastructure, not the user's fault); the cookie is stamped.
test("Firebase adapter: a valid admin session is ok, a rejected one is unauthorized, a throwing adapter is unavailable; logout revokes and expires the cookie", async () => {
  setEnv(firebaseEnv);
  auth.setFirebaseAdminAuth(stub);
  assert.equal(auth.adminMode(), "firebase");
  assert.deepEqual(await auth.adminLogin("admin@example.com", "right-password"), { ok: true });
  assert.equal(session.unstampSession(jar.get("__Host-vacay_admin")), "fb-session");
  assert.deepEqual(await auth.requireAdmin(), { status: "ok", uid: "fb-uid" });
  jar.set(session.SESSION_COOKIE, "fb-session");
  assert.deepEqual(await auth.requireAdmin(), { status: "unauthorized" }, "an unstamped cookie is refused");
  jar.set(session.SESSION_COOKIE, stamped("not-an-admin"));
  assert.deepEqual(await auth.requireAdmin(), { status: "unauthorized" });
  auth.setFirebaseAdminAuth({ ...stub, verifySession: async () => { throw Object.assign(new Error("secret detail"), { code: "auth/network-request-failed" }); } });
  jar.set(session.SESSION_COOKIE, stamped("fb-session"));
  const original = console.error;
  const logged = [];
  console.error = (line) => logged.push(line);
  try {
    assert.deepEqual(await auth.requireAdmin(), { status: "unavailable" });
  } finally {
    console.error = original;
  }
  assert.deepEqual(logged, ["[admin] verifySession: auth/network-request-failed"], "the code only, never the message");
  auth.setFirebaseAdminAuth(stub);
  stub.revoked.length = 0;
  await auth.adminLogout();
  assert.deepEqual(stub.revoked, ["fb-uid"]);
  const last = setCalls.at(-1);
  assert.equal(last.name, "__Host-vacay_admin");
  assert.deepEqual(last.options, { httpOnly: true, secure: true, sameSite: "strict", path: "/", maxAge: 0 });
});

// updated 2026-12-01: the instance-wide lockout is gone (AppSec#2); per IP a hard block, per account a capped backoff.
test("rate limit: 5 failed logins per IP in 15 minutes, then rate_limited even with the right password; bad input counts", async () => {
  setEnv(firebaseEnv);
  auth.setFirebaseAdminAuth(stub);
  const attempts = [["admin@example.com", "wrong"], ["not-an-email", "x"], ["admin@example.com", "x".repeat(257)], [42, null], ["owner@example.com", "wrong"]];
  for (const [email, password] of attempts) assert.deepEqual(await auth.adminLogin(email, password), { ok: false, error: "invalid" });
  assert.equal(limits.LOGIN_FAILURES_PER_IP, attempts.length);
  assert.deepEqual(await auth.adminLogin("admin@example.com", "right-password"), { ok: false, error: "rate_limited" });
  assert.equal(setCalls.length, 0);
  requestHeaders = { ...ADMIN_ORIGIN, "x-forwarded-for": "8.8.8.8" };
  assert.deepEqual(await auth.adminLogin("admin@example.com", "right-password"), { ok: true }, "another IP is not blocked");
  // Per account: 3 failures (from any IP) start a backoff, so the right password from a fresh IP waits too.
  requestHeaders = { ...ADMIN_ORIGIN, "x-forwarded-for": "7.7.7.7" };
  for (let i = 0; i < limits.ACCOUNT_FREE_FAILURES; i++) assert.deepEqual(await auth.adminLogin("admin@example.com", "wrong"), { ok: false, error: "invalid" });
  requestHeaders = { ...ADMIN_ORIGIN, "x-forwarded-for": "6.6.6.6" };
  assert.deepEqual(await auth.adminLogin("Admin@Example.com ", "right-password"), { ok: false, error: "rate_limited" }, "case and spaces do not dodge the backoff");
  assert.deepEqual(await auth.adminLogin("owner@example.com", "wrong"), { ok: false, error: "invalid" }, "other accounts are not affected");
});

test("limits: the per-IP window ends after 15 minutes; no instance-wide lockout; the per-account backoff doubles up to 30 s", () => {
  const t = 1_000_000;
  for (let i = 0; i < 5; i++) limits.recordLoginFailure("1.1.1.1", undefined, t);
  assert.equal(limits.loginBlocked("1.1.1.1", undefined, t), true);
  assert.equal(limits.loginBlocked("1.1.1.1", undefined, t + limits.LOGIN_WINDOW_MS), false);
  limits.resetLimits();
  for (let i = 0; i < 50; i++) limits.recordLoginFailure(`10.0.0.${i}`, `guess${i}@example.com`, t);
  assert.equal(limits.loginBlocked("2.2.2.2", "admin@example.com", t), false, "50 failures elsewhere never lock the owner out");
  assert.deepEqual([0, 1, 2, 3, 4, 5, 8, 9, 20].map((n) => limits.accountBackoffMs(n)), [0, 0, 0, 1000, 2000, 4000, 30_000, 30_000, 30_000]);
  assert.equal(limits.ACCOUNT_BACKOFF_CAP_MS, 30_000);
  limits.resetLimits();
  for (let i = 0; i < 3; i++) limits.recordLoginFailure(`3.3.3.${i}`, "a@example.com", t);
  assert.equal(limits.loginBlocked("4.4.4.4", "a@example.com", t + 999), true);
  assert.equal(limits.loginBlocked("4.4.4.4", "a@example.com", t + 1000), false);
  for (let i = 0; i < 10; i++) limits.recordLoginFailure(`5.5.5.${i}`, "a@example.com", t);
  assert.equal(limits.loginBlocked("4.4.4.4", "a@example.com", t + 29_999), true, "capped, still waiting");
  assert.equal(limits.loginBlocked("4.4.4.4", "a@example.com", t + 30_000), false, "never more than 30 s");
  limits.recordLoginSuccess("a@example.com");
  limits.recordLoginFailure("4.4.4.4", "a@example.com", t + 30_000);
  assert.equal(limits.loginBlocked("4.4.4.5", "a@example.com", t + 30_000), false, "a success clears the backoff");
});

// updated 2026-12-01: new (EM#3) - a provider outage is `unavailable` and never counts toward a limit.
test("an infrastructure error on sign-in is unavailable, is logged by code only and does not lock anyone out", async () => {
  setEnv(firebaseEnv);
  const original = console.error;
  const logged = [];
  console.error = (line) => logged.push(line);
  try {
    auth.setFirebaseAdminAuth({ ...stub, signIn: async () => { throw Object.assign(new Error("admin@example.com right-password"), { code: "auth/internal-error" }); } });
    for (let i = 0; i < limits.LOGIN_FAILURES_PER_IP + 2; i++) {
      assert.deepEqual(await auth.adminLogin("admin@example.com", "right-password"), { ok: false, error: "unavailable" });
    }
  } finally {
    console.error = original;
  }
  assert.ok(logged.length > 0 && logged.every((line) => line === "[admin] signIn: auth/internal-error"), JSON.stringify(logged));
  auth.setFirebaseAdminAuth(stub);
  assert.deepEqual(await auth.adminLogin("admin@example.com", "right-password"), { ok: true }, "neither the IP nor the account is blocked");
});

// updated 2026-12-01: new (SES-04, E4-R2) - the 30-minute idle limit is enforced by the server.
test("idle limit: a stamp 30 minutes old is unauthorized; an action refreshes it, a page render does not; a forged or future stamp is refused", async () => {
  setEnv(mockEnv);
  const now = Math.floor(Date.now() / 1000);
  const inner = session.createSessionValue("dev-admin", SECRET);
  jar.set(session.SESSION_COOKIE, stamped(inner, now - session.IDLE_SECONDS));
  assert.deepEqual(await auth.requireAdmin(), { status: "unauthorized" }, "idle 30 minutes");
  jar.set(session.SESSION_COOKIE, stamped(inner, now - session.IDLE_SECONDS - 3600));
  assert.deepEqual(await auth.requireAdmin({ origin: "skip" }), { status: "unauthorized" }, "idle, page render");
  assert.equal(setCalls.length, 0);

  const old = stamped(inner, now - session.IDLE_SECONDS + 60);
  jar.set(session.SESSION_COOKIE, old);
  assert.deepEqual(await auth.requireAdmin({ origin: "skip" }), { status: "ok", uid: "dev-admin" });
  assert.equal(setCalls.length, 0, "a page render cannot set cookies");
  assert.deepEqual(await auth.requireAdmin(), { status: "ok", uid: "dev-admin" });
  assert.equal(setCalls.length, 1, "an action re-issues the cookie");
  const refreshed = setCalls[0].value;
  assert.notEqual(refreshed, old);
  assert.equal(session.unstampSession(refreshed), inner, "same session, new stamp");
  assert.equal(setCalls[0].options.maxAge, session.IDLE_SECONDS);
  assert.equal(session.unstampSession(refreshed, now + session.IDLE_SECONDS - 5), inner, "the new stamp counts from now");

  const [, seen, mac] = old.split(".");
  jar.set(session.SESSION_COOKIE, old.replace(`a1.${seen}.`, `a1.${now}.`));
  assert.deepEqual(await auth.requireAdmin(), { status: "unauthorized" }, "a moved stamp breaks the signature");
  jar.set(session.SESSION_COOKIE, `a1.${seen}.${mac}.${session.createSessionValue("other-admin", SECRET)}`);
  assert.deepEqual(await auth.requireAdmin(), { status: "unauthorized" }, "the stamp is bound to its session value");
  jar.set(session.SESSION_COOKIE, stamped(inner, now + 3600));
  assert.deepEqual(await auth.requireAdmin(), { status: "unauthorized" }, "a stamp from the future");
});

test("writes: 60 per uid per hour", () => {
  const t = 5_000_000;
  for (let i = 0; i < 60; i++) assert.equal(limits.takeWrite("uid-a", t), true);
  assert.equal(limits.takeWrite("uid-a", t), false);
  assert.equal(limits.takeWrite("uid-b", t), true);
  assert.equal(limits.takeWrite("uid-a", t + limits.WRITE_WINDOW_MS), true);
});
