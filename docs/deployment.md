# Deployment

Hosting: Vercel, Git integration. `vercel.json`: framework `nextjs`, install `npm ci`, build `npm run build`.
CI never deploys (`.github/workflows/ci.yml:1-2`). `.vercelignore` keeps `.env*`, `tests/`, `.claude/` and build
output out of the upload.

**OWNER-ONLY** steps are marked. Agents and developers prepare; the owner executes anything that buys, creates
cloud projects, costs money or deploys to production.

## 1. Vercel with zero environment variables

| Area | Behaviour with no env | Code |
|---|---|---|
| Build | Succeeds; no required variable | `src/content/site.ts:7-10` |
| Site URL (canonical, sitemap, JSON-LD, robots) | `https://<VERCEL_PROJECT_PRODUCTION_URL>` (set by Vercel), else `https://vacay.example` | `src/content/site.ts:9-14` |
| Indexing | Blocked: `noindex, nofollow` metadata + `Disallow: /`; previews also send `X-Robots-Tag` | `src/lib/seo.ts:9`, `src/app/robots.ts`, `next.config.ts:51` |
| Content | `default` provider: the in-code content | `src/lib/content/index.ts:33` |
| Admin | Closed. `ADMIN_HOST` defaults to `admin.example.com`, so no real host matches and `/admin*` is 404 on every host; the auth mode is `disabled` anyway | `src/lib/hosts.ts:12`, `src/proxy.ts:36` |
| Contact | WhatsApp link only; nothing server-side | `src/content/site.ts:20-24` |
| Headers | Full set from `next.config.ts`, HSTS `max-age=63072000` | `next.config.ts:27-62` |

The old README claim that a production build fails without `NEXT_PUBLIC_SITE_URL` is no longer true (`site.ts:7-10`).

## 2. Production checklist (in order)

| # | Step | Who | Signal |
|---|---|---|---|
| 1 | Buy the domain | **OWNER-ONLY** (cost) | Registrar receipt |
| 2 | Add `<domain>` and `admin.<domain>` to the **same** Vercel project (one deployment serves both; `src/proxy.ts` routes by Host) | **OWNER-ONLY** (account access) | Both listed in Vercel > Domains |
| 3 | DNS: create the records Vercel shows for each name. Record types and targets come from the Vercel dashboard (**UNVERIFIED**: not in code) | **OWNER-ONLY** | Vercel shows both domains as valid; `curl -sI https://<domain>/` returns 200 |
| 4 | Enable Vercel Deployment Protection on previews and `*.vercel.app` (baseline HOST-04) | **OWNER-ONLY** | Screenshot (human gate) |
| 5 | Set the env vars below for Production | **OWNER-ONLY** (secrets) | Vercel > Settings > Environment Variables |
| 6 | Deploy to production (or promote a preview) | **OWNER-ONLY** | Deployment status Ready |
| 7 | Smoke: `curl -sI https://<domain>/` (CSP, HSTS, no `X-Robots-Tag`); `curl -s -o /dev/null -w '%{http_code}' https://<domain>/admin` -> 404; `curl -s https://admin.<domain>/robots.txt` -> `Disallow: /` | Developer | Outputs recorded |
| 8 | Turn on indexing (section 4) | **OWNER-ONLY** decision | `robots.txt` shows `Allow: /` |
| 9 | HSTS decision (section 5) | **OWNER-ONLY** | Header value |
| 10 | Admin activation: [firebase-activation.md](firebase-activation.md) | **OWNER-ONLY** (project creation, possible costs) | Login works on `admin.<domain>` |

Vercel environment variable changes apply to new deployments only; redeploy after changing them (Vercel behaviour,
**UNVERIFIED** here).

## 3. Environment variables

Placeholders only. Never commit real values; `.env*` is git-ignored and excluded from the Vercel upload.
Template: `env.example.txt`. (`.env.example` could not be read in this review: **UNVERIFIED** whether it exists.)

| Name | Required | Public / secret | Prod | Preview | Local | Example | Read at |
|---|---|---|---|---|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Recommended in Prod | **Public** (inlined in the bundle) | `https://<domain>` | unset | unset | `https://example.com` | `src/content/site.ts:10` |
| `NEXT_PUBLIC_ALLOW_INDEXING` | Optional; only `true` opens indexing | **Public** (inlined at build) | `true` only after go-live | unset | unset | `false` | `src/lib/seo.ts:9` |
| `ADMIN_HOST` | Required for the admin | Not secret | `admin.<domain>` | unset | unset (see README) | `admin.example.com` | `src/lib/hosts.ts:12`, `src/lib/admin/request.ts:20` |
| `SITE_HOST` | Optional (validated only, not used for routing) | Not secret | `<domain>` | unset | unset | `example.com` | `src/lib/hosts.ts:11` |
| `CONTENT_PROVIDER` | Optional, default `default` | Not secret | `default` (`local` and `firebase` throw in production) | `default` | `default` or `local` | `default` | `src/lib/content/index.ts:33` |
| `ADMIN_AUTH_MOCK` | Never outside local dev | - | **never** (build fails) | **never** | `1` for the mock | (empty) | `next.config.ts:5`, `src/lib/admin/auth.ts:55` |
| `ADMIN_SESSION_SECRET` | Dev mock only (not read in Firebase mode) | **Secret** | unset | unset | >= 32 random bytes | `<openssl rand -base64 48>` | `src/lib/admin/auth.ts:44-48` |
| `FIREBASE_PROJECT_ID` | Required for the admin | Server-only | `<project-id>` | unset | emulator: `demo-vacay` | `<project-id>` | `src/lib/admin/auth.ts:39` |
| `FIREBASE_WEB_API_KEY` | Required for the admin | Server-only (never `NEXT_PUBLIC_`) | set | unset | emulator: any | `<web-api-key>` | `src/lib/firebase/auth.ts:15` |
| `FIREBASE_CLIENT_EMAIL` | Required for the admin (Prod) | **Secret** (mark Sensitive) | set | unset | unset | `<sa>@<project-id>.iam.gserviceaccount.com` | `src/lib/firebase/admin.ts:26` |
| `FIREBASE_PRIVATE_KEY` | Required for the admin (Prod) | **Secret** (mark Sensitive, Production only) | one line, `\n` escaped | unset | unset | `<PEM on one line>` | `src/lib/firebase/admin.ts:26-28` |
| `FIREBASE_STORAGE_BUCKET` | Optional today (image URL validation only) | Not secret | `<project-id>.firebasestorage.app` | unset | unset | `<bucket>` | `src/lib/content/repository.ts:32` |
| `FIRESTORE_EMULATOR_HOST`, `FIREBASE_AUTH_EMULATOR_HOST`, `FIREBASE_STORAGE_EMULATOR_HOST` | Dev/CI only | - | **never** (an Auth emulator host outside dev disables the admin) | never | `127.0.0.1:8080` / `:9099` / `:9199` | - | `src/lib/firebase/admin.ts:17`, `firebase.json` |
| `VERCEL`, `VERCEL_ENV`, `VERCEL_PROJECT_PRODUCTION_URL` | Set by Vercel; do not set manually | - | auto | auto | unset | - | `next.config.ts:51`, `src/content/site.ts:9`, `src/lib/admin/auth.ts:56` |

Scripts only (never on Vercel): `GOOGLE_APPLICATION_CREDENTIALS`, `GCLOUD_PROJECT` (`scripts/set-admin-claim.mjs:5`,
`scripts/firebase-seed.mjs:20`).

## 4. Turning on indexing

1. Only after the final domain serves the site (step 7 green).
2. **OWNER-ONLY:** set `NEXT_PUBLIC_ALLOW_INDEXING=true` for **Production only**; redeploy (the value is inlined at build).
3. Check: `curl -s https://<domain>/robots.txt` -> `Allow: /`, `Disallow: /admin`, AI training agents `Disallow: /`
   (`src/app/robots.ts:8-13`); page HTML has no `noindex`. The admin host stays `noindex` and `Disallow: /`
   regardless of the flag (`src/proxy.ts:26-28`, `next.config.ts:52-61`).

## 5. HSTS decision

Today: `Strict-Transport-Security: max-age=63072000` in production builds (`next.config.ts:50`).
Baseline HDR-A4 asks for `includeSubDomains` once every subdomain serves HTTPS; `preload` is hard to undo.
**Pending owner decision**: it affects every subdomain of the client's domain. If approved, the change is the one
value at `next.config.ts:50` (a code change through review, not an env var).

## 6. Rollback

| What | How | Who |
|---|---|---|
| A bad production deployment | Vercel dashboard: promote the previous Ready deployment (Instant Rollback). Vercel feature, not in code | **OWNER-ONLY** |
| Bad env value | Fix the value, redeploy | **OWNER-ONLY** |
| Indexing opened too early | Remove `NEXT_PUBLIC_ALLOW_INDEXING`, redeploy; crawlers already have the pages | **OWNER-ONLY** |
| Admin must close now | Remove `ADMIN_HOST` (every write fails the Origin check, the admin host stops matching) or the Firebase vars (mode `disabled`), redeploy | **OWNER-ONLY** |
| Content source | `CONTENT_PROVIDER=default` (or unset), redeploy: the site shows the in-code content | **OWNER-ONLY** |
