# Firebase activation

From "no project" to a live admin login. **Every command and console step here is OWNER-RUN**: it creates cloud
resources, handles secrets or touches production. Developers prepare and verify on the emulators only.

> **Status of the code (branch `preview/e2`):** Firebase **Auth** for the admin is implemented
> (`src/lib/firebase/{admin,auth}.ts`). The Firebase **content provider** and the **Storage image adapter** are
> **not implemented**: `src/lib/content/firebase-provider-stub.ts:5` throws in production, and
> `src/lib/images/firebase-storage.ts` does not exist. So after steps 1-9 the admin can sign in and view content,
> but saving returns `read_only` while `CONTENT_PROVIDER=default`. Step 10 is blocked until task E4-07 lands.

## 0. Prerequisites

| Need | Detail | Source |
|---|---|---|
| Node 24, `npm ci` | `firebase-tools` 15.37.0 and `firebase-admin` 14.5.1 come from `package.json` | `package.json` |
| Java runtime | For the emulators (CI uses Temurin 21) | `.github/workflows/ci.yml:97-100` |
| Emulator check green | `npm run test:rules` -> exit 0 before touching a real project | `package.json` `test:rules` |
| No `.firebaserc` in the repo | A test requires it to be absent; pass `--project <project-id>` to every command instead. `.firebaserc.example` is the template only | `tests/forbidden-strings.test.mjs:55` |
| Plan / billing | Whether Storage needs the paid (Blaze) plan and its cost: **UNVERIFIED**, open owner question (architecture-E4 §12) | - |

## 1. Create the project - OWNER-ONLY

1. Firebase console: create a project used **only** for VACAY. Record `<project-id>`.
2. Create the Firestore database and enable Storage in the console (exact console flow: **UNVERIFIED**).
3. Record the bucket name -> `FIREBASE_STORAGE_BUCKET` (format in `env.example.txt`: `<project-id>.firebasestorage.app`).

## 2. Enable Auth email/password - OWNER-ONLY

| Setting | Value | Baseline |
|---|---|---|
| Sign-in providers | Email/Password only | SES-07 |
| Email enumeration protection | On | SES-07 |
| Self sign-up | Off if available; otherwise the `admin` claim is the control | SES-07 |
| Admin password | 15+ characters | SES-07 |
| MFA | Owner decision (needs Identity Platform) or accept risk R-E4-2 | SES-06 |

Then add the admin user in Authentication > Users (console). Signal: screenshot of the Auth settings (human gate).

## 3. Keys and service account -> env - OWNER-ONLY

| Value | Where it comes from | Env var |
|---|---|---|
| Project id | Project settings | `FIREBASE_PROJECT_ID` |
| Web API key | Project settings > General (**UNVERIFIED** console location) | `FIREBASE_WEB_API_KEY` (server-only; never `NEXT_PUBLIC_`) |
| Service account email | Project settings > Service accounts > generate a private key (JSON) | `FIREBASE_CLIENT_EMAIL` |
| Private key | Same JSON, `private_key`, on **one line** with literal `\n` (the code converts them, `src/lib/firebase/admin.ts:27-28`) | `FIREBASE_PRIVATE_KEY` |

- Vercel: add all four for **Production**; mark the key and email Sensitive. Add `ADMIN_HOST=admin.<domain>`.
- Never commit the JSON (`*.pem` and `.env*` are git-ignored; JSON is not): keep it outside the repo and delete the
  local copy after use.
- Least privilege: the spec lists `Datastore User` + `Storage Object Admin` on one bucket (architecture-E4 §6). Which
  roles the Auth calls (`createSessionCookie`, `verifySessionCookie`, `revokeRefreshTokens`) need on top: **UNVERIFIED**.

## 4. Deploy the rules - OWNER-ONLY

Rules: Firestore denies every client read/write (`firestore.rules`); Storage allows public read of
`content-images/*` only, no client writes (`storage.rules`). All app access goes through the Admin SDK on the server.

```bash
npm run test:rules                                                   # must be green first
npx firebase login                                                   # owner account
npx firebase deploy --only firestore:rules,storage --project <project-id>
```

The deploy command is standard `firebase-tools` syntax; it is not scripted in this repo (**UNVERIFIED** against a
real project). Signal: the console shows the deployed rules with today's date.

## 5. Seed the content - OWNER-ONLY

`scripts/firebase-seed.mjs` writes the in-code defaults to `content/<key>` as `published`, `version: 1`, for every
key without a document. It never overwrites (`create()`), and refuses to run without an emulator host or without
`--project <id> --confirm` (`scripts/firebase-seed.mjs:22-28`).

```bash
# Emulator dry run (Firestore emulator on 127.0.0.1:8080)
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 node scripts/firebase-seed.mjs
# Real project: uses the application default credentials (e.g. GOOGLE_APPLICATION_CREDENTIALS=<path to the key JSON>)
node scripts/firebase-seed.mjs --project <project-id> --confirm
```

Expected output: `created content/<key>` x 8, then `seed done: 8 created, 0 kept`. A second run prints `kept`.
Seeding is harmless today but has no visible effect until step 10.

## 6. Grant the admin claim - OWNER-ONLY

```bash
# Emulator
FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 node scripts/set-admin-claim.mjs admin@example.com
# Real project, with FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY (or GOOGLE_APPLICATION_CREDENTIALS) in the shell
node scripts/set-admin-claim.mjs <admin-email> --project <project-id> --confirm
```

Sets `admin: true` (keeping other claims) and revokes the user's refresh tokens, so a new sign-in is needed
(`scripts/set-admin-claim.mjs:47-51`). Without the claim, sign-in returns `invalid` (`src/lib/firebase/auth.ts:41`).

## 7. Deploy - OWNER-ONLY

Redeploy production on Vercel so the new env vars apply. `CONTENT_PROVIDER` stays `default` (or unset).

## 8. Verify

| Check | Expected |
|---|---|
| `https://admin.<domain>/` | Ends on `/admin/login` (`/` rewrites to `/admin`, which redirects without a session; `src/proxy.ts:11`, `src/app/admin/page.tsx:10`) |
| Sign in as the admin user | `/admin` loads the content screen |
| Sign in as a user without the claim, or a wrong password | "האימייל או הסיסמה שגויים." |
| 6 failed logins from one IP in 15 min | "יותר מדי ניסיונות. נסו שוב בעוד רבע שעה." (per instance, `src/lib/admin/limits.ts:6-8`) |
| Cookie in DevTools | `__Host-vacay_admin`, HttpOnly, Secure, SameSite=Strict, ~8 h |
| Save a draft | `read_only` (expected while `CONTENT_PROVIDER=default`) |
| Logout | Back to login; old cookie rejected (refresh tokens revoked) |
| Secrets not in the client bundle (spec §8 signal): `npm run build` then `grep -rlE "FIREBASE_PRIVATE_KEY|ADMIN_SESSION_SECRET|identitytoolkit|firebase-admin" .next/static` | 0 matches |

That the `/admin` page render picks up Firebase mode in a real deployment is **UNVERIFIED** (the adapter registers
through `src/app/admin/actions.ts:9`; no real project has run).

## 9. Hardening still owner-side

Vercel Firewall rate-limit rule for the login (baseline SES-09), Deployment Protection (HOST-04), MFA (SES-06). All
human gates.

## 10. Switch `CONTENT_PROVIDER=firebase` - BLOCKED (E4-07)

Do **not** set it today: production throws `not_configured` (`src/lib/content/firebase-provider-stub.ts:5`).
Before it can be switched on, the code needs: the Firestore provider with transactional `version` writes, the Storage
upload adapter (`content-images/<hash>.<ext>`), and the Storage host in CSP `img-src` (`next.config.ts:36` allows
only `'self' data:`). Then: seed (step 5) -> set `CONTENT_PROVIDER=firebase` and `FIREBASE_STORAGE_BUCKET` -> redeploy
-> edit, publish, check the public page.

## 11. Roll back to `default` - OWNER-ONLY

| Goal | Action |
|---|---|
| Site back to in-code content | `CONTENT_PROVIDER=default` (or remove it), redeploy |
| Close the admin | Remove `FIREBASE_*` vars (mode `disabled`, login -> "הניהול עדיין לא הופעל. פנו למי שמתחזק את האתר.") or `ADMIN_HOST`; redeploy |
| Remove one admin | Disable or delete the user in the console. No script removes the claim (`scripts/set-admin-claim.mjs` only sets it) |
| Leaked key | Delete the service-account key in the cloud console, generate a new one, update Vercel, redeploy |
