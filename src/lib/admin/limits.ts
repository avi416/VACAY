import "server-only";
// Rate limits for the admin (architecture-E4 §6, baseline SES-09).
// shortcut: in-memory counters count per server instance and reset on a cold start, so on serverless they only cut
// noise; Firebase Auth has its own limits. Upgrade to the host's firewall rate limit or a shared store if the logs
// show sustained guessing or the admin gets more than one user.
// E4-R2 AppSec#2: no instance-wide lockout (anyone could lock the owner out). Per IP: a hard block. Per account: a
// short exponential backoff, capped, so a guesser rotating IPs is slowed but the owner waits seconds, never minutes.
import { createHash } from "node:crypto";

export const LOGIN_WINDOW_MS = 15 * 60 * 1000;
export const LOGIN_FAILURES_PER_IP = 5;
/** Failures per account before the backoff starts; then 1 s, 2 s, 4 s … up to the cap after the last failure. */
export const ACCOUNT_FREE_FAILURES = 3;
export const ACCOUNT_BACKOFF_CAP_MS = 30_000;
export const WRITE_WINDOW_MS = 60 * 60 * 1000;
export const WRITES_PER_UID = 60;

const failures = new Map<string, number[]>();
const accountFailures = new Map<string, number[]>();
const writes = new Map<string, number[]>();

/** Drops expired timestamps (and empty keys) so the maps stay small. */
function prune(map: Map<string, number[]>, windowMs: number, now: number) {
  for (const [key, times] of map) {
    const recent = times.filter((time) => now - time < windowMs);
    if (recent.length) map.set(key, recent); else map.delete(key);
  }
}

/** The account key is a hash: the email itself is never kept in memory or logged. */
const accountKey = (account: unknown): string | null =>
  typeof account === "string" && account.trim() ? createHash("sha256").update(account.trim().toLowerCase()).digest("hex") : null;

export function accountBackoffMs(failureCount: number): number {
  return failureCount < ACCOUNT_FREE_FAILURES ? 0 : Math.min(1000 * 2 ** (failureCount - ACCOUNT_FREE_FAILURES), ACCOUNT_BACKOFF_CAP_MS);
}

/** Checked before any credential check: true when this IP used up its failures or the account is in its backoff. */
export function loginBlocked(ip: string, account?: unknown, now = Date.now()): boolean {
  prune(failures, LOGIN_WINDOW_MS, now);
  prune(accountFailures, LOGIN_WINDOW_MS, now);
  if ((failures.get(ip)?.length ?? 0) >= LOGIN_FAILURES_PER_IP) return true;
  const key = accountKey(account);
  const times = key ? accountFailures.get(key) : undefined;
  return !!times && now - times[times.length - 1] < accountBackoffMs(times.length);
}

export function recordLoginFailure(ip: string, account?: unknown, now = Date.now()): void {
  failures.set(ip, [...(failures.get(ip) ?? []), now]);
  const key = accountKey(account);
  if (key) accountFailures.set(key, [...(accountFailures.get(key) ?? []), now]);
}

/** A successful sign-in clears the account's backoff (the per-IP count stays). */
export function recordLoginSuccess(account?: unknown): void {
  const key = accountKey(account);
  if (key) accountFailures.delete(key);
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
  accountFailures.clear();
  writes.clear();
}
