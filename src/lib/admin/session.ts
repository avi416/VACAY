import "server-only";
// The admin session cookie (architecture-E4 §6, baseline SES-03). In Firebase mode its value is the Firebase session
// cookie; in the dev mock it is our own HMAC value: v1.<exp>.<uid>.<hmac>, exp in unix seconds,
// hmac = HMAC-SHA256(ADMIN_SESSION_SECRET, "v1.<exp>.<uid>"). No personal data.
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

// Checked 2026-11-30 in headless Chrome on http://localhost: a `__Host-` cookie with Secure is stored and sent back,
// so dev uses the same name and flags as production (Safari and Firefox on localhost not checked).
export const SESSION_COOKIE = "__Host-vacay_admin";
/** The absolute limit (SES-04): the Firebase session cookie and the mock value expire after 8 hours. */
export const SESSION_SECONDS = 8 * 60 * 60;
/** The idle limit (SES-04, E4-R2): 30 minutes without an authenticated action. */
export const IDLE_SECONDS = 30 * 60;
/** `__Host-` rules: Secure, Path=/, no Domain, so the cookie stays on the exact admin host. Max-Age slides with the idle limit. */
export const COOKIE_OPTIONS = { httpOnly: true, secure: true, sameSite: "strict", path: "/", maxAge: IDLE_SECONDS } as const;
/** The Firebase session cookie is a JWT under 4096 bytes (SES-03); anything longer is rejected before parsing. */
export const MAX_COOKIE_LENGTH = 4096;

const UID = /^[\w-]{1,128}$/;
const hmac = (secret: string | Buffer, data: string) => createHmac("sha256", secret).update(data).digest("base64url");
const nowSeconds = () => Math.floor(Date.now() / 1000);

export function createSessionValue(uid: string, secret: string, now = nowSeconds()): string {
  if (!UID.test(uid)) throw new Error("invalid uid");
  const body = `v1.${now + SESSION_SECONDS}.${uid}`;
  return `${body}.${hmac(secret, body)}`;
}

const equal = (a: string, b: string) => {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
};

/** The uid for a mock cookie value, or null: wrong format or version, bad signature, expired or too far ahead. */
export function verifySessionValue(value: unknown, secret: string, now = nowSeconds()): { uid: string } | null {
  if (typeof value !== "string" || value.length > 300) return null;
  const parts = value.split(".");
  if (parts.length !== 4 || parts[0] !== "v1" || !/^\d{1,12}$/.test(parts[1]) || !UID.test(parts[2])) return null;
  const [version, exp, uid, signature] = parts;
  if (!equal(signature, hmac(secret, `${version}.${exp}.${uid}`))) return null;
  const expires = Number(exp);
  if (expires <= now || expires > now + SESSION_SECONDS) return null;
  return { uid };
}

// SES-04 idle limit, server-enforced (E4-R2): the cookie is `a1.<last activity>.<hmac>.<session value>`, signed with a
// key derived from the server secrets, and every authenticated action re-issues it with a fresh stamp; a stamp older
// than 30 minutes is refused by the server whatever the browser keeps. The 8 h limit stays on the inner value.
let processKey: Buffer | undefined;
function activityKey(): Buffer {
  const material = `${process.env.ADMIN_SESSION_SECRET ?? ""}\0${process.env.FIREBASE_PRIVATE_KEY ?? ""}`;
  if (material !== "\0") return createHash("sha256").update(`vacay-admin-activity\0${material}`).digest();
  // Only the dev Auth emulator runs without either secret (firebaseConfigured): a key for this process only.
  return (processKey ??= randomBytes(32));
}

const CLOCK_SKEW_SECONDS = 60;
const STAMPED = /^a1\.(\d{1,12})\.([\w-]{43})\.([\s\S]+)$/;

export function stampSession(inner: string, now = nowSeconds()): string {
  const body = `a1.${now}`;
  return `${body}.${hmac(activityKey(), `${body}.${inner}`)}.${inner}`;
}

/** The inner session value, or null: not stamped, a bad signature, or idle for 30 minutes or more. */
export function unstampSession(value: string, now = nowSeconds()): string | null {
  const match = STAMPED.exec(value);
  if (!match) return null;
  const [, seen, signature, inner] = match;
  if (!equal(signature, hmac(activityKey(), `a1.${seen}.${inner}`))) return null;
  const idle = now - Number(seen);
  return idle >= -CLOCK_SKEW_SECONDS && idle < IDLE_SECONDS ? inner : null;
}
