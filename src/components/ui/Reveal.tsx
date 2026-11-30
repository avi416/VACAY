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
    if (!node || typeof IntersectionObserver === "undefined") return;
    if (node.getBoundingClientRect().top < window.innerHeight * 0.92) return;
    node.dataset.reveal = "";
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) { node.dataset.reveal = "in"; observer.disconnect(); }
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return <div ref={ref} data-kind={kind} className={className} style={{ "--reveal-delay": `${delay}ms` } as CSSProperties}>{children}</div>;
}
