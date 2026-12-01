import "server-only";
// Request checks for the admin actions (architecture-E4 §6, baseline SES-05, HOST-03).
export type HeaderReader = { get(name: string): string | null };

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1"]);
const firstHost = (headers: HeaderReader) =>
  (headers.get("x-forwarded-host") ?? headers.get("host") ?? "").split(",")[0].trim().toLowerCase();

/**
 * Our own CSRF check on top of Next's (which lets a request without Origin through). Origin is required.
 * Production: Origin must equal `https://${ADMIN_HOST}` exactly; no ADMIN_HOST means no write passes. Server Action
 * ids work on every host of the deployment, so the Host header is never trusted there.
 * Development: `http(s)://${ADMIN_HOST}`, or the Origin host must equal the Host header (with ADMIN_HOST set: only
 * localhost / 127.0.0.1).
 * Sec-Fetch-Site, when sent, must be `same-origin`. No allowedOrigins.
 */
export function isSameOrigin(headers: HeaderReader): boolean {
  const origin = headers.get("origin")?.trim().toLowerCase();
  if (!origin) return false;
  const site = headers.get("sec-fetch-site");
  if (site !== null && site !== "same-origin") return false;
  const adminHost = process.env.ADMIN_HOST?.trim().toLowerCase();
  if (process.env.NODE_ENV === "production") return Boolean(adminHost) && origin === `https://${adminHost}`;
  if (adminHost && (origin === `https://${adminHost}` || origin === `http://${adminHost}`)) return true;
  try {
    const url = new URL(origin);
    const host = firstHost(headers);
    // With ADMIN_HOST set, the dev admin at localhost:3000/admin still logs in: same host, local names only.
    if (adminHost && !LOCAL_HOSTS.has(url.hostname)) return false;
    return (url.protocol === "https:" || url.protocol === "http:") && Boolean(host) && url.host === host;
  } catch {
    return false;
  }
}

/** The first x-forwarded-for address, for the login counter only; never logged. */
export function clientIp(headers: HeaderReader): string {
  return (headers.get("x-forwarded-for") ?? "").split(",")[0].trim().slice(0, 64) || "unknown";
}
