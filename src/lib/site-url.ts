/** Canonical origin. Unset locally, so no invented domain is ever emitted. */
const raw = (process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "")).trim().replace(/\/+$/, "");
export const siteUrl = /^https?:\/\/[^\s/]+$/.test(raw) ? raw : "";
