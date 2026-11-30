"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

/** A row of cards that scrolls sideways, with arrow buttons and a progress line. Swipe and keyboard scrolling work without the buttons. */
export function Rail({ children, label }: { children: ReactNode; label: string }) {
  const list = useRef<HTMLUListElement>(null);
  const [progress, setProgress] = useState(0);
  const [scrollable, setScrollable] = useState(false);

  useEffect(() => {
    const node = list.current;
    if (!node) return;
    const sync = () => {
      const range = node.scrollWidth - node.clientWidth;
      setScrollable(range > 4);
      // In a right-to-left page scrollLeft runs from 0 down to a negative number.
      setProgress(range > 0 ? Math.min(1, Math.abs(node.scrollLeft) / range) : 0);
    };
    sync();
    node.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    return () => { node.removeEventListener("scroll", sync); window.removeEventListener("resize", sync); };
  }, []);

  const move = (direction: 1 | -1) => {
    const node = list.current;
    if (!node) return;
    const rtl = getComputedStyle(node).direction === "rtl";
    node.scrollBy({ left: direction * (rtl ? -1 : 1) * node.clientWidth * 0.8, behavior: "smooth" });
  };
  const arrow = "grid size-12 place-items-center rounded-full border border-navy-800/40 text-navy-800 transition-colors hover:bg-navy-800 hover:text-white disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-navy-800";

  return (
    <div>
      <ul ref={list} tabIndex={0} aria-label={label} className="no-scrollbar -mx-[var(--gutter)] flex snap-x snap-mandatory gap-5 overflow-x-auto px-[var(--gutter)] pb-2 [scroll-padding-inline:var(--gutter)] outline-offset-4">
        {children}
      </ul>
      {scrollable ? (
        <div className="mt-8 flex items-center gap-6">
          <div className="flex gap-3">
            <button type="button" onClick={() => move(-1)} disabled={progress <= 0.01} aria-label="הקודם" className={arrow}><ArrowRight className="size-5" aria-hidden="true" /></button>
            <button type="button" onClick={() => move(1)} disabled={progress >= 0.99} aria-label="הבא" className={arrow}><ArrowLeft className="size-5" aria-hidden="true" /></button>
          </div>
          <div aria-hidden="true" className="h-px flex-1 bg-navy-800/20"><div className="h-0.5 -translate-y-px bg-navy-800 transition-[width] duration-300" style={{ width: `${Math.max(12, progress * 100)}%` }} /></div>
        </div>
      ) : null}
    </div>
  );
}
