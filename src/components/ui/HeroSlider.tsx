"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import type { ImageRef } from "@/content/shared";
import styles from "./hero-slider.module.css";

import { frameWidth } from "./hero-crop";
import { isPhotoReady, usePageLoaded } from "./usePageLoaded";

export { frameHeight, frameWidth } from "./hero-crop";
/** Time between two automatic slide changes (owner, hero-v3 iteration 2). */
export const SLIDE_INTERVAL_MS = 6000;

/** Where each photo's subject sits (physical: the picture's own geometry). The heading is at the bottom (hero-v4 §5),
    so the subject is kept high. */
const FOCUS: Record<string, string> = {
  "/images/hero/home-paris.webp": "15% 35%", // the tower near the left edge
  "/images/hero/home-greece.webp": "50% 35%",
  "/images/hero/home-cruise.webp": "30% 45%", // the ship's hull and bow
};

/** Index of the slide `step` away from `index`, wrapping around. */
export function stepSlide(index: number, step: number, count: number): number {
  return count > 0 ? (((index + step) % count) + count) % count : 0;
}

/** Reduced motion: the OS setting or the site's own switch (html[data-motion="reduce"]). The server assumes it, so no
    autoplay control is rendered before the client knows. */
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

function PlayPauseIcon({ isPaused }: { isPaused: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className={styles.icon}>
      {isPaused ? <path d="M8 5.5v13l10-6.5z" fill="currentColor" /> : <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" />}
    </svg>
  );
}

type Props = { slides: ImageRef[]; label?: string; dockClassName?: string; toggleClassName?: string; children?: ReactNode };

/** Home hero photo layer (hero-v4): stacked slides that cross-fade automatically every 6s, with one pause/play button
    (WCAG 2.2.2). No autoplay and no button under reduced motion; the change waits while the tab is hidden. The slides
    are semi-decorative, so changes are not announced. `children` (the server-rendered CTA) go into the dock together
    with the button, so the button sits in the hero's bottom cut and not on the photo (hero-v4 §5). */
export function HeroSlider({ slides, label = "תמונות השראה", dockClassName, toggleClassName, children }: Props) {
  const [index, setIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const isReduced = useSyncExternalStore(subscribeMotion, motionReduced, () => true);
  const frame = useRef<HTMLDivElement>(null);
  // The slides behind the first one are kept out of the page (display: none, so the browser does not fetch them) until
  // the page has loaded; with reduced motion they are never shown, so they are never fetched.
  const isDeferred = !usePageLoaded() || isReduced;
  const count = slides.length;
  const isPlaying = count > 1 && !isReduced && !isPaused;

  useEffect(() => {
    if (!isPlaying) return;
    const id = setInterval(() => {
      // Wait one more turn when the next photo has not arrived yet: never fade to an empty frame.
      if (!document.hidden) setIndex((current) => (isPhotoReady(frame.current, stepSlide(current, 1, count)) ? stepSlide(current, 1, count) : current));
    }, SLIDE_INTERVAL_MS);
    return () => clearInterval(id);
  }, [isPlaying, count]);

  if (!count) return null;
  const width = frameWidth(slides);
  const shown = isReduced ? 0 : index;

  const toggle = count > 1 && !isReduced ? (
    <button
      type="button"
      className={toggleClassName ? `${styles.toggle} ${toggleClassName}` : styles.toggle}
      aria-label={isPaused ? "הפעלת החלפת התמונות" : "עצירת החלפת התמונות"}
      onClick={() => setIsPaused((value) => !value)}
    >
      <PlayPauseIcon isPaused={isPaused} />
    </button>
  ) : null;

  return (
    <>
      <section className={styles.slider} style={{ maxInlineSize: width }} aria-roledescription="קרוסלה" aria-label={label}>
        <div ref={frame} className={styles.frame}>
          {slides.map((slide, i) => (
            <div key={slide.src} className={styles.slide} data-active={i === shown} data-deferred={isDeferred && i !== 0 ? "" : undefined} aria-hidden={i !== shown}>
              <Image
                src={slide.src}
                alt={slide.alt}
                width={slide.width}
                height={slide.height}
                sizes={`(min-width: 52em) min(100vw, ${width}px), 100vw`}
                loading={i === 0 ? "eager" : "lazy"}
                fetchPriority={i === 0 ? "high" : undefined}
                className={styles.image}
                style={{ objectPosition: FOCUS[slide.src] }}
              />
            </div>
          ))}
        </div>
      </section>
      <div className={dockClassName}>
        {children}
        {toggleClassName ? null : toggle}
      </div>
      {/* With its own class (home hero v5, owner) the button sits on the photo, outside the dock. */}
      {toggleClassName ? toggle : null}
    </>
  );
}
