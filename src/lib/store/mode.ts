import "server-only";

const hasFirebase = Boolean(process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY);

/**
 * firestore: production storage.
 * local: JSON files under .data, only in `next dev` and only when Firebase is not configured.
 * none: production without credentials. The site shows its built-in content and the admin is off.
 */
export const storeMode: "firestore" | "local" | "none" = hasFirebase ? "firestore" : process.env.NODE_ENV === "development" ? "local" : "none";
