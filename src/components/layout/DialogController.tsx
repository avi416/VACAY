"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** The content window named in the address (#name), if the page has one. */
function windowFor(hash: string): HTMLDialogElement | null {
  if (!hash || hash === "#") return null;
  let id = hash.slice(1);
  try { id = decodeURIComponent(id); } catch { /* Not encoded: use as given. */ }
  const element = document.getElementById(id);
  return element instanceof HTMLDialogElement && element.hasAttribute("data-window") ? element : null;
}

/**
 * Opens and closes the content windows (CategoryDialogs). A link to #name opens that window, also from another page
 * (/vacations#אירופה). Closing it with the buttons, Escape, a click outside it or the phone's Back button clears the address
 * and returns focus to the card that opened it.
 */
export function DialogController() {
  const pathname = usePathname();

  useEffect(() => {
    let opener: HTMLElement | null = null;

    const sync = () => {
      const wanted = windowFor(window.location.hash);
      document.querySelectorAll<HTMLDialogElement>("dialog[data-window][open]").forEach((open) => { if (open !== wanted) open.close(); });
      if (!wanted || wanted.open) return;
      opener = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null;
      wanted.showModal();
      wanted.querySelector(".cd-body")?.scrollTo(0, 0);
      wanted.querySelector<HTMLElement>(".cd-heading")?.focus({ preventScroll: true });
    };

    const onClick = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;
      const closer = target.closest("[data-window-close]");
      if (closer) { closer.closest("dialog")?.close(); return; }
      // A click on the dimmed backdrop lands on the dialog itself, outside its box.
      if (target instanceof HTMLDialogElement && target.hasAttribute("data-window") && target.open) {
        const box = target.getBoundingClientRect();
        if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) target.close();
      }
    };

    const onClose = (event: Event) => {
      const dialog = event.target;
      if (!(dialog instanceof HTMLDialogElement) || !dialog.hasAttribute("data-window")) return;
      if (windowFor(window.location.hash) === dialog) window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
      if (opener?.isConnected) opener.focus({ preventScroll: true });
      opener = null;
    };

    window.addEventListener("hashchange", sync);
    document.addEventListener("click", onClick);
    // "close" does not bubble; listen while it travels down.
    document.addEventListener("close", onClose, true);
    const first = window.setTimeout(sync, 60);
    return () => {
      window.clearTimeout(first);
      window.removeEventListener("hashchange", sync);
      document.removeEventListener("click", onClick);
      document.removeEventListener("close", onClose, true);
    };
  }, [pathname]);

  return null;
}
