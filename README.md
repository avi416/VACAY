# VACAY

The website of VACAY, a boutique Israeli travel agency: personal planning of vacations abroad and cruises.
Hebrew, right-to-left. Four public pages (`/`, `/vacations`, `/cruises`, `/contact`) plus `/legal`, and a
one-screen content admin that is served only on its own host.

> `AGENTS.md`: this Next.js version has breaking changes. Read `node_modules/next/dist/docs/` before writing code.

## Stack

| Area | What | Where |
|---|---|---|
| Framework | Next.js 16.4.6 (App Router, `cacheComponents`, `src/proxy.ts`), React 19.3.0, TypeScript | `package.json`, `next.config.ts` |
| Styling | Tailwind CSS 4 through `@tailwindcss/turbopack`; design values only from `.claude/org/design/design-spec.md` + `tokens.json` | `next.config.ts` (`turbopack.rules`) |
| Runtime | Node.js 24.x | `package.json` `engines` |
| Content | Provider layer: `default` (in-code, read-only), `local` (dev file); a managed cloud provider is prepared but not implemented | `src/lib/content/` |
| Admin auth | Dev mock locally; server-side Google Admin SDK sign-in prepared, off until configured | `src/lib/admin/`, `src/app/admin/` |
| Tests | `node --test` + jsdom + axe-core; security-rules tests on local emulators | `tests/`, `package.json` |
| Hosting | Vercel (`npm ci`, `npm run build`) | `vercel.json` |
| CI | GitHub Actions: check, secrets scan, rules | `.github/workflows/ci.yml` |

No analytics, no tracking. The contact form builds a message and opens WhatsApp; nothing is posted to a server.

## Quick start

```bash
npm ci
npm run dev          # http://localhost:3000
npm run check        # lint (0 warnings) -> production build -> npm test -> npm audit --omit=dev --audit-level=high
npm run test:rules   # Firestore/Storage security rules + seed script on local emulators (needs a Java runtime; CI uses Temurin 21)
```

- `npm test` reads the built HTML in `.next/server/app`; run it after `npm run build` (`npm run check` does both, in order).
- With no environment variables the site runs on in-code content, indexing is blocked and the admin is closed.
- Environment template: `env.example.txt` (copy the values you need into `.env.local`, which git ignores).

## Local admin (dev mock)

`.env.local`:

```bash
ADMIN_AUTH_MOCK=1
ADMIN_SESSION_SECRET=<at least 32 random bytes, e.g. the output of: openssl rand -base64 48>
CONTENT_PROVIDER=local
```

1. Leave `ADMIN_HOST` unset locally. When it is set, the Origin check accepts only that host and a login from
   `localhost` returns `forbidden_origin` (`src/lib/admin/request.ts:20-22`).
2. `npm run dev`, open `http://localhost:3000/admin/login`, enter any email-shaped value and any password.
3. Drafts and published content go to `.content-dev/content.json`; uploads go to `public/uploads-dev/`. Both are
   git-ignored. Delete them to reset.

The mock runs only when all three hold: `NODE_ENV=development`, `ADMIN_AUTH_MOCK` is exactly `1`, `VERCEL` is unset
(`src/lib/admin/auth.ts:50-61`); in any other state the variable makes the server throw.
**It cannot reach production:** `next.config.ts:4-8` throws during a production build when `ADMIN_AUTH_MOCK` (or
`ADMIN_DEV_MOCK`) is set, and the CI job `check` proves it with a build that must fail (`.github/workflows/ci.yml:54-61`).

The session cookie is `__Host-vacay_admin` (Secure) even on `http://localhost`; this was checked in headless Chrome
only, not in Safari or Firefox (`src/lib/admin/session.ts:7-9`).

## Project map

| Path | What |
|---|---|
| `src/app/` | Public pages, `layout.tsx`, `robots.ts`, `sitemap.ts`, `opengraph-image.tsx` |
| `src/app/admin/` | Admin page, login page, Server Actions (`actions.ts`) |
| `src/components/` | UI; `src/components/admin/` is the admin screen |
| `src/content/` | In-code site content (texts, dialogs, `site.ts`) |
| `src/lib/content/` | Content layer: types, validator, providers, cache, draft/publish |
| `src/lib/admin/` | `requireAdmin`, session cookie, Origin check, rate limits |
| `src/lib/images/` | Upload inspection and the dev-only image store |
| `src/lib/hosts.ts`, `src/proxy.ts` | Host routing (site host vs admin host) |
| `src/lib/seo.ts` | Metadata and the indexing switch |
| `next.config.ts` | Security headers, CSP, redirects, the mock build guard |
| `scripts/` | Seed and admin-claim scripts (owner-run against a real project) |
| `tests/` | Test suites (`*.test.mjs`) |
| `public/` | Images, fonts, icons |

## Documentation

| File | Covers |
|---|---|
| [docs/architecture.md](docs/architecture.md) | Content layer, draft/publish, cache tags, admin auth and session, host routing, headers/CSP, uploads, failure behaviour |
| [docs/deployment.md](docs/deployment.md) | Vercel with zero env, the production checklist, env table, indexing, HSTS, rollback; links the backend activation guide |
| [docs/testing.md](docs/testing.md) | Test suites, what each signal proves, emulator tests, CI jobs, human gates |
