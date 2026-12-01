import "server-only";
// The firebase-admin app, initialized lazily and only when the server is configured (architecture-E4 §6, §9).
// Not configured -> null, and the admin stays `not_configured`. The SDK is loaded with import() so an unconfigured
// server never loads it. Key material is never logged.
import type { App } from "firebase-admin/app";
import type { Auth } from "firebase-admin/auth";
import { firebaseConfigured } from "@/lib/admin/auth";

const APP_NAME = "vacay-admin";

/**
 * Credentials when all three service values are set; otherwise the Auth emulator (development only, see
 * firebaseConfigured). An emulator host in production is refused: the SDK would then skip token signature checks.
 */
export function firebaseAdminReady(): boolean {
  if (!firebaseConfigured()) return false;
  return !(process.env.NODE_ENV !== "development" && process.env.FIREBASE_AUTH_EMULATOR_HOST);
}

let appPromise: Promise<App> | null = null;

async function createApp(): Promise<App> {
  const { cert, getApps, initializeApp } = await import("firebase-admin/app");
  const existing = getApps().find((app) => app.name === APP_NAME);
  if (existing) return existing;
  const { FIREBASE_PROJECT_ID: projectId, FIREBASE_CLIENT_EMAIL: clientEmail, FIREBASE_PRIVATE_KEY: key } = process.env;
  // Vercel and .env files hold the PEM on one line with literal "\n".
  const credential = clientEmail && key ? cert({ projectId, clientEmail, privateKey: key.replace(/\\n/g, "\n") }) : undefined;
  return initializeApp(credential ? { credential, projectId } : { projectId }, APP_NAME);
}

export async function getFirebaseAdminApp(): Promise<App | null> {
  if (!firebaseAdminReady()) return null;
  appPromise ??= createApp().catch((error: unknown) => {
    appPromise = null;
    throw error;
  });
  return appPromise;
}

export async function getFirebaseAdminAuth(): Promise<Auth | null> {
  const app = await getFirebaseAdminApp();
  if (!app) return null;
  const { getAuth } = await import("firebase-admin/auth");
  return getAuth(app);
}
