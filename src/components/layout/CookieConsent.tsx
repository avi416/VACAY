"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { CONSENT_OPEN_EVENT, readConsent, saveConsent, subscribeConsent, type ConsentChoice } from "@/lib/consent";

export function CookieSettingsButton({ label }: { label: string }) {
  return <button type="button" className="inline-block py-1.5 text-navy-800/75 transition-colors hover:text-teal-700" onClick={() => window.dispatchEvent(new Event(CONSENT_OPEN_EVENT))}>{label}</button>;
}

export type CookieTexts = { title: string; text: string; link: string; accept: string; reject: string };

export function CookieConsent({ texts }: { texts: CookieTexts }) {
  const choice = useSyncExternalStore(subscribeConsent, readConsent, () => null);
  const [ready, setReady] = useState(false);
  const [reopened, setReopened] = useState(false);
  const panel = useRef<HTMLElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const visible = ready && (choice === null || reopened);

  useEffect(() => {
    // Show only after the stored preference was checked, so the banner never flashes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReady(true);
    const open = () => { previousFocus.current = document.activeElement as HTMLElement; setReopened(true); };
    window.addEventListener(CONSENT_OPEN_EVENT, open);
    return () => window.removeEventListener(CONSENT_OPEN_EVENT, open);
  }, []);
  useEffect(() => { if (reopened) panel.current?.focus(); }, [reopened]);
  useEffect(() => {
    // Floating buttons read this offset and stay above the banner.
    const node = panel.current;
    if (!visible || !node) return;
    const root = document.documentElement;
    const sync = () => root.style.setProperty("--consent-offset", `${Math.ceil(node.getBoundingClientRect().height)}px`);
    sync();
    const size = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(sync);
    size?.observe(node);
    return () => { size?.disconnect(); root.style.removeProperty("--consent-offset"); };
  }, [visible]);

  function choose(value: ConsentChoice) {
    saveConsent(value);
    setReopened(false);
    previousFocus.current?.focus();
  }

  if (!visible) return null;
  return (
    <section ref={panel} tabIndex={-1} aria-labelledby="cookies-title"
      onKeyDown={(event) => { if (event.key === "Escape" && reopened) { setReopened(false); previousFocus.current?.focus(); } }}
      className="fixed inset-x-0 bottom-0 z-[80] border-t border-teal-400/40 bg-navy-950 text-white shadow-[0_-8px_30px_rgb(0_0_0/0.25)]">
      <div className="shell flex flex-col gap-3 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:flex-row lg:items-center lg:justify-between lg:gap-8">
        <div className="text-sm leading-relaxed text-white/80">
          <h2 id="cookies-title" className="font-sans text-base font-bold text-white">{texts.title}</h2>
          <p className="mt-1">{texts.text} <Link href="/privacy" prefetch={false} className="text-teal-300 underline underline-offset-4">{texts.link}</Link></p>
        </div>
        <div className="grid shrink-0 grid-cols-2 gap-3 sm:flex">
          <button type="button" onClick={() => choose("accepted")} className="btn btn-light !min-h-11 !px-6 !py-2 !text-base">{texts.accept}</button>
          <button type="button" onClick={() => choose("rejected")} className="btn btn-ghost !min-h-11 !px-6 !py-2 !text-base">{texts.reject}</button>
        </div>
      </div>
    </section>
  );
}
