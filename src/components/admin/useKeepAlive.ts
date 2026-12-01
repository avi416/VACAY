// E4-R4 N1: the server ends the session after 30 idle minutes (session.ts), and only actions refresh it. Typing calls
// keepAlive at most every 5 minutes; nothing calls it on a timer, so an unattended screen still expires. From 25
// minutes after the last known refresh the screen shows a warning. Edits cut off by an expired session are kept in
// sessionStorage per key until a save or a discard, and come back after the next login.
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { CONTENT_KEYS, type ContentKey, type ContentMap } from "@/lib/content/types";
import type { Result } from "./contract";

export const PING_MS = 5 * 60 * 1000;
export const WARN_MS = 25 * 60 * 1000;
const CHECK_MS = 30 * 1000;
const ACTIVITY = ["input", "keydown", "pointerdown"] as const;

/** `isWarning`: 25 minutes since the last refresh. `stay`: refresh now ("המשך עבודה"). */
export function useKeepAlive(root: RefObject<HTMLElement | null>, keepAlive: () => Promise<Result>, onExpired: () => void) {
  const [isWarning, setWarning] = useState(false);
  const pinged = useRef(0); // the last call; 0 = none yet, so the first edit refreshes at once
  const stamped = useRef(0); // the last known refresh on the server: mount (the page was just loaded), or a successful call
  const expired = useRef(onExpired);
  useEffect(() => { expired.current = onExpired; });

  const ping = useCallback(() => {
    pinged.current = Date.now();
    keepAlive().then((result) => {
      if (result.ok) { stamped.current = Date.now(); setWarning(false); }
      else if (result.error === "unauthorized") expired.current();
    }, () => {}); // offline: the next edit after the throttle tries again
  }, [keepAlive]);

  useEffect(() => {
    stamped.current = Date.now();
    const element = root.current;
    const onActivity = () => { if (Date.now() - pinged.current >= PING_MS) ping(); };
    for (const type of ACTIVITY) element?.addEventListener(type, onActivity, true);
    const timer = setInterval(() => setWarning(Date.now() - stamped.current >= WARN_MS), CHECK_MS);
    return () => {
      for (const type of ACTIVITY) element?.removeEventListener(type, onActivity, true);
      clearInterval(timer);
    };
  }, [root, ping]);

  return { isWarning, stay: ping };
}

const STASH = "vacay-admin-unsaved:";
// Storage may be off or full: the stash is a best effort on top of the beforeunload warning, never a blocker.
const storage = () => { try { return window.sessionStorage; } catch { return null; } };

export function stashEdits(data: ContentMap, keys: readonly ContentKey[]) {
  try { for (const key of keys) storage()?.setItem(STASH + key, JSON.stringify(data[key])); } catch { /* best effort */ }
}

export function clearStash(keys: readonly ContentKey[]) {
  for (const key of keys) storage()?.removeItem(STASH + key);
}

/** The stashed edits by key; an unreadable entry is dropped. */
export function readStash(): Partial<ContentMap> {
  const found: Partial<Record<ContentKey, unknown>> = {};
  for (const key of CONTENT_KEYS) {
    const text = storage()?.getItem(STASH + key);
    if (!text) continue;
    try { found[key] = JSON.parse(text); } catch { storage()?.removeItem(STASH + key); }
  }
  return found as Partial<ContentMap>;
}
