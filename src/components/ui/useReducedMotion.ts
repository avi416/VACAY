"use client";

import { useSyncExternalStore } from "react";

/** True when the visitor asked for less motion, in the system settings or in the site's accessibility menu. */
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "reduce";

function onMotionChange(callback: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", callback);
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });
  return () => { query.removeEventListener("change", callback); observer.disconnect(); };
}

export function useReducedMotion() {
  return useSyncExternalStore(onMotionChange, reducedMotion, () => false);
}
