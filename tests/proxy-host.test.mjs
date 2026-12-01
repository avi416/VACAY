import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { NextRequest } from "next/server.js";
import createLoader from "./load-source.cjs";

// E4-03: host routing in src/proxy.ts (architecture-E4 §7, baseline HOST-01, HDR-A3).
function withEnv(env, fn, overrides) {
  const saved = Object.fromEntries(Object.keys(env).map((key) => [key, process.env[key]]));
  for (const [key, value] of Object.entries(env)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  try {
    return fn(createLoader(overrides));
  } finally {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

const HOSTS = { SITE_HOST: undefined, ADMIN_HOST: undefined };
// updated 2026-12-01 (E4-14c, FC-01): the admin is reachable only when available. Which env makes it available
// (credentials, mock, a bad mock flag -> unavailable) is tested in tests/admin-mode.test.mjs; here it is stubbed.
const run = (host, path, nodeEnv = "production", method = "GET", available = true) =>
  withEnv({ ...HOSTS, NODE_ENV: nodeEnv }, (load) => load("src/proxy.ts").proxy(new NextRequest(`http://${host}${path}`, { method, headers: { host } })),
    { "@/lib/admin/env": { adminAvailable: () => available } });
const rewriteOf = (response) => {
  const target = response.headers.get("x-middleware-rewrite");
  return target && new URL(target).pathname + new URL(target).search;
};
// The Location is absolute, on the admin host itself (a relative one made the proxy answer 500): path + query here.
const locationOf = (response) => {
  if (response.status !== 307) return null;
  const target = new URL(response.headers.get("location"));
  assert.equal(target.hostname, "admin.example.com", "the redirect stays on the admin host");
  return target.pathname + target.search;
};
const passes = (response) => response.headers.get("x-middleware-next") === "1";

function assertAdminHeaders(response) {
  assert.equal(response.headers.get("x-robots-tag"), "noindex, nofollow");
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.equal(response.headers.get("referrer-policy"), "no-referrer");
}

test("hosts default to the reserved placeholders and reject anything but a bare host", () => {
  withEnv(HOSTS, (load) => {
    const hosts = load("src/lib/hosts.ts");
    assert.equal(hosts.SITE_HOST, "example.com");
    assert.equal(hosts.ADMIN_HOST, "admin.example.com");
    assert.equal(hosts.ADMIN_HOST_PATTERN, "admin\\.example\\.com");
  });
  withEnv({ ADMIN_HOST: " Admin.Vacay.Example " }, (load) => assert.equal(load("src/lib/hosts.ts").ADMIN_HOST, "admin.vacay.example"));
  for (const bad of ["https://admin.example.com", "admin.example.com/x", "admin.example.com:443", "localhost", "*.example.com"]) {
    assert.throws(() => withEnv({ ADMIN_HOST: bad }, (load) => load("src/lib/hosts.ts")), /ADMIN_HOST/, bad);
  }
});

// updated 2026-12-01 (E4-R1, EM HIGH 2): / and /login REDIRECT (307, absolute Location on the admin host) instead of rewriting, so the
// browser path is /admin and usePathname() agrees with the server.
test("admin host: / and /login redirect (307) into /admin, query kept, always noindex", () => {
  for (const [path, target] of [["/", "/admin"], ["/login", "/admin/login"], ["/?tab=cruises", "/admin?tab=cruises"]]) {
    const response = run("admin.example.com", path);
    assert.equal(locationOf(response), target, path);
    assert.equal(rewriteOf(response), null, path);
    assertAdminHeaders(response);
  }
  const action = run("admin.example.com:443", "/", "production", "POST");
  assert.equal(locationOf(action), "/admin", "a POST to / gets a 307, which keeps the method");
  assertAdminHeaders(action);
  for (const path of ["/admin", "/admin/login"]) {
    const response = run("ADMIN.example.com", path);
    assert.ok(passes(response), path);
    assertAdminHeaders(response);
  }
});

test("admin host: public pages and the sitemap are 404, robots.txt disallows everything", () => {
  for (const path of ["/cruises", "/vacations", "/contact", "/legal", "/sitemap.xml", "//evil.example/", "/login/x"]) {
    const response = run("admin.example.com", path);
    assert.equal(response.status, 404, path);
    assert.equal(rewriteOf(response), null, path);
    assertAdminHeaders(response);
  }
  const robots = run("admin.example.com", "/robots.txt");
  assert.equal(robots.status, 200);
  assertAdminHeaders(robots);
  return robots.text().then((body) => assert.equal(body, "User-agent: *\nDisallow: /\n"));
});

test("any other host: /admin is 404 in production, public pages pass untouched", () => {
  for (const host of ["example.com", "vacay-git-x.vercel.app", "localhost:3000", "127.0.0.1:3000", "evil.admin.example.com", "admin.example.com.evil.test"]) {
    for (const path of ["/admin", "/admin/login", "/admin/x/y"]) assert.equal(run(host, path).status, 404, `${host}${path}`);
    for (const path of ["/", "/cruises", "/robots.txt"]) {
      const response = run(host, path);
      assert.ok(passes(response), `${host}${path}`);
      assert.equal(rewriteOf(response), null);
      assert.equal(response.headers.get("x-robots-tag"), null);
    }
  }
});

test("development: the admin is reachable at localhost/admin only", () => {
  for (const host of ["localhost:3000", "127.0.0.1:3000"]) {
    const response = run(host, "/admin", "development");
    assert.ok(passes(response), host);
    assertAdminHeaders(response);
  }
  assert.equal(run("example.com", "/admin", "development").status, 404);
  assert.ok(passes(run("localhost:3000", "/", "development")), "no rewrite of / on localhost");
});

// updated 2026-12-01 (E4-R1): the only redirects are the two fixed admin-host ones; none takes its target from the request.
test("proxy redirects only to fixed relative paths and its matcher keeps page paths (Server Actions) in scope", () => {
  const source = readFileSync("src/proxy.ts", "utf8");
  assert.doesNotMatch(source, /redirect\(/);
  for (const path of ["//evil.example/", "/login/x", "/admin", "/admin/login"]) assert.equal(locationOf(run("admin.example.com", path)), null, path);
  const matcher = withEnv(HOSTS, (load) => load("src/proxy.ts").config.matcher[0]);
  const regex = new RegExp(`^${matcher}$`);
  for (const path of ["/", "/admin", "/admin/login", "/login", "/cruises", "/robots.txt", "/sitemap.xml"]) assert.match(path, regex, path);
  for (const path of ["/_next/static/chunks/a.js", "/_next/image", "/images/hero.webp", "/favicon.ico"]) assert.doesNotMatch(path, regex, path);
});

test("next.config.ts refuses a production build with the admin mock flag", () => {
  const source = readFileSync("next.config.ts", "utf8");
  // updated 2026-12-01: the guard moved to src/lib/admin/env.ts (E4-14c); next.config.ts calls it at load time.
  assert.match(source, /^assertNoDevOnlyFlagsInProduction\(\);$/m);
  const guard = readFileSync("src/lib/admin/env.ts", "utf8");
  assert.match(guard, /NODE_ENV !== "production"\) return;/);
  assert.ok(guard.includes(`"ADMIN_AUTH_MOCK"`), "mock flag guarded; the emulator flags: tests/admin-mode.test.mjs");
  assert.match(source, /type: "host", value: ADMIN_HOST_PATTERN/);
  for (const [source_, destination] of [["/about", "/#about"], ["/destinations", "/vacations#inspiration"]]) {
    assert.ok(source.includes(`{ source: "${source_}", destination: "${destination}", permanent: true }`), source_);
  }
  assert.doesNotMatch(source, /includeSubDomains/, "HSTS includeSubDomains waits for the owner");
});

// updated 2026-11-30 (E4-14b, baseline FC-01): disabled admin -> 503 Hebrew text, no form, no rewrite, still noindex.
test("admin unavailable: every admin route answers 503 without a login form", async () => {
  const cases = [["admin.example.com", "/", "production"], ["admin.example.com", "/login", "production"],
    ["admin.example.com", "/admin/login", "production"], ["localhost:3000", "/admin", "development"]];
  for (const [host, path, nodeEnv] of cases) {
    const response = run(host, path, nodeEnv, "GET", false);
    assert.equal(response.status, 503, `${host}${path}`);
    assert.equal(rewriteOf(response), null);
    assertAdminHeaders(response);
    const body = await response.text();
    assert.match(body, /ממשק הניהול אינו זמין/);
    assert.doesNotMatch(body, /<form|password/i);
  }
});

// updated 2026-11-30 (E4-14c, HDR-A2 amendment): no nonce; the admin CSP is the public one from next.config.ts.
test("admin available: the proxy sets no CSP of its own and forwards no nonce", () => {
  const response = run("admin.example.com", "/");
  assert.equal(locationOf(response), "/admin");
  assert.equal(response.headers.get("content-security-policy"), null);
  assert.equal(response.headers.get("x-middleware-request-content-security-policy"), null);
  assertAdminHeaders(response);
});
