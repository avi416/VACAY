// The one CSP for every host (baseline §4.1). HDR-A2 amendment 2026-11-30: the admin host uses it too, no nonce
// (a nonce forces dynamic admin pages and empty prerendered shells). Compensating control: tests/admin-sinks.test.mjs.

/** Uploaded images are served from Firebase Storage only with the Firebase content provider. */
export const storageImgSrc = (): string =>
  process.env.CONTENT_PROVIDER === "firebase" ? " https://firebasestorage.googleapis.com" : "";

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
    "media-src 'self'", "manifest-src 'self'", "worker-src 'self'",
    "frame-src 'none'",
    "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'",
    ...(production ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
}
