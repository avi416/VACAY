"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { buttonClass } from "./Button";

// Copy for the loading and failure states (not in the demo; for content review).
export const dialogDataCopy = {
  loading: "טוענים את התוכן…",
  failed: "לא הצלחנו לטעון את התוכן.",
  retry: "נסו שוב",
} as const;

type Result<T> = { key: string; attempt: number; data?: T; failed?: boolean };
export type DialogData<T> = { status: "idle" | "loading" | "ready" | "error"; data?: T };

/** Pure state derivation: a result counts only for the key and attempt it was loaded for. */
export function dialogDataState<T>(key: string | null, attempt: number, result: Result<T> | null): DialogData<T> {
  if (key === null) return { status: "idle" };
  if (!result || result.key !== key || result.attempt !== attempt) return { status: "loading" };
  return result.failed ? { status: "error" } : { status: "ready", data: result.data };
}

/**
 * Loads dialog data on open (the caller's `loader` wraps `await import()`).
 * `key` is null while closed. `loader` is kept in a ref, so an inline loader does not reload on every render.
 */
export function useDialogData<T>(key: string | null, loader: (key: string) => Promise<T>): DialogData<T> & { retry: () => void } {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result<T> | null>(null);
  const loaderRef = useRef(loader);

  useEffect(() => {
    loaderRef.current = loader;
  });

  useEffect(() => {
    if (key === null) return;
    let live = true;
    loaderRef.current(key).then(
      (data) => { if (live) setResult({ key, attempt, data }); },
      () => { if (live) setResult({ key, attempt, failed: true }); },
    );
    return () => { live = false; };
  }, [key, attempt]);

  return { ...dialogDataState(key, attempt, result), retry: () => setAttempt((n) => n + 1) };
}

type ViewProps<T> = { state: DialogData<T> & { retry: () => void }; children: (data: T) => ReactNode };

/** Loading text, failure message with a retry button, or the loaded content. */
export function DialogDataView<T>({ state, children }: ViewProps<T>) {
  if (state.status === "ready" && state.data !== undefined) return <>{children(state.data)}</>;
  if (state.status === "error") {
    return (
      <div role="alert" className="grid justify-items-start gap-s py-m">
        <p>{dialogDataCopy.failed}</p>
        <button type="button" onClick={state.retry} className={buttonClass("outline", undefined, "compact")}>
          {dialogDataCopy.retry}
        </button>
      </div>
    );
  }
  if (state.status === "loading") return <p role="status" aria-busy="true" className="py-m">{dialogDataCopy.loading}</p>;
  return null;
}
