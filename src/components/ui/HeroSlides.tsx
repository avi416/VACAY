"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { ImageValue } from "@/lib/content/fields";

const INTERVAL = 6500;

/** Full-bleed photographs that cross-fade with a slow drift. Stays on the first one when motion is reduced. */
export function HeroSlides({ images }: { images: ImageValue[] }) {
  const slides = images.filter((image) => image.src);
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (slides.length < 2) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "reduce";
    if (still) return;
    const timer = window.setInterval(() => { if (!document.hidden) setActive((index) => (index + 1) % slides.length); }, INTERVAL);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  return (
    <>
      {slides.map((image, index) => (
        <div key={image.src} aria-hidden={index !== active} className={`absolute inset-0 transition-opacity duration-[1800ms] ease-in-out ${index === active ? "opacity-100" : "opacity-0"}`}>
          <Image src={image.src} alt={index === active ? image.alt : ""} fill sizes="100vw" priority={index === 0} className={`object-cover ${index === active ? "slide-drift" : ""}`} />
        </div>
      ))}
      {slides.length > 1 ? (
        <div aria-hidden="true" className="absolute bottom-16 end-[var(--gutter)] z-10 hidden items-center gap-3 text-sm tabular-nums text-white/80 lg:flex">
          <span>{String(active + 1).padStart(2, "0")}</span>
          <span className="relative h-px w-24 bg-white/30"><span key={active} className="slide-progress absolute inset-y-0 start-0 bg-white" /></span>
          <span>{String(slides.length).padStart(2, "0")}</span>
        </div>
      ) : null}
    </>
  );
}
