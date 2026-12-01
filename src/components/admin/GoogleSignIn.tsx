"use client";
// P-D9: the one production sign-in, "כניסה עם Google". A plain link to the server flow (src/lib/admin/google.ts) that
// opens in a centred popup; when the popup is blocked or JS is off, the same link signs in on the full page.
// Success is ONLY a signal from the popup's result page (public/admin/login/done.js): a BroadcastChannel message, or a
// localStorage "storage" event as fallback. BroadcastChannel reaches every same-origin page even when COOP severs the
// opener link. `popup.closed` is never read for errors: Google's pages set COOP, so it can turn true at once while the
// user is still signing in. When this page gets focus back, one same-origin check of /admin/login/status (204 / 401,
// never a redirect) covers a missed message.
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { buttonClass } from "@/components/ui/Button";
import { AUTH_CHANNEL, GOOGLE_ERROR_TEXT, isGoogleError, SIGNED_IN, type GoogleError } from "@/lib/admin/google-errors";

const START = "/admin/login/google";
const STATUS = "/admin/login/status";
const POPUP = { width: 500, height: 600 };
const WAIT_LIMIT_MS = 2 * 60 * 1000;
const WAITING_TEXT = "ממתינים לסיום הכניסה בחלון של Google…";
const TIMEOUT_TEXT = "הכניסה לא הסתיימה.";

const noSubscribe = () => () => {};
/** `?error=<code>` after a full-page sign-in; only an allowlisted code, never the query text itself. */
function useUrlError(): GoogleError | null {
  const code = useSyncExternalStore(noSubscribe, () => new URLSearchParams(window.location.search).get("error"), () => null);
  return isGoogleError(code) ? code : null;
}

function GoogleMark() {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 48 48" width="20" height="20">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

const replaceLocation = (url: string) => window.location.replace(url);

/** `navigate` is for tests only (JSDOM cannot stub location.replace). */
export function GoogleSignIn({ navigate = replaceLocation }: { navigate?: (url: string) => void }) {
  const urlError = useUrlError();
  const [phase, setPhase] = useState<"idle" | "waiting" | "timeout">("idle");
  const [error, setError] = useState<GoogleError | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const waiting = useRef(false);

  const stop = useCallback(() => {
    waiting.current = false;
    window.clearTimeout(timer.current);
  }, []);

  useEffect(() => {
    const signedIn = () => {
      stop();
      navigate("/admin");
    };
    const handle = (message: unknown) => {
      if (message === SIGNED_IN) return signedIn();
      const code = typeof message === "string" && message.startsWith("error:") ? message.slice(6) : null;
      if (isGoogleError(code)) {
        stop();
        setPhase("idle");
        setError(code);
      }
    };
    let channel: BroadcastChannel | null = null;
    try {
      channel = new BroadcastChannel(AUTH_CHANNEL);
      channel.onmessage = (event) => handle(event.data);
    } catch {
      channel = null; // no BroadcastChannel: the storage event and the focus check still answer
    }
    const onStorage = (event: StorageEvent) => {
      if (event.key === AUTH_CHANNEL && event.newValue) handle(event.newValue.split("|")[0]);
    };
    // Back on this page while a sign-in may have finished: ask the server once (a missed message).
    const onReturn = () => {
      if (!waiting.current || document.visibilityState === "hidden") return;
      fetch(STATUS, { cache: "no-store", credentials: "same-origin" })
        .then((response) => { if (response.status === 204 && waiting.current) signedIn(); })
        .catch(() => {}); // offline: the next focus or the signal tries again
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", onReturn);
    document.addEventListener("visibilitychange", onReturn);
    return () => {
      channel?.close();
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", onReturn);
      document.removeEventListener("visibilitychange", onReturn);
      stop();
    };
  }, [navigate, stop]);

  // Opening the sign-in window is an action, so it is a <button>; a blocked popup falls back to the same page.
  const open = () => {
    const left = window.screenX + Math.max(0, (window.outerWidth - POPUP.width) / 2);
    const top = window.screenY + Math.max(0, (window.outerHeight - POPUP.height) / 2);
    // No "noopener". Blocked -> null -> this page goes to Google itself.
    const popup = window.open(START, "vacay-google-signin", `popup,width=${POPUP.width},height=${POPUP.height},left=${left},top=${top}`);
    if (!popup) {
      window.location.assign(new URL(START, window.location.origin).href);
      return;
    }
    popup.focus();
    stop();
    waiting.current = true;
    setError(null);
    setPhase("waiting");
    timer.current = window.setTimeout(() => {
      waiting.current = false;
      setPhase("timeout");
    }, WAIT_LIMIT_MS);
  };

  const shown = error ?? (phase === "idle" ? urlError : null);
  const alert = phase === "timeout" ? TIMEOUT_TEXT : shown ? GOOGLE_ERROR_TEXT[shown] : null;

  return (
    <div className="flex flex-col gap-s">
      <p role="alert" className="text-body font-bold text-danger">{alert}</p>
      <button type="button" onClick={open} className={buttonClass("primary", "w-full gap-xs", "compact")}>
        <GoogleMark />
        כניסה עם Google
      </button>
      {/* Without JavaScript the same flow runs in this page. */}
      <noscript><a href={START} className="text-body text-mist underline">כניסה עם Google</a></noscript>
      <p role="status" className="text-body text-mist">{phase === "waiting" ? WAITING_TEXT : null}</p>
      {phase === "waiting" && <a href={START} className="text-body text-mist underline">החלון לא נפתח? כניסה באותו עמוד</a>}
      {phase === "timeout" && (
        <button type="button" onClick={open} className={buttonClass("outline", "w-full", "compact")}>ניסיון חוזר</button>
      )}
    </div>
  );
}
