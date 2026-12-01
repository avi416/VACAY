// E4-14c (baseline HDR-A1, HDR-A2 amendment 2026-11-30, HDR-A3, HDR-A5, §4.1): one static CSP for every host,
// the admin host adds no-store/noindex/no-referrer, every response gets CORP. The Storage image host gating is
// tested in tests/admin-mode.test.mjs.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";

const require = createRequire(import.meta.url);
const createLoader = require("./load-source.cjs");
globalThis.__dirname ??= process.cwd(); // next.config.ts reads __dirname (turbopack.root)

// Cleared for each case: the build guard in next.config.ts throws on the dev-only flags.
const isKey = (key) => /^(NODE_ENV|CONTENT_PROVIDER|ADMIN_\w+|VERCEL_ENV|\w+_EMULATOR_HOST)$/.test(key);
async function withEnv(env, fn) {
  const KEYS = Object.keys(process.env).filter(isKey).concat("NODE_ENV");
  const saved = Object.fromEntries(KEYS.map((key) => [key, process.env[key]]));
  for (const key of KEYS) delete process.env[key];
  Object.assign(process.env, env);
  try {
    return await fn(createLoader());
  } finally {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}
const directives = (csp) => Object.fromEntries(csp.split("; ").map((d) => [d.split(" ")[0], d]));

async function configHeaders(env) {
  return withEnv(env, async (load) => {
    const rules = await load("next.config.ts").default.headers();
    const all = rules.flatMap((rule) => rule.headers.map((h) => ({ ...h, rule })));
    const find = (key) => all.find((h) => h.key === key);
    return { all, csp: find("Content-Security-Policy"), corp: find("Cross-Origin-Resource-Policy") };
  });
}
const ADMIN_HOST = [{ type: "host", value: "admin\\.example\\.com" }];

test("public CSP: static, 'unsafe-inline' scripts for the PPR shell, no nonce", async () => {
  const { csp } = await configHeaders({ NODE_ENV: "production" });
  const d = directives(csp.value);
  assert.equal(d["script-src"], "script-src 'self' 'unsafe-inline'");
  assert.equal(d["script-src-attr"], "script-src-attr 'none'");
  assert.equal(d["img-src"], "img-src 'self' data:");
  assert.equal(d["connect-src"], "connect-src 'self'");
  for (const key of ["frame-ancestors", "object-src", "frame-src"]) assert.equal(d[key], `${key} 'none'`);
  assert.equal(d["form-action"], "form-action 'self'");
  assert.doesNotMatch(csp.value, /nonce-|strict-dynamic|unsafe-eval|https?:/);
});

test("HDR-A2 amendment: the admin host gets the public CSP (one CSP rule, no host condition, none from the proxy)", async () => {
  const { all, csp } = await configHeaders({ NODE_ENV: "production" });
  const cspRules = all.filter((h) => h.key === "Content-Security-Policy");
  assert.equal(cspRules.length, 1);
  assert.equal(csp.rule.has, undefined);
  assert.equal(csp.rule.missing, undefined);
  assert.equal(csp.rule.source, "/:path*");
  await withEnv({}, (load) => assert.equal(load("src/lib/admin/csp.ts").siteCsp(true), csp.value));
  assert.doesNotMatch(readFileSync("src/proxy.ts", "utf8"), /Content-Security-Policy|nonce/i);
});

test("HDR-A3 on the admin host and HDR-A5 CORP on every host", async () => {
  const { all, corp } = await configHeaders({ NODE_ENV: "production" });
  assert.equal(corp.value, "same-origin");
  assert.equal(corp.rule.has, undefined, "CORP on every host");
  const admin = Object.fromEntries(all.filter((h) => JSON.stringify(h.rule.has) === JSON.stringify(ADMIN_HOST)).map((h) => [h.key, h.value]));
  assert.deepEqual(admin, { "X-Robots-Tag": "noindex, nofollow", "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" });
});

test("dev CSP adds only what React dev tooling needs", async () => {
  const { csp } = await configHeaders({ NODE_ENV: "development" });
  const d = directives(csp.value);
  assert.equal(d["script-src"], "script-src 'self' 'unsafe-inline' 'unsafe-eval'");
  assert.equal(d["connect-src"], "connect-src 'self' ws: wss:");
});
