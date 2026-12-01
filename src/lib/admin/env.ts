// The admin mode decided from the environment alone (baseline FC-01, FC-02). No "server-only" and no SDK, so
// src/proxy.ts can import it; src/lib/admin/mode.ts adds the Firebase adapter check on top.
export const MIN_SECRET_BYTES = 32;

export type AdminMode = "firebase" | "mock" | "disabled";

/** Firebase is "configured" with a project, a web API key and service credentials, or the Auth emulator in development. */
export function firebaseConfigured(): boolean {
  const env = process.env;
  if (!env.FIREBASE_PROJECT_ID || !env.FIREBASE_WEB_API_KEY) return false;
  if (env.FIREBASE_CLIENT_EMAIL && env.FIREBASE_PRIVATE_KEY) return true;
  return process.env.NODE_ENV === "development" && Boolean(env.FIREBASE_AUTH_EMULATOR_HOST);
}

export function mockSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET ?? "";
  if (Buffer.byteLength(secret) < MIN_SECRET_BYTES) throw new Error(`ADMIN_SESSION_SECRET must be at least ${MIN_SECRET_BYTES} bytes`);
  return secret;
}

/**
 * The dev mock needs all three: NODE_ENV=development, ADMIN_AUTH_MOCK=1, VERCEL unset. ADMIN_AUTH_MOCK set in any
 * other state throws (FC-02). The literal NODE_ENV check lets the production bundle drop the mock branch.
 * `hasAdapter` is true for the proxy, which runs before the Firebase adapter registers itself.
 */
export function envAdminMode(hasAdapter = true): AdminMode {
  if (process.env.ADMIN_AUTH_MOCK) {
    if (process.env.NODE_ENV === "development" && process.env.ADMIN_AUTH_MOCK === "1" && process.env.VERCEL === undefined) {
      mockSecret();
      return "mock";
    }
    throw new Error("ADMIN_AUTH_MOCK is allowed only with NODE_ENV=development, the value 1 and VERCEL unset");
  }
  return firebaseConfigured() && hasAdapter ? "firebase" : "disabled";
}

/**
 * FC-03, called by next.config.ts: the dev admin mock never reaches a production build or server, and neither do the
 * emulators (firebase-admin skips token signature checks against an emulator).
 */
export function assertNoDevOnlyFlagsInProduction(): void {
  if (process.env.NODE_ENV !== "production") return;
  const mockFlag = ["ADMIN_AUTH_MOCK", "ADMIN_DEV_MOCK"].find((name) => process.env[name]);
  if (mockFlag) throw new Error(`${mockFlag} is set in a production build. The admin mock is for local development only.`);
  const emulatorFlag = ["FIRESTORE_EMULATOR_HOST", "FIREBASE_AUTH_EMULATOR_HOST", "FIREBASE_STORAGE_EMULATOR_HOST"].find((name) => process.env[name]);
  if (emulatorFlag) throw new Error(`${emulatorFlag} is set in a production build. The Firebase emulators are for local development only.`);
}

/** For the proxy: a misconfigured mock flag counts as disabled (503), never as mock. */
export function adminAvailable(): boolean {
  try {
    return envAdminMode(true) !== "disabled";
  } catch {
    return false;
  }
}
