// Host names come from the environment; the placeholders are reserved example domains (RFC 2606), never real ones.
const HOST_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;

function hostFromEnv(name: string, fallback: string): string {
  const value = process.env[name]?.trim().toLowerCase();
  if (!value) return fallback;
  if (!HOST_PATTERN.test(value)) throw new Error(`${name} must be a bare host name (no scheme, port or path)`);
  return value;
}

export const SITE_HOST = hostFromEnv("SITE_HOST", "example.com");
export const ADMIN_HOST = hostFromEnv("ADMIN_HOST", "admin.example.com");

/** Lower-cased host without the port; "" when the header is missing. */
export function hostname(hostHeader: string | null | undefined): string {
  return (hostHeader ?? "").trim().toLowerCase().replace(/:\d+$/, "");
}

export type HostKind = "admin" | "local" | "public";

/** "local" only outside production: the dev admin at localhost:3000/admin. */
export function hostKind(hostHeader: string | null | undefined, production = process.env.NODE_ENV === "production"): HostKind {
  const name = hostname(hostHeader);
  if (name === ADMIN_HOST) return "admin";
  if (!production && (name === "localhost" || name === "127.0.0.1")) return "local";
  return "public";
}

/** For `has: [{ type: "host", value }]` in next.config, which treats the value as a regex. */
export const ADMIN_HOST_PATTERN = ADMIN_HOST.replaceAll(".", "\\.");
