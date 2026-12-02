// The one CSP for every host (baseline §4.1). HDR-A2 amendment 2026-11-30: the admin host uses it too, no nonce
// (a nonce forces dynamic admin pages and empty prerendered shells). Compensating control: tests/admin-sinks.test.mjs.

const BUCKET = /^[a-z0-9][a-z0-9._-]{1,220}[a-z0-9]$/;

/**
 * Uploaded images are served from Firebase Storage only with the Firebase content provider, and only from this
 * project's bucket (E9 review: a path source, not the whole Storage host). No valid bucket -> no Storage source.
 */
export const storageImgSrc = (): string => {
  const bucket = process.env.FIREBASE_STORAGE_BUCKET ?? "";
  return process.env.CONTENT_PROVIDER === "firebase" && BUCKET.test(bucket) ? ` https://firebasestorage.googleapis.com/v0/b/${bucket}/o/` : "";
};

export function siteCsp(production = process.env.NODE_ENV === "production"): string {
  return [
    "default-src 'self'",
    // Static/PPR HTML requires inline bootstrap scripts. Do not add unsafe-eval in production.
    `script-src 'self' 'unsafe-inline'${production ? "" : " 'unsafe-eval'"}`,
    "script-src-attr 'none'",
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self'",
    `img-src 'self' data:${storageImgSrc()}`,
    `connect-src 'self'${production ? "" : " ws: wss:"}`,
    // The hero video (cruises page) is served from the same bucket path as the uploaded images, and from nowhere else.
    `media-src 'self'${storageImgSrc()}`, "manifest-src 'self'", "worker-src 'self'",
    "frame-src 'none'",
    "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'",
    ...(production ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
}
