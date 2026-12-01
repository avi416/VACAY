// P-D9: Google-only admin sign-in, server-side OAuth (code + PKCE S256 + nonce), the admin claim, and the popup result
// page. Google, Identity Toolkit and firebase-admin are stubs: no network, no project, no real keys.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { afterEach, beforeEach, test } from "node:test";

const require = createRequire(import.meta.url);
const createLoader = require("./load-source.cjs");

const CLIENT_ID = "client-123.apps.googleusercontent.com";
const ENV = {
  NODE_ENV: "production", ADMIN_HOST: "admin.example.com", ADMIN_SESSION_SECRET: "s".repeat(48),
  FIREBASE_PROJECT_ID: "demo-vacay", FIREBASE_WEB_API_KEY: "web-key", FIREBASE_CLIENT_EMAIL: "svc@demo-vacay.example",
  FIREBASE_PRIVATE_KEY: "-----BEGIN TEST-----\\nnot-a-key\\n-----END TEST-----",
  GOOGLE_OAUTH_CLIENT_ID: CLIENT_ID, GOOGLE_OAUTH_CLIENT_SECRET: "google-secret",
};
const KEYS = [...Object.keys(ENV), "ADMIN_AUTH_MOCK", "VERCEL", "FIREBASE_AUTH_EMULATOR_HOST"];
const saved = Object.fromEntries(KEYS.map((key) => [key, process.env[key]]));
const savedFetch = globalThis.fetch;
const savedError = console.error;
const EMAIL = "owner-secret@example.com";

let google; // what the stubbed Google token endpoint puts in the id_token, and its status
let requests;
let logs;

const jwt = (claims) => `h.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.sig`;

function fakeSdk() {
  const now = () => Math.floor(Date.now() / 1000);
  const auth = {
    verifyIdToken: async (token) => (token === "fb-admin"
      ? { uid: "u-admin", admin: true, email_verified: true, email: EMAIL, auth_time: now() }
      : { uid: "u-user", email_verified: true, email: EMAIL, auth_time: now() }),
    createSessionCookie: async (token) => `sc-${token}`,
    verifySessionCookie: async () => ({ uid: "u-admin", admin: true, email_verified: true }),
    revokeRefreshTokens: async () => {},
  };
  return {
    "server-only": {}, "next/headers": {},
    "firebase-admin/app": { getApps: () => [], cert: () => ({}), initializeApp: (_o, name) => ({ name }) },
    "firebase-admin/auth": { getAuth: () => auth },
  };
}

function setEnv(values) {
  for (const key of KEYS) delete process.env[key];
  Object.assign(process.env, values);
}

beforeEach(() => {
  setEnv(ENV);
  logs = [];
  console.error = (...args) => logs.push(args.join(" "));
  requests = [];
  google = { status: 200, claims: null, admin: true };
  globalThis.fetch = async (url, init) => {
    const href = String(url);
    requests.push({ url: href, body: String(init.body) });
    if (href === "https://oauth2.googleapis.com/token") {
      if (google.status !== 200) return new Response(JSON.stringify({ error: "invalid_grant", error_description: "secret-detail" }), { status: google.status });
      return new Response(JSON.stringify({ id_token: jwt(google.claims), access_token: "at-secret" }), { status: 200 });
    }
    if (href.startsWith("https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp")) {
      return new Response(JSON.stringify({ idToken: google.admin ? "fb-admin" : "fb-user", email: EMAIL }), { status: 200 });
    }
    throw new Error(`unexpected fetch ${href}`);
  };
});

afterEach(() => {
  globalThis.fetch = savedFetch;
  console.error = savedError;
  for (const [key, value] of Object.entries(saved)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

function routes() {
  const load = createLoader(fakeSdk());
  return {
    start: load("src/app/admin/login/google/route.ts").GET,
    callback: load("src/app/admin/login/google/callback/route.ts").GET,
    session: load("src/lib/admin/session.ts"),
  };
}

const IP = { "x-forwarded-for": "203.0.113.7" };

async function begin(r, headers = IP) {
  const response = r.start(new Request("https://admin.example.com/admin/login/google", { headers }));
  const location = new URL(response.headers.get("location"));
  const setCookie = response.headers.get("set-cookie");
  return { response, location, params: location.searchParams, setCookie, cookie: setCookie.split(";")[0] };
}

function finish(r, query, cookie, headers = IP) {
  return r.callback(new Request(`https://admin.example.com/admin/login/google/callback?${new URLSearchParams(query)}`, {
    headers: cookie ? { ...headers, cookie } : headers,
  }));
}

const validClaims = (params) => ({
  iss: "https://accounts.google.com", aud: CLIENT_ID, nonce: params.get("nonce"), email: EMAIL, email_verified: true,
  exp: Math.floor(Date.now() / 1000) + 3600,
});
const setCookies = (response) => response.headers.getSetCookie();
const sessionCookie = (response) => setCookies(response).find((c) => c.startsWith("__Host-vacay_admin="));
const shownCode = (html) => /data-code="([a-z_]+)"/.exec(html)?.[1];

test("start: 302 to Google with state, nonce, the S256 challenge, the fixed redirect_uri and prompt; a Lax __Host- state cookie", async () => {
  const r = routes();
  // A forged Host / X-Forwarded-Host must not change the redirect_uri.
  const { response, location, params, setCookie } = await begin(r, { ...IP, "x-forwarded-host": "evil.example" });
  assert.equal(response.status, 302);
  assert.equal(`${location.origin}${location.pathname}`, "https://accounts.google.com/o/oauth2/v2/auth");
  assert.equal(params.get("client_id"), CLIENT_ID);
  assert.equal(params.get("redirect_uri"), "https://admin.example.com/admin/login/google/callback");
  assert.equal(params.get("response_type"), "code");
  assert.equal(params.get("scope"), "openid email");
  assert.equal(params.get("code_challenge_method"), "S256");
  assert.equal(params.get("prompt"), "select_account");
  assert.match(params.get("state"), /^[\w-]{43}$/);
  assert.match(params.get("nonce"), /^[\w-]{43}$/);
  assert.match(params.get("code_challenge"), /^[\w-]{43}$/);
  assert.match(setCookie, /^__Host-vacay_oauth=[^;]+; Path=\/; Max-Age=600; HttpOnly; Secure; SameSite=Lax$/);
  assert.doesNotMatch(setCookie, /Domain=/i);
  // The verifier sent at the exchange hashes to the challenge sent here.
  google.claims = validClaims(params);
  const { cookie } = await begin(routes()); // another flow must not interfere
  assert.ok(cookie);
  const done = await finish(r, { state: params.get("state"), code: "c-1" }, setCookie.split(";")[0]);
  assert.equal(done.status, 200);
  const verifier = new URLSearchParams(requests.find((q) => q.url.includes("oauth2")).body).get("code_verifier");
  assert.equal(createHash("sha256").update(verifier).digest("base64url"), params.get("code_challenge"));
});

test("success: 200 same-origin HTML (no 302 to /admin), the Strict __Host- session on this response, the state cookie cleared", async () => {
  const r = routes();
  const { params, cookie } = await begin(r);
  google.claims = validClaims(params);
  const response = await finish(r, { state: params.get("state"), code: "c-ok" }, cookie);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("location"), null);
  assert.match(response.headers.get("content-type"), /^text\/html/);
  const session = sessionCookie(response);
  assert.match(session, /^__Host-vacay_admin=a1\.\d+\.[\w-]{43}\.sc-fb-admin; Path=\/; Max-Age=1800; HttpOnly; Secure; SameSite=Strict$/);
  assert.equal(r.session.unstampSession(session.split(";")[0].split("=")[1]), "sc-fb-admin");
  assert.ok(setCookies(response).some((c) => /^__Host-vacay_oauth=; Path=\/; Max-Age=0;/.test(c)), "state cookie deleted");
  const html = await response.text();
  assert.match(html, /data-auth="ok"/);
  assert.match(html, /<script src="\/admin\/login\/done\.js"><\/script>/);
  assert.doesNotMatch(html, /<script>|<script [^s]|\son\w+=/, "no inline script or handler");
  // Identity Toolkit got the Google id_token and our callback as requestUri.
  const idp = JSON.parse(requests.find((q) => q.url.includes("signInWithIdp")).body);
  assert.equal(idp.requestUri, "https://admin.example.com/admin/login/google/callback");
  assert.equal(idp.returnSecureToken, true);
  assert.equal(new URLSearchParams(idp.postBody).get("providerId"), "google.com");
});

test("done.js is a same-origin public file: BroadcastChannel + storage fallback, close, then /admin from our own page", () => {
  assert.ok(existsSync("public/admin/login/done.js"));
  const js = readFileSync("public/admin/login/done.js", "utf8");
  assert.match(js, /new BroadcastChannel\("vacay-admin-auth"\)/);
  assert.match(js, /postMessage\(message\)/);
  assert.match(js, /localStorage\.setItem\("vacay-admin-auth"/);
  assert.match(js, /window\.close\(\)/);
  assert.match(js, /location\.replace\(fallback\)/);
  assert.match(js, /"\/admin"/);
  const page = readFileSync("src/components/admin/GoogleSignIn.tsx", "utf8");
  assert.match(page, /window\.open\(START, "vacay-google-signin", `popup,width=\$\{POPUP\.width\}/);
  assert.doesNotMatch(page, /,noopener|noreferrer/, "the opener handle is kept");
  assert.match(page, /window\.location\.replace\(url\)/);
  assert.match(page, /navigate\("\/admin"\)/);
  assert.doesNotMatch(page, /popup\.closed[^`]/,"popup.closed is never read (Google's COOP)");
  assert.match(page, /<a href=\{START\}/, "a plain link stays as the fallback");
});

test("callback without the state cookie, or with a wrong state -> state, and no session", async () => {
  const r = routes();
  const { params, cookie } = await begin(r);
  google.claims = validClaims(params);
  for (const [query, jar] of [[{ state: params.get("state"), code: "c" }, null], [{ state: "x".repeat(43), code: "c" }, cookie],
    [{ state: params.get("state"), code: "c" }, `${cookie.slice(0, -2)}xx`]]) {
    const response = await finish(r, query, jar);
    assert.equal(shownCode(await response.text()), "state");
    assert.equal(sessionCookie(response), undefined);
  }
  assert.equal(requests.length, 0, "no call to Google before the state matches");
});

test("a nonce or aud or iss mismatch is rejected (state); an unverified email -> not_admin", async () => {
  for (const [change, code] of [[{ nonce: "n".repeat(43) }, "state"], [{ aud: "someone-else" }, "state"],
    [{ iss: "https://evil.example" }, "state"], [{ exp: 1 }, "state"], [{ email_verified: false }, "not_admin"],
    // updated 2026-12-01 (PR2-p2-appsec-2 F3): several audiences need azp = our client id.
    [{ aud: [CLIENT_ID, "other-client"] }, "state"], [{ aud: [CLIENT_ID, "other-client"], azp: "other-client" }, "state"]]) {
    const r = routes();
    const { params, cookie } = await begin(r);
    google.claims = { ...validClaims(params), ...change };
    const response = await finish(r, { state: params.get("state"), code: "c" }, cookie);
    assert.equal(shownCode(await response.text()), code, JSON.stringify(change));
    assert.equal(sessionCookie(response), undefined);
  }
});

test("a user without the admin claim -> not_admin and no session cookie", async () => {
  const r = routes();
  const { params, cookie } = await begin(r);
  google.claims = validClaims(params);
  google.admin = false;
  const response = await finish(r, { state: params.get("state"), code: "c" }, cookie);
  assert.equal(shownCode(await response.text()), "not_admin");
  assert.equal(sessionCookie(response), undefined);
});

test("Google errors map to the allowlist and the page never echoes query text", async () => {
  const cases = [[{ error: "access_denied" }, "cancelled"], [{ error: "<script>alert(1)</script>" }, "unavailable"]];
  for (const [query, code] of cases) {
    const r = routes();
    const { params, cookie } = await begin(r);
    const response = await finish(r, { ...query, state: params.get("state"), error_description: "<b>evil-text</b>" }, cookie);
    const html = await response.text();
    assert.equal(shownCode(html), code);
    assert.doesNotMatch(html, /evil-text|alert\(1\)|access_denied/);
  }
  // The token endpoint refusing the code (400) -> state; down (500) -> unavailable.
  for (const [status, code] of [[400, "state"], [500, "unavailable"]]) {
    const r = routes();
    const { params, cookie } = await begin(r);
    google.status = status;
    const response = await finish(r, { state: params.get("state"), code: "c" }, cookie);
    const html = await response.text();
    assert.equal(shownCode(html), code);
    assert.doesNotMatch(html, /secret-detail|invalid_grant/);
  }
});

test("failures count toward the per-IP limit: 5 failures, then rate_limited on start and callback", async () => {
  const r = routes();
  for (let i = 0; i < 5; i++) await finish(r, { state: "x", code: "c" }, null);
  const start = r.start(new Request("https://admin.example.com/admin/login/google", { headers: IP }));
  assert.equal(start.status, 200);
  assert.equal(shownCode(await start.text()), "rate_limited");
  assert.equal(shownCode(await (await finish(r, { state: "x", code: "c" }, null)).text()), "rate_limited");
  assert.equal((await begin(r, { "x-forwarded-for": "198.51.100.2" })).response.status, 302, "another IP is not blocked");
  // A Google outage (`unavailable`) is not the user's fault: it never counts.
  const other = { "x-forwarded-for": "198.51.100.3" };
  google.status = 500;
  for (let i = 0; i < 6; i++) {
    const flow = await begin(r, other);
    assert.equal(shownCode(await (await finish(r, { state: flow.params.get("state"), code: "c" }, flow.cookie, other)).text()), "unavailable");
  }
  assert.equal((await begin(r, other)).response.status, 302);
  // updated 2026-12-01 (PR2-p2-appsec-2 F4): a cancelled consent never counts either.
  const third = { "x-forwarded-for": "198.51.100.4" };
  for (let i = 0; i < 6; i++) {
    const flow = await begin(r, third);
    assert.equal(shownCode(await (await finish(r, { state: flow.params.get("state"), error: "access_denied" }, flow.cookie, third)).text()), "cancelled");
  }
  assert.equal((await begin(r, third)).response.status, 302, "cancels never lock the owner out");
});

test("no token, code, email or Google text in the logs", async () => {
  const r = routes();
  const { params, cookie } = await begin(r);
  google.claims = validClaims(params);
  google.admin = false;
  await finish(r, { state: params.get("state"), code: "the-auth-code" }, cookie);
  google.status = 500;
  const again = await begin(r);
  await finish(r, { state: again.params.get("state"), code: "the-auth-code" }, again.cookie);
  assert.ok(logs.length >= 2);
  for (const line of logs) {
    assert.match(line, /^\[admin\] \w+: [\w/.-]+$/, line);
    assert.doesNotMatch(line, /example\.com|the-auth-code|fb-|sc-|secret|h\.|ey/, line);
  }
});

test("mode: Firebase without the Google env is disabled (503 in the proxy); start answers unavailable", () => {
  for (const missing of ["GOOGLE_OAUTH_CLIENT_ID", "GOOGLE_OAUTH_CLIENT_SECRET"]) {
    setEnv({ ...ENV, [missing]: "" });
    const load = createLoader(fakeSdk());
    load("src/lib/firebase/auth.ts");
    assert.equal(load("src/lib/admin/mode.ts").adminMode(), "disabled", missing);
    assert.equal(load("src/lib/admin/env.ts").adminAvailable(), false, missing);
  }
  setEnv(ENV);
  const load = createLoader(fakeSdk());
  load("src/lib/firebase/auth.ts");
  assert.equal(load("src/lib/admin/mode.ts").adminMode(), "firebase");
});

test("COOP: the login pages allow the popup (same-origin-allow-popups), the rest of the site stays same-origin", async () => {
  globalThis.__dirname ??= process.cwd();
  const rules = await createLoader()("next.config.ts").default.headers();
  const coop = rules.flatMap((rule) => rule.headers.filter((h) => h.key === "Cross-Origin-Opener-Policy").map((h) => [rule.source, h.value]));
  assert.deepEqual(coop, [["/:path*", "same-origin"], ["/admin/login/:path*", "same-origin-allow-popups"]]);
  assert.equal(rules.findIndex((rule) => rule.source === "/admin/login/:path*"), rules.length - 1, "last, so it wins");
});

test("login page: Google link in production, one dev button in mock; no email or password field anywhere", () => {
  const page = readFileSync("src/app/admin/login/page.tsx", "utf8");
  assert.match(page, /mock \? <LoginForm \/> : <GoogleSignIn \/>/);
  const google = readFileSync("src/components/admin/GoogleSignIn.tsx", "utf8");
  assert.match(google, /כניסה עם Google/);
  assert.match(google, /<svg aria-hidden="true"/);
  // updated 2026-12-01: opening the sign-in window is an action - a <button>; <noscript> keeps the same-page link.
  assert.match(google, /<button type="button" onClick={open}/);
  assert.match(google, /<noscript><a href={START}/);
  assert.match(google, /role="alert"/);
  for (const file of ["src/components/admin/LoginForm.tsx", "src/components/admin/GoogleSignIn.tsx", "src/app/admin/login/page.tsx"]) {
    assert.doesNotMatch(readFileSync(file, "utf8"), /type="(password|email)"|name="(password|email)"/, file);
  }
  assert.match(readFileSync("src/components/admin/LoginForm.tsx", "utf8"), /כניסת פיתוח/);
  assert.doesNotMatch(readFileSync("src/lib/firebase/auth.ts", "utf8"), /signInWithPassword/);
});

// 2026-12-01: the opener never reads `popup.closed` (Google's COOP can make it true at once); a focus check of
// /admin/login/status covers a missed BroadcastChannel message.
async function withLoginPage(fn) {
  process.env.NODE_ENV = "development"; // React's act() exists only outside the production build (restored in afterEach)
  const { JSDOM } = await import("jsdom");
  const { createElement } = await import("react");
  const window = new JSDOM('<!doctype html><html lang="he" dir="rtl"><body><div id="root"></div></body></html>', { pretendToBeVisual: true, url: "https://admin.example.com/admin/login" }).window;
  const globals = { window, document: window.document, navigator: window.navigator, HTMLElement: window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true };
  const kept = Object.fromEntries(Object.keys(globals).map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  for (const [key, value] of Object.entries(globals)) Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  const opened = [];
  window.open = (...args) => { opened.push(args); return { closed: true, focus() {} }; }; // severed by COOP: closed at once
  const navigated = [];
  try {
    const { act } = await import("react");
    const { createRoot } = await import("react-dom/client");
    const { GoogleSignIn } = createLoader({ "server-only": {} })("src/components/admin/GoogleSignIn.tsx");
    const root = createRoot(window.document.getElementById("root"));
    await act(async () => root.render(createElement(GoogleSignIn, { navigate: (url) => navigated.push(url) })));
    await fn({ window, act, opened, navigated });
    await act(async () => root.unmount());
  } finally {
    for (const [key, descriptor] of Object.entries(kept)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key];
    }
  }
}

test("popup: an early `popup.closed` shows no error, only the waiting status and the same-page link", async () => {
  await withLoginPage(async ({ window, act, opened }) => {
    await act(async () => [...window.document.querySelectorAll("button")].find((b) => b.textContent.includes("כניסה עם Google")).click());
    assert.equal(opened.length, 1);
    assert.doesNotMatch(opened[0][2], /noopener/);
    await act(async () => new Promise((resolve) => setTimeout(resolve, 1200)));
    assert.equal(window.document.querySelector('[role="alert"]').textContent, "", "no error from popup.closed");
    assert.equal(window.document.querySelector('[role="status"]').textContent, "ממתינים לסיום הכניסה בחלון של Google…");
    const fallback = [...window.document.querySelectorAll("a")].find((a) => a.textContent === "החלון לא נפתח? כניסה באותו עמוד");
    assert.equal(fallback?.getAttribute("href"), "/admin/login/google");
  });
});

test("popup: back on the page, the status check (204) leads to /admin; 401 stays waiting", async () => {
  await withLoginPage(async ({ window, act, navigated }) => {
    const calls = [];
    let status = 401;
    globalThis.fetch = async (url, init) => { calls.push([url, init]); return new Response(null, { status }); };
    window.dispatchEvent(new window.Event("focus"));
    assert.equal(calls.length, 0, "no check before a sign-in started");
    await act(async () => [...window.document.querySelectorAll("button")].find((b) => b.textContent.includes("כניסה עם Google")).click());
    await act(async () => { window.dispatchEvent(new window.Event("focus")); await new Promise((resolve) => setTimeout(resolve, 10)); });
    assert.deepEqual(navigated, []);
    status = 204;
    await act(async () => { window.dispatchEvent(new window.Event("focus")); await new Promise((resolve) => setTimeout(resolve, 10)); });
    assert.equal(calls.at(-1)[0], "/admin/login/status");
    assert.equal(calls.at(-1)[1].credentials, "same-origin");
    assert.deepEqual(navigated, ["/admin"]);
  });
});

test("status route: 204 with a session, 401 without; never a redirect", async () => {
  const jar = new Map();
  const load = createLoader({ ...fakeSdk(), "next/headers": {
    cookies: async () => ({ get: (name) => (jar.has(name) ? { name, value: jar.get(name) } : undefined), set: () => {} }),
    headers: async () => ({ get: () => null }),
  } });
  const { GET } = load("src/app/admin/login/status/route.ts");
  const session = load("src/lib/admin/session.ts");
  const signedOut = await GET();
  assert.equal(signedOut.status, 401);
  assert.equal(signedOut.headers.get("location"), null);
  jar.set(session.SESSION_COOKIE, session.stampSession("sc-fb-admin"));
  const signedIn = await GET();
  assert.equal(signedIn.status, 204);
  assert.equal(signedIn.headers.get("location"), null);
  assert.match(signedIn.headers.get("cache-control"), /no-store/);
});
