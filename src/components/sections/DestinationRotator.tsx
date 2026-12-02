"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { ImageRef } from "@/content/shared";
import { ButtonArrow } from "@/components/ui/Button";
import { stepSlide } from "@/components/ui/HeroSlider";
import slider from "@/components/ui/hero-slider.module.css";
import { isPhotoReady, usePageLoaded } from "@/components/ui/usePageLoaded";
import home from "./home-hero.module.css";
import styles from "./vacations-hero.module.css";

/** Time between two destination changes (owner 2026-11-30: 3s, "a bit faster"). */
export const ROTATE_INTERVAL_MS = 3000;

export type Destination = { name: string; image: ImageRef };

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

type Props = { destinations: Destination[]; href: string; actionLabel: string };

/** One home world card whose destination photo and name cross-fade together (opacity only, one index) every 3s. The change waits on hover, on focus
    (keyboard) on the card's link, while the card is off screen and while the tab is hidden; the pause button (WCAG 2.2.2) stops it for
    good. Reduced motion: the first photo only, no button; as in HeroSlider the server assumes it, so the button appears
    once the client knows. Changes are not announced. */
export function DestinationRotator({ destinations, href, actionLabel }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isHeld, setIsHeld] = useState({ hover: false, focus: false });
  const [isVisible, setIsVisible] = useState(true);
  const isReduced = useSyncExternalStore(subscribeMotion, motionReduced, () => true);
  // As in HeroSlider: the photos behind the first one are not fetched before the page has loaded, and never with reduced motion.
  const isDeferred = !usePageLoaded() || isReduced;
  const count = destinations.length;
  const isPlaying = count > 1 && !isReduced && !isPaused && !isHeld.hover && !isHeld.focus && isVisible;

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setIsVisible(entry.isIntersecting));
    observer.observe(node);
    // Hover and focus only hold the rotation (no interaction of their own), so they are listened to, not JSX handlers.
    const hold = (key: "hover" | "focus", value: boolean) => () => setIsHeld((held) => ({ ...held, [key]: value }));
    // Only a keyboard visit to the link holds: a click focuses the pause button, and that focus must not hold the rotation
    // the button has just resumed (the card stuck on its first destination with the pause icon shown).
    const onFocusIn = (event: FocusEvent) => {
      const target = event.target as Element;
      setIsHeld((held) => ({ ...held, focus: target.tagName === "A" && target.matches(":focus-visible") }));
    };
    const onFocusOut = (event: FocusEvent) => {
      if (!node.contains(event.relatedTarget as Node | null)) setIsHeld((held) => ({ ...held, focus: false }));
    };
    const listeners: [string, EventListener][] = [
      ["mouseenter", hold("hover", true)], ["mouseleave", hold("hover", false)], ["focusin", onFocusIn as EventListener], ["focusout", onFocusOut as EventListener],
    ];
    for (const [type, listener] of listeners) node.addEventListener(type, listener);
    return () => {
      observer.disconnect();
      for (const [type, listener] of listeners) node.removeEventListener(type, listener);
    };
  }, []);

  useEffect(() => {
    if (!isPlaying) return;
    const id = setInterval(() => {
      // Wait one more turn when the next photo has not arrived yet: never fade to an empty card.
      if (!document.hidden) setIndex((current) => (isPhotoReady(ref.current, stepSlide(current, 1, count)) ? stepSlide(current, 1, count) : current));
    }, ROTATE_INTERVAL_MS);
    return () => clearInterval(id);
  }, [isPlaying, count]);

  if (!count) return null;
  const shown = isReduced ? 0 : index;

  return (
    <div ref={ref} className={home.world}>
      {destinations.map((destination, i) => (
        <Image
          key={destination.image.src}
          src={destination.image.src}
          alt={destination.image.alt}
          width={destination.image.width}
          height={destination.image.height}
          sizes="(min-width: 52em) 20vw, 100vw"
          loading={i === 0 ? "eager" : "lazy"}
          aria-hidden={i !== shown}
          data-active={i === shown}
          data-deferred={isDeferred && i !== 0 ? "" : undefined}
          className={`${home.photo} ${slider.slide} ${styles.fade}`}
          style={{ maxInlineSize: destination.image.width }}
        />
      ))}
      <span className={home.panel}>
        <Link href={href} className={styles.link}>
          {/* Every name is stacked and fades with its photo, so the name never changes ahead of the picture. */}
          <span className={`${home.title} ${styles.names}`}>
            {destinations.map((destination, i) => (
              <span key={destination.image.src} className={styles.name} aria-hidden={i !== shown} data-active={i === shown}>
                {destination.name}
              </span>
            ))}
          </span>
          <span className={home.action}>{actionLabel}<ButtonArrow /></span>
        </Link>
      </span>
      {count > 1 && !isReduced ? (
        <button
          type="button"
          className={`${slider.toggle} ${styles.pause}`}
          aria-label={isPaused ? "הפעלת החלפת היעדים" : "עצירת החלפת היעדים"}
          onClick={() => setIsPaused((value) => !value)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className={slider.icon}>
            {isPaused ? <path d="M8 5.5v13l10-6.5z" fill="currentColor" /> : <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" />}
          </svg>
        </button>
      ) : null}
    </div>
  );
}
