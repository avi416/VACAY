"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import slider from "@/components/ui/hero-slider.module.css";
import rotator from "./vacations-hero.module.css";
import styles from "./globe-card.module.css";

/** NASA Visible Earth "Blue Marble" (Land_shallow_topo_2048, Wikimedia Commons), public domain: no credit due. */
export const GLOBE_MAP = "/images/globe-earth.webp";

/** Reduced motion: the OS setting or the site's own switch (html[data-motion="reduce"]), as in HeroSlider. */
function subscribeMotion(onChange: () => void): () => void {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  const observer = new MutationObserver(onChange);
  query.addEventListener("change", onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });
  return () => {
    query.removeEventListener("change", onChange);
    observer.disconnect();
  };
}
const motionReduced = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "reduce";

/** The /destinations hero card (owner 2026-11-30): a decorative CSS globe, an equirectangular Earth map strip (two
    copies) sliding inside a shaded circle, no text and no link. The spin runs on transform only; it stops while the
    card is off screen and for good with the pause button (WCAG 2.2.2). Reduced motion: the CSS keeps it still and there
    is no button; as in HeroSlider the server assumes it, so the button appears once the client knows. */
export function GlobeCard() {
  const ref = useRef<HTMLDivElement>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const isReduced = useSyncExternalStore(subscribeMotion, motionReduced, () => true);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setIsVisible(entry.isIntersecting));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={styles.card} data-globe-card="">
      <div className={styles.globe} aria-hidden="true">
        <div className={styles.strip} data-playing={!isPaused && isVisible} style={{ backgroundImage: `url(${GLOBE_MAP})` }} />
        <div className={styles.shade} />
      </div>
      {isReduced ? null : (
        <button
          type="button"
          className={`${slider.toggle} ${rotator.pause}`}
          aria-label={isPaused ? "הפעלת סיבוב הגלובוס" : "עצירת סיבוב הגלובוס"}
          onClick={() => setIsPaused((value) => !value)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className={slider.icon}>
            {isPaused ? <path d="M8 5.5v13l10-6.5z" fill="currentColor" /> : <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" />}
          </svg>
        </button>
      )}
    </div>
  );
}
