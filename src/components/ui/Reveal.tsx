"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

/**
 * Fades content up when it scrolls into view.
 * Content already on screen at load, or with JavaScript off, stays visible and is never hidden first.
 */
export function Reveal({ children, delay = 0, className, kind }: { children: ReactNode; delay?: number; className?: string; kind?: "wipe" }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const inView = () => node.getBoundingClientRect().top < window.innerHeight * 0.94;
    if (inView()) return;
    node.dataset.reveal = "";
    // Two triggers: the observer, and a plain scroll check in case the observer reports late.
    const observer = typeof IntersectionObserver === "undefined" ? undefined
      : new IntersectionObserver((entries) => { if (entries.some((entry) => entry.isIntersecting)) show(); }, { rootMargin: "0px 0px -6% 0px", threshold: 0 });
    const onScroll = () => { if (inView()) show(); };
    function show() {
      node!.dataset.reveal = "in";
      observer?.disconnect();
      window.removeEventListener("scroll", onScroll);
    }
    observer?.observe(node);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { observer?.disconnect(); window.removeEventListener("scroll", onScroll); };
  }, []);
  return <div ref={ref} data-kind={kind} className={className} style={{ "--reveal-delay": `${delay}ms` } as CSSProperties}>{children}</div>;
}
