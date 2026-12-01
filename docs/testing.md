# Testing

## Suites and signals

| Signal | Command | Proves | Source |
|---|---|---|---|
| Lint | `npm run lint -- --max-warnings=0` | ESLint (incl. Next rules), zero warnings | `package.json` `check` |
| Types | `npx next typegen && npx tsc --noEmit` | Route types + TypeScript, no emit | `.github/workflows/ci.yml:37-38` |
| Build | `npm run build` | Production build; also produces `.next/server/app` that the tests read | `package.json` |
| Unit/integration | `npm test` (`node --test --test-concurrency=1 tests/*.test.mjs`) | Run **after** a build. Content model + validator (`content-schema`), providers, fallback, draft/publish, conflicts (`content-repository`, `public-content`), admin auth, cookie, Origin, rate limits (`admin-auth`), every action unauthorized/foreign-Origin/read-only, upload inspection (`admin-actions`), Firebase Auth adapter with a fake SDK, no network (`firebase-auth`), admin UI markup + axe in JSDOM (`admin-ui`), host routing (`proxy-host`), indexing switch (`noindex`, `seo`, `geo`), site URL fallback (`site-url`), axe WCAG 2.1 AA structure on every built page, contrast disabled (`accessibility`), forbidden strings and removed files (`forbidden-strings`), plus page/component suites | `tests/` |
| Audit | `npm audit --omit=dev --audit-level=high` | No high/critical in production deps | `package.json` `check` |
| All of the above | `npm run check` | lint -> build -> test -> audit, in order | `package.json` |
| Emulator rules | `npm run test:rules` | On local auth/firestore/storage emulators, project `demo-vacay`: Firestore denies every client; Storage `content-images/*` public read, no writes; seed writes 8 keys once and never overwrites; seed refuses without emulator or `--confirm` | `tests/firebase-rules.test.mjs` (skipped in plain `npm test`) |
| Mock guard | `ADMIN_AUTH_MOCK=1 ADMIN_DEV_MOCK=1 NODE_ENV=production npm run build` | Must **fail** | `.github/workflows/ci.yml:54-61` |

## CI jobs (`.github/workflows/ci.yml`)

| Job | Steps |
|---|---|
| `check` | `npm ci`, lint, types, build, tests, audit, mock guard |
| `secrets` | gitleaks over full history |
| `rules` | Java 21 + `npm run test:rules` |

No deploy, no stored secrets. Known: `setup-java` is pinned by tag, not SHA (`ci.yml:96-97`); CI lint runs without
`--max-warnings=0` (`ci.yml:35`), unlike `npm run check`.

## Not automated (human gates)

- Visual RTL in a real browser (`dir="rtl"` screenshots at 390 / 768 / 1440).
- Colour contrast in a real browser (disabled in JSDOM axe).
- Screen reader pass (VoiceOver or NVDA) on one public flow and the admin login + save.
- Animation feel and `prefers-reduced-motion` behaviour.
- Keyboard-only walk through dialogs and the admin screen.
- `__Host-` cookie on `http://localhost` in Safari and Firefox (checked in headless Chrome only).
- Anything against a real Firebase project or a real domain: sign-in, rules deploy, headers on the live host,
  Vercel Firewall and Deployment Protection, Auth console settings.
