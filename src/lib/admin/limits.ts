import "server-only";
// Rate limits for the admin (architecture-E4 §6, baseline SES-09).
// shortcut: in-memory counters count per server instance and reset on a cold start, so on serverless they only cut
// noise; Firebase Auth and Google have their own limits. Upgrade to the host's firewall rate limit or a shared store if
// the logs show sustained abuse or the admin gets more than one user.
// E4-R2 AppSec#2: no instance-wide lockout (anyone could lock the owner out). Per IP: a hard block.
// P-D9 (2026-12-01): sign-in is Google only, so there is no account to back off before authentication; the per-account
// backoff of the password flow was removed with it.

export const LOGIN_WINDOW_MS = 15 * 60 * 1000;
export const LOGIN_FAILURES_PER_IP = 5;
export const WRITE_WINDOW_MS = 60 * 60 * 1000;
export const WRITES_PER_UID = 60;

const failures = new Map<string, number[]>();
const writes = new Map<string, number[]>();

/** Drops expired timestamps (and empty keys) so the maps stay small. */
function prune(map: Map<string, number[]>, windowMs: number, now: number) {
  for (const [key, times] of map) {
    const recent = times.filter((time) => now - time < windowMs);
    if (recent.length) map.set(key, recent); else map.delete(key);
  }
}

/** Checked before any sign-in work: true when this IP used up its failures. */
export function loginBlocked(ip: string, now = Date.now()): boolean {
  prune(failures, LOGIN_WINDOW_MS, now);
  return (failures.get(ip)?.length ?? 0) >= LOGIN_FAILURES_PER_IP;
}

export function recordLoginFailure(ip: string, now = Date.now()): void {
  failures.set(ip, [...(failures.get(ip) ?? []), now]);
}

/** Counts one write (save, publish, discard or upload) for the uid; false when the hourly budget is used up. */
export function takeWrite(uid: string, now = Date.now()): boolean {
  prune(writes, WRITE_WINDOW_MS, now);
  const used = writes.get(uid) ?? [];
  if (used.length >= WRITES_PER_UID) return false;
  writes.set(uid, [...used, now]);
  return true;
}

/** For tests only: a clean instance. */
export function resetLimits(): void {
  failures.clear();
  writes.clear();
}
