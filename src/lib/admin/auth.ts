import "server-only";
// Admin authentication and authorization (architecture-E4 §6, baseline SES-03/04/05/09, FC-01/02, HOST-02/03).
// Fail closed: without a dev mock or a configured Firebase Auth provider, nothing gets in.
import { cookies, headers } from "next/headers";
import { loginBlocked, recordLoginFailure, recordLoginSuccess } from "./limits";
import { clientIp, isSameOrigin } from "./request";
import { adminMode, getFirebaseAdminAuth, type AdminMode } from "./mode";
import { COOKIE_OPTIONS, MAX_COOKIE_LENGTH, SESSION_COOKIE, stampSession, unstampSession } from "./session";

// Moved to ./mode (FC-01); re-exported for the existing callers.
export { adminMode, firebaseConfigured, setFirebaseAdminAuth, type AdminMode, type FirebaseAdminAuth } from "./mode";

export type AdminCheck = { status: "ok"; uid: string } | { status: "unauthorized" | "forbidden_origin" | "not_configured" | "unavailable" };
export type LoginError = "invalid" | "rate_limited" | "not_configured" | "forbidden_origin" | "unavailable";
export type LoginResult = { ok: true } | { ok: false; error: LoginError };

export const MOCK_UID = "dev-admin";
const MAX_INPUT_BYTES = 256;
const EMAIL = /^[^\s@]+@[^\s@]+$/;
const SAFE_CODE = /^[\w/.-]{1,64}$/;

/** E4-R2 EM#3: an infrastructure failure is logged by its code or error name only (never a message, body, email or credential). */
function logFailure(operation: string, error: unknown): void {
  const { code, name } = (error ?? {}) as { code?: unknown; name?: unknown };
  const label = [code, name].find((value): value is string => typeof value === "string" && SAFE_CODE.test(value));
  console.error(`[admin] ${operation}: ${label ?? "unexpected"}`);
}

/** null: no valid session. Throws when the provider cannot answer (Firebase down), so the caller can say `unavailable`. */
async function verifyCookie(mode: AdminMode, value: string | undefined): Promise<{ uid: string } | null> {
  if (!value || value.length > MAX_COOKIE_LENGTH) return null;
  const inner = unstampSession(value);
  if (!inner) return null;
  // FC-04: the mock module is loaded only here and in adminLogin, never statically.
  if (mode === "mock") return (await import("./mock")).verifyMockSession(inner);
  const firebaseAuth = getFirebaseAdminAuth();
  if (mode !== "firebase" || !firebaseAuth) return null;
  return firebaseAuth.verifySession(inner);
}

/**
 * The first line of every admin action (except login) and of the admin page. Order: configuration, Origin, session.
 * `origin: "skip"` is for the page render only (a GET navigation sends no Origin); actions never skip it.
 * Actions also re-issue the cookie with a fresh activity stamp (SES-04 idle limit); a page render cannot set cookies.
 */
export async function requireAdmin(options: { origin?: "required" | "skip" } = {}): Promise<AdminCheck> {
  // cookies() first: it makes a page that calls this request-time, so the env is never read at build.
  const store = await cookies();
  const value = store.get(SESSION_COOKIE)?.value;
  const mode = adminMode();
  if (mode === "disabled") return { status: "not_configured" };
  const isAction = options.origin !== "skip";
  if (isAction && !isSameOrigin(await headers())) return { status: "forbidden_origin" };
  let session: { uid: string } | null;
  try {
    session = await verifyCookie(mode, value);
  } catch (error) {
    logFailure("verifySession", error);
    return { status: "unavailable" };
  }
  if (!session) return { status: "unauthorized" };
  const inner = value && unstampSession(value);
  if (isAction && inner) store.set(SESSION_COOKIE, stampSession(inner), COOKIE_OPTIONS);
  return { status: "ok", uid: session.uid };
}

const validInput = (value: unknown, pattern?: RegExp): value is string =>
  typeof value === "string" && value.length > 0 && Buffer.byteLength(value) <= MAX_INPUT_BYTES && (!pattern || pattern.test(value));

/** Login: configuration, Origin, rate limit, then credentials. The password is never stored or logged. */
export async function adminLogin(email: unknown, password: unknown): Promise<LoginResult> {
  const mode = adminMode();
  if (mode === "disabled") return { ok: false, error: "not_configured" };
  const requestHeaders = await headers();
  if (!isSameOrigin(requestHeaders)) return { ok: false, error: "forbidden_origin" };
  const ip = clientIp(requestHeaders);
  if (loginBlocked(ip, email)) return { ok: false, error: "rate_limited" };
  let value: string | null = null;
  const firebaseAuth = getFirebaseAdminAuth();
  if (mode === "mock") value = (await import("./mock")).mockSession(MOCK_UID);
  else if (firebaseAuth && validInput(email, EMAIL) && validInput(password)) {
    try {
      value = (await firebaseAuth.signIn(email, password))?.sessionCookie ?? null;
    } catch (error) {
      // Not the user's fault: no failure is counted toward the limits.
      logFailure("signIn", error);
      return { ok: false, error: "unavailable" };
    }
  }
  const stamped = value && stampSession(value);
  if (!stamped || stamped.length > MAX_COOKIE_LENGTH) {
    recordLoginFailure(ip, email);
    return { ok: false, error: "invalid" };
  }
  recordLoginSuccess(email);
  (await cookies()).set(SESSION_COOKIE, stamped, COOKIE_OPTIONS);
  return { ok: true };
}

/** Logout: revoke in Firebase mode, then expire the cookie with the same `__Host-` flags (a plain delete would be rejected). */
export async function adminLogout(): Promise<void> {
  const store = await cookies();
  const mode = adminMode();
  const session = await verifyCookie(mode, store.get(SESSION_COOKIE)?.value).catch((error: unknown) => {
    logFailure("verifySession", error);
    return null;
  });
  const firebaseAuth = getFirebaseAdminAuth();
  if (session && mode === "firebase" && firebaseAuth) await firebaseAuth.revoke(session.uid).catch((error: unknown) => logFailure("revoke", error));
  store.set(SESSION_COOKIE, "", { ...COOKIE_OPTIONS, maxAge: 0 });
}
