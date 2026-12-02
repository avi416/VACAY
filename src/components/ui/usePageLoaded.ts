"use client";

import { useSyncExternalStore } from "react";

function subscribeLoad(onChange: () => void): () => void {
  window.addEventListener("load", onChange);
  return () => window.removeEventListener("load", onChange);
}
const pageLoaded = () => document.readyState === "complete";

/**
 * True once the page has finished loading (the window "load" event). The rotating photos that are not shown yet wait
 * for it (first-visit performance, 2026-12): on a phone network the five hidden home slides and the hidden ship cards
 * used to download at once and take the bandwidth from the photo the visitor is looking at (the hero photo, 74KB,
 * took 4.1s on slow 4G). The server assumes "not loaded", so the first HTML keeps them out of the way.
 */
export function usePageLoaded(): boolean {
  return useSyncExternalStore(subscribeLoad, pageLoaded, () => false);
}

/** The photo at `index` inside `root` is no longer on its way (a rotation never fades to a photo that is still empty).
 *  A photo that failed is "ready" too: a broken slide must not stop the rotation for good. */
export function isPhotoReady(root: ParentNode | null, index: number): boolean {
  return root?.querySelectorAll("img")[index]?.complete === true;
}
