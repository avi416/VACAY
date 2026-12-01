"use client";

import { useLayoutEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";

const STORAGE_KEY = "vacay-reload-position";

/** New routes start at the top; a reload alone restores the current tab's position. */
export function ScrollPosition() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const lastRoute = useRef<string | null>(null);
  const navigated = useRef(false);
  useLayoutEffect(() => {
    const route = `${pathname}${search ? `?${search}` : ""}`;
    // Strict Mode repeats effect setup on mount; it is still the same initial load.
    if (lastRoute.current !== null && lastRoute.current !== route) navigated.current = true;
    lastRoute.current = route;
    const initial = !navigated.current;
    const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    const reloading = initial && navigation?.type === "reload";
    let target = 0;
    if (reloading) {
      try {
        const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "null");
        if (saved?.route === route && Number.isFinite(saved.y) && saved.y >= 0) target = saved.y;
      } catch { /* Native navigation remains usable without session storage. */ }
    }
    const previousRestoration = history.scrollRestoration;
    history.scrollRestoration = "manual";
    let restoring = true;
    let saveTimer: ReturnType<typeof setTimeout> | undefined;
    const save = () => {
      if (restoring) return;
      try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ route, y: window.scrollY })); } catch { /* Optional storage. */ }
    };
    const position = () => {
      if (!restoring) return;
      // A hash with no element on the page (a dialog id, P-D2) is not an anchor: the page keeps its normal start.
      let anchor: HTMLElement | null = null;
      if (!reloading && window.location.hash) {
        try { anchor = document.getElementById(decodeURIComponent(window.location.hash.slice(1))); } catch { /* Invalid hash. */ }
      }
      if (anchor) anchor.scrollIntoView({ behavior: "instant" });
      else window.scrollTo({ top: target, left: 0, behavior: "instant" });
    };
    const stop = () => { restoring = false; observer?.disconnect(); };
    const key = (event: KeyboardEvent) => { if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " ", "Tab"].includes(event.key)) stop(); };
    const scroll = () => { clearTimeout(saveTimer); saveTimer = setTimeout(save, 150); };
    const hide = () => { stop(); save(); };
    const observer = reloading ? new ResizeObserver(position) : null;
    observer?.observe(document.body);
    position();
    const frame = requestAnimationFrame(() => {
      position();
      if (!initial) document.getElementById("content")?.focus({ preventScroll: true });
      if (!reloading) stop();
    });
    const deadline = setTimeout(stop, 2000);
    if (reloading) void document.fonts.ready.then(position);
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("pagehide", hide);
    window.addEventListener("wheel", stop, { passive: true });
    window.addEventListener("touchstart", stop, { passive: true });
    window.addEventListener("pointerdown", stop, { passive: true });
    window.addEventListener("keydown", key);
    return () => {
      stop(); clearTimeout(deadline); clearTimeout(saveTimer); cancelAnimationFrame(frame);
      window.removeEventListener("scroll", scroll); window.removeEventListener("pagehide", hide);
      window.removeEventListener("wheel", stop); window.removeEventListener("touchstart", stop); window.removeEventListener("keydown", key);
      window.removeEventListener("pointerdown", stop);
      history.scrollRestoration = previousRestoration;
    };
  }, [pathname, search]);
  return null;
}
