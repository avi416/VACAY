import "server-only";
import { cert, getApps, initializeApp, type App } from "firebase-admin/app";

/** A setting as pasted into Vercel or .env.local: spaces and surrounding quotes are dropped. */
const setting = (value: string | undefined) => (value ?? "").trim().replace(/^(["'])([\s\S]*)\1$/, "$2").trim();

/** The private key works with real line breaks or with \n written out, as in the downloaded JSON file. */
const privateKey = () => setting(process.env.FIREBASE_PRIVATE_KEY).replace(/\\n/g, "\n");

export function adminApp(): App {
  const existing = getApps()[0];
  if (existing) return existing;
  const projectId = setting(process.env.FIREBASE_PROJECT_ID);
  return initializeApp({
    credential: cert({ projectId, clientEmail: setting(process.env.FIREBASE_CLIENT_EMAIL), privateKey: privateKey() }),
    storageBucket: setting(process.env.FIREBASE_STORAGE_BUCKET) || `${projectId}.firebasestorage.app`,
  });
}
