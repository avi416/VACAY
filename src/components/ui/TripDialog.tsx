"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { ExternalLink, whatsappRequestHref } from "@/components/sections/TripCard";
import { useWhatsapp } from "@/components/sections/WhatsappSettings";
import type { WhatsappSettings } from "@/content/site";
import { dialogCopy } from "@/content/shared";
import { buttonClass } from "./Button";
import styles from "./trip-dialog.module.css";

/** mobile-v4-spec §2 (owner: in every dialog): the WhatsApp button at the bottom, about the dialog's name. */
export const dialogCta = (name: string, wa?: WhatsappSettings) => ({ href: whatsappRequestHref("נושא", name, wa), label: `דברו איתנו על ${name}` });

type Props = {
  open: boolean;
  onClose: () => void;
  /** `id` of the dialog heading (h3) inside `children`. */
  labelledBy: string;
  /** The dialog's name in the sticky bar (design-spec v2.2 M7). */
  name?: string;
  /** The bottom bar's button, in place of the WhatsApp one: an internal link (the home service windows lead to /contact). */
  action?: { label: string; href: string };
  children: ReactNode;
};

/** A click closes the dialog only when it both started and ended on the backdrop (not a text selection dragged out). */
export function isBackdropClick(downTarget: EventTarget | null, upTarget: EventTarget | null, dialog: EventTarget | null): boolean {
  return dialog !== null && downTarget === dialog && upTarget === dialog;
}

/** Initial focus on the dialog heading (tabindex -1), so a screen reader announces the dialog name. */
function focusHeading(dialog: HTMLDialogElement, id: string): void {
  const heading = dialog.ownerDocument.getElementById(id);
  if (!heading || !dialog.contains(heading)) return;
  heading.setAttribute("tabindex", "-1");
  heading.focus();
}

/**
 * Native modal `<dialog>` (showModal: focus trap, inert background, Escape).
 * The ordering-menu delivery-picker Sheet: a bottom sheet at every width, a fixed header bar, an inner scroll region and a
 * fixed action bar. Adds backdrop click, scroll lock and focus return to the opener; the content stays mounted until
 * the exit transition ends.
 */
export function TripDialog({ open, onClose, labelledBy, name, action, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const downTarget = useRef<EventTarget | null>(null);
  const wa = useWhatsapp();

  const opener = useRef<HTMLElement | null>(null);
  // Stays true while the dialog fades out, so the exit transition shows the content, not an empty box.
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);

  // A11Y-7 F8: remember the control that opens the dialog from the click itself (capture phase, before React handles it);
  // Safari leaves focus on <body> after a mouse click, so document.activeElement is not the opener there.
  useEffect(() => {
    if (open) return;
    const remember = (event: Event) => {
      const target = event.target as HTMLElement | null;
      opener.current = typeof target?.closest === "function" ? target.closest<HTMLElement>("button, a") : null;
    };
    document.addEventListener("click", remember, true);
    return () => document.removeEventListener("click", remember, true);
  }, [open]);

  useEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    const returnTo = opener.current ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = "hidden";
    if (!dialog.open) dialog.showModal();
    focusHeading(dialog, labelledBy); // A11Y-7 F9: the name is announced first, not an unnamed scroll box
    return () => {
      root.style.overflow = previousOverflow;
      if (dialog.open) dialog.close();
      returnTo?.focus();
      // getAnimations flushes style, so the exit transition exists here; none (reduced motion, jsdom) unmounts now.
      const exits = dialog.getAnimations?.() ?? [];
      const unmount = () => { if (!dialog.open) setMounted(false); };
      if (exits.length === 0) unmount();
      else void Promise.allSettled(exits.map((animation) => animation.finished)).then(unmount);
    };
  }, [open, labelledBy]);

  // A11Y-7 F9: if the focused heading is replaced (loading title -> loaded title), focus the new one.
  useEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog || dialog.contains(document.activeElement)) return;
    focusHeading(dialog, labelledBy);
  });

  // A programmatic close (parent sets open=false) fires a native `close` after the re-render: skip it, so onClose runs once.
  function requestClose() {
    if (open) onClose();
  }

  const cta = name ? dialogCta(name, wa) : null;

  function handleClick(event: MouseEvent<HTMLDialogElement>) {
    if (isBackdropClick(downTarget.current, event.target, event.currentTarget)) requestClose();
  }

  return (
    // Escape is the keyboard equivalent of the backdrop click (native `cancel` -> `close`).
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- backdrop click; Escape is the keyboard path
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-labelledby={labelledBy}
      onClose={requestClose}
      onPointerDown={(event) => { downTarget.current = event.target; }}
      onClick={handleClick}
    >
        <div className={styles.bar}>
          {/* A visual label only: the h3 below names the dialog, so screen readers skip this copy (DF3c-L1). */}
          <p className={styles.name} aria-hidden="true">{mounted ? name : null}</p>
          <button type="button" className={buttonClass("ghost", styles.close, "iconOnly")} aria-label={dialogCopy.close} onClick={requestClose}>
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className={styles.icon}>
              <path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      <div className={styles.body} data-dialog-scroll>{mounted ? children : null}</div>
      {mounted && action ? (
        <div className={styles.cta}>
          <Link href={action.href} className={buttonClass("primary", styles.ctaLink)}>{action.label}</Link>
        </div>
      ) : mounted && cta ? (
        <div className={styles.cta}>
          <ExternalLink href={cta.href} className={buttonClass("primary", styles.ctaLink)}>{cta.label}</ExternalLink>
        </div>
      ) : null}
    </dialog>
  );
}
