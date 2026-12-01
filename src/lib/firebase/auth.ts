import "server-only";
// E4-06: the FirebaseAdminAuth adapter (architecture-E4 §6; baseline SES-01..04). Sign-in runs on the SERVER against
// Identity Toolkit (or the Auth emulator in development); no Firebase SDK in the browser. A rejected credential or
// cookie is null (`invalid` / `unauthorized`); an infrastructure failure throws, and src/lib/admin/auth.ts logs its
// code and answers `unavailable` (E4-R2 EM#3). Identity Toolkit error bodies are never read.
import { setFirebaseAdminAuth, type FirebaseAdminAuth } from "@/lib/admin/auth";
import { firebaseAdminReady, getFirebaseAdminAuth } from "./admin";

const SESSION_MS = 8 * 60 * 60 * 1000;
const MAX_AUTH_AGE_SECONDS = 5 * 60;
const SIGN_IN_TIMEOUT_MS = 10_000;
/** firebase-admin codes that mean "this token or cookie is not accepted", not "Firebase is down". */
const REJECTED = new Set([
  "auth/argument-error", "auth/invalid-id-token", "auth/id-token-expired", "auth/id-token-revoked",
  "auth/session-cookie-expired", "auth/session-cookie-revoked", "auth/user-disabled", "auth/user-not-found",
]);

function signInUrl(): string {
  const emulator = process.env.NODE_ENV === "development" ? process.env.FIREBASE_AUTH_EMULATOR_HOST : undefined;
  const base = emulator ? `http://${emulator}/identitytoolkit.googleapis.com` : "https://identitytoolkit.googleapis.com";
  return `${base}/v1/accounts:signInWithIdp?key=${encodeURIComponent(process.env.FIREBASE_WEB_API_KEY ?? "")}`;
}

/** P-D9: the Firebase idToken for a Google id_token (already checked by src/lib/admin/google.ts). Creates the user on first sign-in. */
async function googleIdpIdToken(googleIdToken: string, requestUri: string): Promise<string | null> {
  const response = await fetch(signInUrl(), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      postBody: new URLSearchParams({ id_token: googleIdToken, providerId: "google.com" }).toString(),
      requestUri,
      returnSecureToken: true,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(SIGN_IN_TIMEOUT_MS),
  });
  // Any refusal (a disabled provider, a bad key, 5xx) is configuration or infrastructure, not the user's account.
  if (!response.ok) throw Object.assign(new Error("sign-in failed"), { code: `identitytoolkit/${response.status}` });
  const body: unknown = await response.json().catch(() => null);
  const idToken = (body as { idToken?: unknown } | null)?.idToken;
  return typeof idToken === "string" && idToken.length > 0 ? idToken : null;
}

// SES-01 / FB-03 (E4-R2 AppSec#7): the claim set by the owner script, on a verified email.
const isAdmin = (claims: Record<string, unknown>) => claims.admin === true && claims.email_verified === true;

/** null for a rejected token or cookie; any other error is rethrown as an infrastructure failure. */
function rejectedOrThrow(error: unknown): null {
  const code = (error as { code?: unknown } | null)?.code;
  if (typeof code === "string" && REJECTED.has(code)) return null;
  throw error;
}

export const firebaseAdminAuth: FirebaseAdminAuth = {
  async signInWithGoogle(googleIdToken, requestUri) {
    const auth = await getFirebaseAdminAuth();
    const idToken = auth && (await googleIdpIdToken(googleIdToken, requestUri));
    if (!auth || !idToken) return null;
    const decoded = await auth.verifyIdToken(idToken, true).catch(rejectedOrThrow);
    if (!decoded || !isAdmin(decoded) || Date.now() / 1000 - decoded.auth_time > MAX_AUTH_AGE_SECONDS) return null;
    return { sessionCookie: await auth.createSessionCookie(idToken, { expiresIn: SESSION_MS }) };
  },
  async verifySession(sessionCookie) {
    const auth = await getFirebaseAdminAuth();
    if (!auth) return null;
    const decoded = await auth.verifySessionCookie(sessionCookie, true).catch(rejectedOrThrow);
    return decoded && isAdmin(decoded) ? { uid: decoded.uid } : null;
  },
  async revoke(uid) {
    const auth = await getFirebaseAdminAuth();
    if (auth) await auth.revokeRefreshTokens(uid);
  },
};

/** E4-D5: register the adapter only when the server is configured; otherwise the admin stays `not_configured`. */
export function registerFirebaseAdminAuth(): boolean {
  const ready = firebaseAdminReady();
  if (ready) setFirebaseAdminAuth(firebaseAdminAuth);
  return ready;
}

registerFirebaseAdminAuth();
