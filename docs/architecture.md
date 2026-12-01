# VACAY architecture

Code state: branch `preview/e2`. Design source: `.claude/org/architecture-E4.md` (Hebrew) and
`.claude/org/security/baseline-2026-11-30.md`. Every claim below cites the code; anything not confirmed in code is
marked **UNVERIFIED**.

## 1. Overview

```
visitor --> site host ----\                               /--> getPublished(key) --> "use cache" --> provider.get
                           >-- src/proxy.ts (host routing)
admin   --> ADMIN_HOST ---/                               \--> /admin page + Server Actions --> requireAdmin()
                                                                   --> saveDraft / publish / discardDraft / uploadImage
```

One Next.js deployment serves both hosts. The proxy only routes; authorization is `requireAdmin()`.

## 2. Content layer (`src/lib/content/`)

| File | Role |
|---|---|
| `types.ts` | `ContentMap`, `ContentKey`, `CONTENT_KEYS`, `ContentDoc` (no personal fields, `types.ts:76`) |
| `schema.ts` | `validateDoc` - the hand-written validator (no zod) |
| `defaults.ts` | In-code content per key (the fallback and the seed source) |
| `repository.ts` | `ContentRepository` contract, `ContentError`, read/draft/publish rules (no Next imports) |
| `index.ts` | Provider selection, cached public read, last-good fallback, `publish` + `updateTag` |
| `default-provider.ts`, `local-provider.ts`, `firebase-provider-stub.ts` | The three providers |

**Keys** (`types.ts:63-72`): `settings`, `home`, `vacationCategories`, `israelVacations`, `cruiseCategories`,
`cruiseExtras`, `places`, `testimonials`. Navigation, legal, tokens, section headings and CTA bands stay in code
(`types.ts:3`).

**Document** (`types.ts:77-84`): `{ schemaVersion: 1, key, version, published: {data, updatedAt} | null, draft: {data, updatedAt} | null }`.
`version` is optimistic concurrency, +1 per write. Managed list items carry `id` (`^[a-z0-9-]{1,60}$`), `order`,
`visible` (`types.ts:10-11`).

### Providers

`CONTENT_PROVIDER=default|local|firebase`, default `default` (`index.ts:31-42`). Unknown value throws `not_configured`.

| Provider | Reads | Writes | Production |
|---|---|---|---|
| `default` | always `null` -> in-code defaults (`default-provider.ts`) | `read_only` | Yes |
| `local` | `.content-dev/content.json` (`local-provider.ts:7`); missing file = never managed | atomic temp-file + rename, one writer per process, version check (`local-provider.ts:30-54`) | Throws `not_configured` (`local-provider.ts:10`) |
| `firebase` | **Not implemented** (stub, task E4-07). Dev: every call throws `not_configured`; `writable: false` | none | Throws `not_configured` (`firebase-provider-stub.ts:5`) |

### Validation (`schema.ts`)

Runs on every read from a provider and on every write (`repository.ts:35-41`, `91-92`). Limits: title 120, text 1200,
URL 2048, array 200 items, document 256 KiB (`schema.ts:11-15`). `image.src` must be `/images/...(webp|png)`,
`/uploads-dev/<12hex>.(webp|png)` with the `local` provider only, or the download URL prefix
`https://firebasestorage.googleapis.com/v0/b/<FIREBASE_STORAGE_BUCKET>/o/` (`schema.ts:17-18`, `79-88`).

### Public read, cache tags, fallback (`index.ts`)

| Step | Code |
|---|---|
| `cachedRead(key)`: `"use cache"`, `cacheTag("content:<key>")`, `cacheLife("days")`, then `readDoc` (validate). Throws on unavailable/invalid so a failure is never cached as defaults | `index.ts:45-50` |
| `getPublished(key)`: `published.data` if published, else defaults; `visible:false` items dropped, lists sorted by `order` | `index.ts:57-68`, `repository.ts:48-61` |
| On error: log `[content] <key>: <code>` only (no content, no provider message), then serve the **last good copy** of this server instance, else the defaults | `index.ts:63-66` |
| Once a key is published, defaults are never merged back (a deleted default item stays deleted) | `repository.ts:57-61` |

`lastGood` is in-memory per instance and empty after a cold start (`index.ts:52-54`). Next's cache does not serve a
stale entry once a refresh fails past its revalidate time (comment at `index.ts:52-53`; source: the E4-02 report,
**UNVERIFIED** here).

Pages that read through `getPublished`: `src/app/page.tsx`, `src/app/vacations/page.tsx`, `src/app/cruises/page.tsx`,
`src/app/contact/page.tsx`.

### Draft / publish (`repository.ts:71-109`, `index.ts:70-84`)

| Operation | Effect | Errors |
|---|---|---|
| `getDraft(key)` | `draft ?? published ?? defaults`, hidden items included, plus `version` and `hasUnpublishedChanges` | `ContentError` |
| `saveDraft(key, data, baseVersion)` | writes `draft` only; visitors see nothing | `read_only`, `conflict`, `invalid` (+ issues), `unavailable` |
| `publish(key, baseVersion)` | `draft` -> `published`, `draft = null`, then `updateTag("content:<key>")` | as above + `no_draft` |
| `discardDraft(key, baseVersion)` | `draft = null` | as above + `no_draft` |

Every write re-reads, checks `version === baseVersion` (else `conflict`), validates the whole next document, then
`put`s with `baseVersion` (`repository.ts:81-94`).

Publish history (2026-12-01): `publishTo` keeps the 5 newest replaced copies per key, except `testimonials`, which keep
no history for privacy (customer names; PR2 security M1, `NO_HISTORY` in `repository.ts`).

## 3. Admin

| Route | File | Notes |
|---|---|---|
| `/admin` | `src/app/admin/page.tsx` | Server Component; `requireAdmin({origin:"skip"})`, else redirect to `/admin/login`; streams in `<Suspense>` |
| `/admin/login` | `src/app/admin/login/page.tsx` | `LoginForm`: email + password |
| layout | `src/app/admin/layout.tsx` | `robots: noindex, nofollow` |
| actions | `src/app/admin/actions.ts` | `"use server"`; wired to the UI in `src/components/admin/actions.ts` |

### Server Actions contract (`src/app/admin/actions.ts`)

Every write action: `requireAdmin()` (config, Origin, session) -> `takeWrite(uid)` -> input check -> work
(`actions.ts:43-53`). Failure shape: `{ ok: false, error, issues? }`. Log line: action + key + code only.

| Action | Request | Success | Errors |
|---|---|---|---|
| `login(state, FormData)` | `email`, `password` (<= 256 bytes each) | redirect `/admin` | `invalid`, `rate_limited`, `not_configured`, `forbidden_origin` |
| `logout()` | - | revoke (Firebase mode), expire cookie, redirect `/admin/login`; foreign Origin does nothing | - |
| `saveDraft(key, value, baseVersion)` | known key, safe integer >= 0 | `{ok, version}` | `unauthorized`, `forbidden_origin`, `rate_limited`, `invalid`, `conflict`, `read_only`, `unavailable` |
| `publish(key, baseVersion)` | same | `{ok, version}` | as `saveDraft` + `no_draft` |
| `discardDraft(key, baseVersion)` | same | `{ok, version}` | as `saveDraft` + `no_draft` |
| `uploadImage(file)` | `File` | `{ok, image:{src,width,height}}` | `unauthorized`, `forbidden_origin`, `rate_limited`, `read_only` (default provider), `not_available` (no image store), `type`, `size`, `dimensions` |
| `deleteImage(path)` | `/uploads-dev/...` src | `{ok}` | as `uploadImage` + `invalid` |

`not_configured` from `requireAdmin` is returned to the UI as `unauthorized` (`actions.ts:46-47`).

### Auth states (`src/lib/admin/auth.ts`)

| Mode | When | Login |
|---|---|---|
| `mock` | `NODE_ENV=development` and `ADMIN_AUTH_MOCK=1` and `VERCEL` unset, plus `ADMIN_SESSION_SECRET` >= 32 bytes (`auth.ts:54-58`) | any credentials -> HMAC cookie for uid `dev-admin` |
| `firebase` | `FIREBASE_PROJECT_ID` + `FIREBASE_WEB_API_KEY` + (`FIREBASE_CLIENT_EMAIL` + `FIREBASE_PRIVATE_KEY`, or the Auth emulator in development) **and** the adapter registered (`auth.ts:37-42`, `62`) | server `fetch` to Identity Toolkit `accounts:signInWithPassword`, `verifyIdToken(token, true)`, `claims.admin === true`, `auth_time` < 5 min, `createSessionCookie` 8 h (`src/lib/firebase/auth.ts:18-45`) |
| `disabled` | neither | `not_configured`; page shows "הניהול עדיין לא הופעל. פנו למי שמתחזק את האתר." after submit (`LoginForm.tsx:13`) |

`ADMIN_AUTH_MOCK` set in any other state throws (`auth.ts:60`). An Auth emulator host outside development disables
the adapter (`src/lib/firebase/admin.ts:15-18`). No Firebase SDK in the browser; `firebase-admin` is loaded with
`import()` only when configured (`src/lib/firebase/admin.ts:22-30`).

The adapter registers itself on import (`src/lib/firebase/auth.ts:64-70`), imported for its side effect by
`actions.ts:9`. `page.tsx` does not import it directly: that the page render sees `firebase` mode in a configured
deployment is **UNVERIFIED** (no real project has run).

### Session and request checks

| Control | Value | Code |
|---|---|---|
| Cookie | `__Host-vacay_admin`, HttpOnly, Secure, SameSite=Strict, Path=/, no Domain, Max-Age 8 h | `session.ts:9-12` |
| Firebase value | Firebase session cookie (JWT, < 4096 bytes), checked with `verifySessionCookie(cookie, true)` + `admin` claim on every call | `firebase/auth.ts:47-56`, `session.ts:15` |
| Mock value | `v1.<exp>.<uid>.<HMAC-SHA256(ADMIN_SESSION_SECRET)>`, timing-safe compare | `session.ts:21-43` |
| Logout | `revokeRefreshTokens(uid)` (Firebase), cookie re-set with `maxAge: 0` | `auth.ts:111-117` |
| Origin (CSRF) | Origin required; production: exactly `https://<ADMIN_HOST>` (no `ADMIN_HOST` = every write fails); `Sec-Fetch-Site` must be `same-origin` if sent | `request.ts:15-30` |
| Login rate limit | 5 failures / IP / 15 min, 20 failures / instance / 15 min | `limits.ts:6-8` |
| Write budget | 60 writes / uid / hour (save, publish, discard, upload, delete) | `limits.ts:9-10` |

Rate-limit counters are in memory per instance and reset on cold start (`limits.ts:3-5`).

## 4. Host routing (`src/proxy.ts`, `src/lib/hosts.ts`)

`SITE_HOST`, `ADMIN_HOST`: bare host names, validated by regex; invalid throws at import (`hosts.ts:4-12`), which
includes `next.config.ts`. Defaults: `example.com`, `admin.example.com`. `SITE_HOST` is validated but not used for
routing (only `ADMIN_HOST` is compared, `hosts.ts:24`).

| Host | Path | Result |
|---|---|---|
| `ADMIN_HOST` | `/robots.txt` | `User-agent: * / Disallow: /` |
| `ADMIN_HOST` | `/admin`, `/admin/*` | pass |
| `ADMIN_HOST` | `/` -> `/admin`, `/login` -> `/admin/login` | rewrite (never redirect) |
| `ADMIN_HOST` | anything else | 404 |
| `localhost` / `127.0.0.1`, not production | `/admin*` | pass |
| any other host | `/admin*` | 404 |
| any other host | other | pass |

All admin-host responses get `X-Robots-Tag: noindex, nofollow`, `Cache-Control: private, no-store`,
`Referrer-Policy: no-referrer` (`proxy.ts:6-16`); `next.config.ts:52-61` sets the same for the admin host.
Matcher excludes `_next/static`, `_next/image` and static file extensions (`proxy.ts:40-44`).

## 5. Security headers and CSP (`next.config.ts:27-62`)

| Header | Value |
|---|---|
| `Content-Security-Policy` | `default-src 'self'; script-src 'self' 'unsafe-inline'` (+ `'unsafe-eval'` in dev); `script-src-attr 'none'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'self'` (+ `ws: wss:` in dev); `media-src/manifest-src/worker-src 'self'; frame-src 'none'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'` + `upgrade-insecure-requests` in production |
| `Strict-Transport-Security` | `max-age=63072000` (production builds only; no `includeSubDomains`, owner decision pending) |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` (admin host: `no-referrer`) |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()` |
| `Cross-Origin-Opener-Policy` | `same-origin` |
| `X-Robots-Tag` | `noindex, nofollow` when `VERCEL_ENV` is set and not `production`; always on the admin host |

Also: `poweredByHeader: false`, `productionBrowserSourceMaps: false`, `images.unoptimized: true`, 308 redirects
`/accessibility`, `/about`, `/destinations` (`next.config.ts:11-26`). `'unsafe-inline'` in `script-src` is a
documented risk: static/PPR HTML needs inline bootstrap scripts (`next.config.ts:31`).

**Indexing:** `NEXT_PUBLIC_ALLOW_INDEXING === "true"` opens it (`src/lib/seo.ts:9`); anything else gives
`noindex, nofollow` metadata and `Disallow: /` for every agent (`src/app/robots.ts:8-17`). AI training agents are
always disallowed. The value is inlined at build.

## 6. Image upload pipeline

| Stage | What | Code |
|---|---|---|
| Browser | PNG/WebP only; scale to <= 1600 px wide / 2400 px tall; re-encode to WebP (PNG fallback) via canvas, which drops metadata; <= 921,600 bytes; preview is a `data:` URL (CSP allows `data:`, not `blob:`) | `src/components/admin/image.ts` |
| Server: gate | `requireAdmin` + write budget; provider `default` -> `read_only`; not (`local` and dev) -> `not_available` | `actions.ts:86-90` |
| Server: inspect | type from magic bytes only (PNG/WebP), <= 900 KiB, <= 2400 px per side from the header, no pixel decoding; PNG/WebP metadata chunks and trailing bytes rejected | `src/lib/images/inspect.ts` |
| Server: store (dev) | `public/uploads-dev/<sha256 first 12 hex>.<type>`; user file name ignored; throws in production or on Vercel | `src/lib/images/dev-local.ts` |
| Store (cloud) | **Not implemented** (`src/lib/images/firebase-storage.ts` does not exist). `storage.rules` already allows public read of `content-images/*`, no client writes | `storage.rules` |

`deleteImage` does not check whether content still references the file (`actions.ts:107`).

## 7. Failure behaviour

| Situation | Result |
|---|---|
| Provider read fails (`unavailable`) or returns invalid data | Public pages serve the last good copy on this instance, else the in-code defaults; one log line with the code (`index.ts:63-66`) |
| Bad `CONTENT_PROVIDER`, `local` or `firebase` in production | Throws `not_configured` (loud) from `getRepository()` (`index.ts:39`, `58`). Whether this fails the build or each request is **UNVERIFIED** |
| Admin not configured | `disabled`: login -> `not_configured`, every action -> `unauthorized` (fail closed) |
| Unexpected error in an action | `{ ok:false, error:"unavailable" }`, log has action + key + code, no stack (`actions.ts:34-40`) |
| Version mismatch | `conflict`; the admin reloads and retries |
| Invalid `SITE_HOST` / `ADMIN_HOST` | Throws at import, including `next.config.ts` (`hosts.ts:7`) |

## 8. Gaps between the spec/baseline and the code

| Item | Spec / baseline | Code |
|---|---|---|
| Cloud content provider | `firebase-provider.ts`, transactional `version` writes (architecture-E4 §4) | Stub only; throws in production (`firebase-provider-stub.ts:1-10`) |
| Cloud image store | `src/lib/images/firebase-storage.ts` (§5) | Missing; uploads return `not_available` outside dev |
| `img-src` for the Storage host when `CONTENT_PROVIDER=firebase` (§8.1) | planned | `img-src 'self' data:` only (`next.config.ts:36`); Storage URLs that pass validation would be blocked by CSP |
| Local file path | `.content-local/content.json` (§4) | `.content-dev/content.json` (`local-provider.ts:7`) |
| Dev cookie name | `vacay_admin` without `__Host-` (§6) | `__Host-vacay_admin` in dev too (`session.ts:9`) |
| `disabled` admin | 503, no login form (baseline FC-01) | Login form renders; error after submit |
| Admin CSP | nonce + `'strict-dynamic'` (baseline HDR-A2) | Same CSP as the public site |
| `Cross-Origin-Resource-Policy` | `same-origin` (baseline HDR-A5) | Not set |
| Mock isolation | dynamic `import()` + marker string (baseline FC-04) | Inline in `auth.ts`, relies on the literal `NODE_ENV` check being dropped from the production bundle (`auth.ts:52`) |
