import "server-only";
// P-D9: admin sign-in with Google, entirely on the server (OAuth 2.0 authorization code + PKCE S256, OIDC nonce).
// No client Firebase SDK, no new dependency, no CSP change. Flow:
//   GET /admin/login/google          -> state, PKCE verifier and nonce in a signed 10-minute `__Host-` cookie
//                                       (SameSite=Lax: it must come back on the top-level GET from Google) -> 302 Google
//   GET /admin/login/google/callback -> state (timingSafeEqual) -> token exchange -> id_token checks (nonce, aud, iss,
//                                       exp, email_verified) -> Identity Toolkit signInWithIdp -> verifyIdToken + the
//                                       `admin` claim -> createSessionCookie -> our stamp -> the Strict session cookie.
// The callback answers a small same-origin HTML page, not a 302 to /admin: the chain started on accounts.google.com, so
// a redirect would reach /admin cross-site and the browser would not send the SameSite=Strict session (a 401 / login
// loop). /admin/login/done.js on that page tells the login page (popup) or navigates itself (full page).
// Logged: the step and the code only, never a token, a code, an email or a Google response body.
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { logFailure } from "./auth";
import { MIN_SECRET_BYTES } from "./env";
import { GOOGLE_ERROR_TEXT, type GoogleError } from "./google-errors";
import { loginBlocked, recordLoginFailure } from "./limits";
import { adminMode, getFirebaseAdminAuth } from "./mode";
import { clientIp, type HeaderReader } from "./request";
import { COOKIE_OPTIONS, MAX_COOKIE_LENGTH, SESSION_COOKIE, stampSession } from "./session";

export const STATE_COOKIE = "__Host-vacay_oauth";
export const CALLBACK_PATH = "/admin/login/google/callback";
export const AUTHORIZE_URL = "https://accounts.google.com/o/oauth2/v2/auth";
export const TOKEN_URL = "https://oauth2.googleapis.com/token";
const STATE_SECONDS = 10 * 60;
const TIMEOUT_MS = 10_000;
const MAX_PARAM_LENGTH = 2048;
const ISSUERS = new Set(["https://accounts.google.com", "accounts.google.com"]);
/** Failures that count toward the per-IP limit; `unavailable` is ours, and a `cancelled` consent is not an attack
 *  (PR2-p2-appsec-2 F4: five cancels must not lock the owner out). */
const COUNTED = new Set<GoogleError>(["state", "not_admin"]);

type Flow = { s: string; v: string; n: string; e: number };
type Outcome = { ok: true; session: string } | { ok: false; error: GoogleError };

const base64url = (data: Buffer | string) => Buffer.from(data).toString("base64url");
const random = () => randomBytes(32).toString("base64url");
const nowSeconds = (now: number) => Math.floor(now / 1000);
const equal = (a: string, b: string) => {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
};

/** The state cookie key, derived from ADMIN_SESSION_SECRET; null when the secret is missing or short. */
function stateKey(): Buffer | null {
  const secret = process.env.ADMIN_SESSION_SECRET ?? "";
  return Buffer.byteLength(secret) < MIN_SECRET_BYTES ? null : createHash("sha256").update(`vacay-admin-oauth\0${secret}`).digest();
}
const sign = (key: Buffer, body: string) => createHmac("sha256", key).update(body).digest("base64url");

/** From the configured host only, never from request headers. */
export function redirectUri(): string | null {
  const host = process.env.ADMIN_HOST?.trim().toLowerCase();
  return host ? `https://${host}${CALLBACK_PATH}` : null;
}

function firebaseMode(): boolean {
  try {
    return adminMode() === "firebase";
  } catch {
    return false; // a bad mock flag: the proxy already answers 503
  }
}

export function cookieHeader(name: string, value: string, maxAge: number, sameSite: "Strict" | "Lax"): string {
  return `${name}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=${sameSite}`;
}
const clearStateCookie = () => cookieHeader(STATE_COOKIE, "", 0, "Lax");

function readCookie(header: string | null, name: string): string | null {
  const pair = (header ?? "").split(/;\s*/).find((part) => part.startsWith(`${name}=`));
  return pair ? pair.slice(name.length + 1) : null;
}

function readFlow(value: string | null, key: Buffer, now: number): Flow | null {
  const [body, signature, extra] = (value ?? "").split(".");
  if (!body || !signature || extra !== undefined || !equal(signature, sign(key, body))) return null;
  try {
    const flow = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as Partial<Flow>;
    const valid = [flow.s, flow.v, flow.n].every((part) => typeof part === "string" && part.length === 43);
    return valid && typeof flow.e === "number" && flow.e > nowSeconds(now) ? (flow as Flow) : null;
  } catch {
    return null;
  }
}

/** GET /admin/login/google: the redirect to Google and the state cookie, or an error code. */
export function startGoogleSignIn(headers: HeaderReader, now = Date.now()): { location: string; cookie: string } | { error: GoogleError } {
  if (!firebaseMode()) return { error: "unavailable" };
  if (loginBlocked(clientIp(headers), now)) return { error: "rate_limited" };
  const key = stateKey();
  const uri = redirectUri();
  if (!key || !uri) {
    console.error("[admin] googleStart: not_configured");
    return { error: "unavailable" };
  }
  const flow: Flow = { s: random(), v: random(), n: random(), e: nowSeconds(now) + STATE_SECONDS };
  const body = base64url(JSON.stringify(flow));
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_OAUTH_CLIENT_ID ?? "",
    redirect_uri: uri,
    response_type: "code",
    scope: "openid email",
    code_challenge: base64url(createHash("sha256").update(flow.v).digest()),
    code_challenge_method: "S256",
    state: flow.s,
    nonce: flow.n,
    prompt: "select_account",
  });
  return { location: `${AUTHORIZE_URL}?${params}`, cookie: cookieHeader(STATE_COOKIE, `${body}.${sign(key, body)}`, STATE_SECONDS, "Lax") };
}

/** The id_token from Google's token endpoint; null for a refused code (400), throws when Google cannot answer. */
async function exchangeCode(code: string, verifier: string, uri: string): Promise<string | null> {
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_OAUTH_CLIENT_ID ?? "",
      client_secret: process.env.GOOGLE_OAUTH_CLIENT_SECRET ?? "",
      redirect_uri: uri,
      grant_type: "authorization_code",
      code_verifier: verifier,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (response.status === 400) return null; // invalid_grant: an expired or reused code
  if (!response.ok) throw Object.assign(new Error("token exchange failed"), { code: `google/${response.status}` });
  const token = ((await response.json().catch(() => null)) as { id_token?: unknown } | null)?.id_token;
  return typeof token === "string" && token.length > 0 && token.length <= MAX_COOKIE_LENGTH * 2 ? token : null;
}

/**
 * The id_token came straight from Google's token endpoint over TLS (OIDC Core 3.1.3.7), so its payload is read without
 * a signature check here; Identity Toolkit verifies the signature again in signInWithIdp.
 */
function payload(idToken: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(Buffer.from(idToken.split(".")[1] ?? "", "base64url").toString("utf8"));
    return value && typeof value === "object" ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function tokenMatches(claims: Record<string, unknown> | null, flow: Flow, now: number): boolean {
  if (!claims) return false;
  const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID ?? "";
  const audience = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  // With more than one audience, the authorized party must be us (OIDC core 3.1.3.7, PR2-p2-appsec-2 F3).
  const partyOk = claims.azp === undefined ? audience.length === 1 : claims.azp === clientId;
  return typeof claims.nonce === "string" && equal(claims.nonce, flow.n)
    && audience.includes(clientId) && partyOk && typeof claims.iss === "string" && ISSUERS.has(claims.iss)
    && typeof claims.exp === "number" && claims.exp > nowSeconds(now);
}

async function callback(params: URLSearchParams, flow: Flow | null, uri: string, now: number): Promise<Outcome> {
  const state = params.get("state");
  if (!flow || !state || state.length > MAX_PARAM_LENGTH || !equal(state, flow.s)) return { ok: false, error: "state" };
  const googleError = params.get("error");
  if (googleError) return { ok: false, error: googleError === "access_denied" ? "cancelled" : "unavailable" };
  const code = params.get("code");
  if (!code || code.length > MAX_PARAM_LENGTH) return { ok: false, error: "state" };
  const firebaseAuth = getFirebaseAdminAuth();
  if (!firebaseAuth) return { ok: false, error: "unavailable" };
  let idToken: string | null;
  try {
    idToken = await exchangeCode(code, flow.v, uri);
  } catch (error) {
    logFailure("googleToken", error);
    return { ok: false, error: "unavailable" };
  }
  const claims = idToken ? payload(idToken) : null;
  if (!idToken || !tokenMatches(claims, flow, now)) return { ok: false, error: "state" };
  if (claims?.email_verified !== true) return { ok: false, error: "not_admin" };
  try {
    const result = await firebaseAuth.signInWithGoogle(idToken, uri);
    const session = result && stampSession(result.sessionCookie);
    if (!session) return { ok: false, error: "not_admin" };
    return session.length > MAX_COOKIE_LENGTH ? { ok: false, error: "unavailable" } : { ok: true, session };
  } catch (error) {
    logFailure("signInWithIdp", error);
    return { ok: false, error: "unavailable" };
  }
}

/** GET /admin/login/google/callback: the outcome, the per-IP count and the log line (code only). */
export async function finishGoogleSignIn(url: URL, headers: HeaderReader, now = Date.now()): Promise<Outcome> {
  if (!firebaseMode()) return { ok: false, error: "unavailable" };
  const ip = clientIp(headers);
  if (loginBlocked(ip, now)) return { ok: false, error: "rate_limited" };
  const key = stateKey();
  const uri = redirectUri();
  if (!key || !uri) {
    console.error("[admin] googleCallback: not_configured");
    return { ok: false, error: "unavailable" };
  }
  const outcome = await callback(url.searchParams, readFlow(readCookie(headers.get("cookie"), STATE_COOKIE), key, now), uri, now);
  if (!outcome.ok) {
    if (COUNTED.has(outcome.error)) recordLoginFailure(ip, now);
    console.error(`[admin] googleCallback: ${outcome.error}`);
  }
  return outcome;
}

const PAGE_STYLE = "font-family:system-ui,sans-serif;max-width:28rem;margin:4rem auto;padding:1.5rem;text-align:center;line-height:1.6";

/**
 * The same-origin page the callback (and a refused start) answers. No inline script: /admin/login/done.js (public/,
 * covered by CSP script-src 'self') reads data-auth / data-code. Every text is ours; nothing from Google or the query.
 */
export function authPage(outcome: Outcome, { clearState = true } = {}): Response {
  const headers = new Headers({ "Content-Type": "text/html; charset=utf-8", "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" });
  if (clearState) headers.append("Set-Cookie", clearStateCookie());
  if (outcome.ok) headers.append("Set-Cookie", cookieHeader(SESSION_COOKIE, outcome.session, COOKIE_OPTIONS.maxAge, "Strict"));
  const main = outcome.ok
    ? `<main data-auth="ok"><h1>נכנסתם לניהול</h1><p role="status">חוזרים למסך הניהול…</p><p><a href="/admin">למסך הניהול</a></p></main>`
    : `<main data-auth="error" data-code="${outcome.error}"><h1>הכניסה לא הושלמה</h1><p role="alert">${GOOGLE_ERROR_TEXT[outcome.error]}</p>`
      + `<p><button type="button" id="auth-close">סגירה</button></p><p><a href="/admin/login?error=${outcome.error}">חזרה לדף הכניסה</a></p></main>`;
  const html = `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">`
    + `<meta name="robots" content="noindex, nofollow"><title>כניסה לניהול</title></head><body style="${PAGE_STYLE}">${main}`
    + `<script src="/admin/login/done.js"></script></body></html>`;
  return new Response(html, { status: 200, headers });
}
