import type { DialogId } from "@/content/shared";

/** P-D2: the dialog a URL hash names, only when it is one of `known` (an allowlist); anything else is null. */
export function dialogFromHash(hash: string, known: readonly DialogId[]): DialogId | null {
  let id: string;
  try {
    id = decodeURIComponent(hash.startsWith("#") ? hash.slice(1) : hash);
  } catch {
    return null; // malformed percent-encoding
  }
  return known.find((dialog) => dialog === id) ?? null;
}

/** The current URL with `#<id>`, or without a hash (history.replaceState: no new entry, no scroll). */
export function setDialogHash(id: DialogId | null): void {
  const { pathname, search } = window.location;
  try {
    window.history.replaceState(null, "", `${pathname}${search}${id ? `#${id}` : ""}`);
  } catch { /* An opaque origin (about:blank, jsdom) has no URL to update; the dialog still opens and closes. */ }
}
