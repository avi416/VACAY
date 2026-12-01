import "server-only";
// The admin mode (baseline FC-01, FC-02): "firebase", "mock" (dev only) or "disabled". Disabled fails closed: the
// admin host answers 503 (src/proxy.ts) and every action returns `unavailable`. There is no fallback to the mock.
// The env-only decision lives in ./env so src/proxy.ts can use it without "server-only".
import { envAdminMode, type AdminMode } from "./env";

export { adminAvailable, firebaseConfigured, mockSecret, type AdminMode } from "./env";

/**
 * The server-side Firebase Auth adapter, implemented in E4-06 (src/lib/firebase/auth.ts) with firebase-admin and
 * registered through setFirebaseAdminAuth(). No SDK here.
 */
export interface FirebaseAdminAuth {
  /**
   * P-D9: Identity Toolkit signInWithIdp with a checked Google id_token, verifyIdToken, claims.admin === true,
   * auth_time < 5 min, createSessionCookie(8h). null: not an admin; throws: Firebase could not answer.
   */
  signInWithGoogle(googleIdToken: string, requestUri: string): Promise<{ sessionCookie: string } | null>;
  /** verifySessionCookie(cookie, true) (revocation checked) and claims.admin === true. null: rejected; throws: Firebase could not answer. */
  verifySession(sessionCookie: string): Promise<{ uid: string } | null>;
  /** revokeRefreshTokens(uid). */
  revoke(uid: string): Promise<void>;
}

let firebaseAuth: FirebaseAdminAuth | null = null;
export function setFirebaseAdminAuth(provider: FirebaseAdminAuth | null): void {
  firebaseAuth = provider;
}
export const getFirebaseAdminAuth = (): FirebaseAdminAuth | null => firebaseAuth;

/** The env decision; Firebase mode also needs the registered adapter unless `requireAdapter: false`. */
export function adminMode({ requireAdapter = true } = {}): AdminMode {
  return envAdminMode(!requireAdapter || firebaseAuth !== null);
}
