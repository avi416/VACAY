import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import createLoader from "./load-source.cjs";

// Each case loads site.ts fresh with its own environment (EM finding M1, brief R12/DQ8).
function withEnv(env, fn) {
  const saved = { NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL, VERCEL_ENV: process.env.VERCEL_ENV, VERCEL_PROJECT_PRODUCTION_URL: process.env.VERCEL_PROJECT_PRODUCTION_URL };
  if (!("VERCEL_PROJECT_PRODUCTION_URL" in env)) env = { ...env, VERCEL_PROJECT_PRODUCTION_URL: undefined };
  for (const [key, value] of Object.entries(env)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  try {
    return fn(createLoader());
  } finally {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

test("site.url falls back to the reserved placeholder domain, never an invented real one", () => {
  withEnv({ NEXT_PUBLIC_SITE_URL: undefined, VERCEL_ENV: undefined }, (load) => {
    assert.equal(load("src/content/site.ts").site.url, "https://vacay.example");
  });
  assert.doesNotMatch(readFileSync("src/content/site.ts", "utf8"), /vacay\.co\.il/);
});

test("site.url uses NEXT_PUBLIC_SITE_URL without a trailing slash", () => {
  withEnv({ NEXT_PUBLIC_SITE_URL: "https://client.test/", VERCEL_ENV: "production" }, (load) => {
    assert.equal(load("src/content/site.ts").site.url, "https://client.test");
  });
});

test("owner 2026-11-30: a Vercel production build with no env vars deploys on Vercel's own host", () => {
  withEnv({ NEXT_PUBLIC_SITE_URL: undefined, VERCEL_ENV: "production", VERCEL_PROJECT_PRODUCTION_URL: "vacay-nextjs.vercel.app" }, (load) => {
    assert.equal(load("src/content/site.ts").site.url, "https://vacay-nextjs.vercel.app");
  });
  withEnv({ NEXT_PUBLIC_SITE_URL: undefined, VERCEL_ENV: "production" }, (load) => {
    assert.equal(load("src/content/site.ts").site.url, "https://vacay.example");
  });
  withEnv({ NEXT_PUBLIC_SITE_URL: "https://client.test", VERCEL_ENV: "production", VERCEL_PROJECT_PRODUCTION_URL: "vacay-nextjs.vercel.app" }, (load) => {
    assert.equal(load("src/content/site.ts").site.url, "https://client.test", "the explicit domain wins");
  });
});

test("preview and local builds without NEXT_PUBLIC_SITE_URL still work", () => {
  for (const env of ["preview", "development", undefined]) {
    withEnv({ NEXT_PUBLIC_SITE_URL: undefined, VERCEL_ENV: env }, (load) => {
      assert.equal(load("src/content/site.ts").site.url, "https://vacay.example", String(env));
    });
  }
});

test("sitemap, robots and JSON-LD print the domain only through site.url", () => {
  withEnv({ NEXT_PUBLIC_SITE_URL: "https://client.test", VERCEL_ENV: undefined }, (load) => {
    const urls = load("src/app/sitemap.ts").default().map((entry) => entry.url);
    assert.ok(urls.length > 0 && urls.every((url) => url.startsWith("https://client.test/") || url === "https://client.test"), urls.join());
    const robots = load("src/app/robots.ts").default();
    assert.equal(robots.sitemap, "https://client.test/sitemap.xml");
    assert.equal(robots.host, "https://client.test");
  });
  for (const file of ["src/app/layout.tsx", "src/app/sitemap.ts", "src/app/robots.ts", "src/lib/seo.ts", "src/lib/structured-data.ts"]) {
    assert.doesNotMatch(readFileSync(file, "utf8"), /https?:\/\/(www\.)?vacay\./, `${file} hard-codes a domain`);
  }
});
