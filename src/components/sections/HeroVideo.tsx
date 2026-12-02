"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { frameWidth } from "@/components/ui/hero-crop";
import slider from "@/components/ui/hero-slider.module.css";
import type { ImageRef } from "@/content/shared";
import home from "./home-hero.module.css";
import styles from "./vacations-hero.module.css";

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

const noSubscribe = () => () => {};
/** The visitor asked the browser to save data (Save-Data): no video is fetched. */
const dataSaved = () => (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;

export type HeroVideoProps = { file: string; poster: ImageRef; description: string };

/**
 * The hero's looping video (cruises page, 2026-12). The poster photo is the server-rendered picture, in the same box
 * and with the same crop as the fixed photo; the video is added over it only in the browser, and only when the visitor
 * did not ask for less motion or to save data. It stays invisible until it really plays, so a slow or failed load shows
 * the poster, never a black box. Silent, no browser controls; one pause/play button (WCAG 2.2.2). The description is
 * the poster's text alternative, so the video itself is hidden from assistive technology.
 */
export function HeroVideo({ file, poster, description }: HeroVideoProps) {
  const media = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  // The server assumes "no video": nothing moves and no control is rendered before the browser knows.
  const isReduced = useSyncExternalStore(subscribeMotion, motionReduced, () => true);
  const isSaving = useSyncExternalStore(noSubscribe, dataSaved, () => true);
  const [isFailed, setIsFailed] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [isPaused, setIsPaused] = useState(true);
  const [posterSrc, setPosterSrc] = useState<string>();
  const isShown = !isReduced && !isSaving && !isFailed;

  // The poster attribute is the size the browser already chose for the photo: no second download.
  useEffect(() => {
    if (isShown) setPosterSrc(media.current?.querySelector("img")?.currentSrc || poster.src);
  }, [isShown, poster.src]);

  function toggle() {
    const element = video.current;
    if (!element) return;
    if (element.paused) void element.play().catch(() => {});
    else element.pause();
  }

  return (
    <>
      <div ref={media} className={styles.media}>
        <Image
          src={poster.src} alt={description} width={poster.width} height={poster.height} sizes="100vw" loading="eager" fetchPriority="high"
          className={styles.photo} style={{ maxInlineSize: frameWidth([poster]) }}
        />
        {isShown && posterSrc ? (
          <video
            ref={video} className={styles.video} data-ready={isReady} src={file} poster={posterSrc}
            autoPlay muted loop playsInline preload="metadata" disablePictureInPicture disableRemotePlayback
            aria-hidden="true" tabIndex={-1} style={{ maxInlineSize: frameWidth([poster]) }}
            onPlaying={() => { setIsReady(true); setIsPaused(false); }}
            onPause={() => setIsPaused(true)}
            onError={() => setIsFailed(true)}
          />
        ) : null}
      </div>
      {isShown && posterSrc ? (
        <button type="button" className={`${slider.toggle} ${home.toggle}`} aria-label="השהיית הווידאו" aria-pressed={isPaused} onClick={toggle}>
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className={slider.icon}>
            {isPaused ? <path d="M8 5.5v13l10-6.5z" fill="currentColor" /> : <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" />}
          </svg>
        </button>
      ) : null}
    </>
  );
}
