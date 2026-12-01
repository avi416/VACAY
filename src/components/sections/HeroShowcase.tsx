"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowIcon, PauseIcon } from "@/components/layout/HeroFrame";
import { useReducedMotion } from "@/components/ui/useReducedMotion";
import type { ImageValue } from "@/lib/content/fields";

/** How long each photograph stays. */
const INTERVAL = 3000;

type Item = { name: string; image: ImageValue };

/**
 * The card in the corner of the opening photograph on the vacations and cruises pages: photographs that fade one into the next,
 * each with its name, and a button to the questionnaire. The whole card is the link. It stops with its pause button,
 * and stands still for visitors who asked for less motion.
 */
export function HeroShowcase({ items, button, href }: { items: Item[]; button: string; href: string }) {
  const shown = items.filter((item) => item.image.src);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const still = useReducedMotion();
  const canPlay = shown.length > 1 && !still;
  const playing = canPlay && !paused;

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => { if (!document.hidden) setActive((index) => (index + 1) % shown.length); }, INTERVAL);
    return () => window.clearInterval(timer);
  }, [playing, shown.length]);

  if (!shown.length) return null;
  const current = active % shown.length;

  return (
    <div className="hx-world">
      {shown.map((item, index) => (
        <Image key={index} src={item.image.src} alt="" fill sizes="(min-width: 832px) 18vw, 100vw" loading={index === 0 ? "eager" : "lazy"}
          className="hx-world-photo hx-fade" data-active={index === current} />
      ))}
      <span className="hx-panel">
        <Link href={href} className="hx-link">
          {/* The names sit on top of each other and fade like the photographs. Only the one showing is read out. */}
          <span className="hx-title hx-names">
            {shown.map((item, index) => <span key={index} className="hx-name" data-active={index === current} aria-hidden={index !== current}>{item.name}</span>)}
          </span>
          {button ? <span className="hx-action">{button}<ArrowIcon /></span> : null}
        </Link>
      </span>
      {canPlay ? (
        <button type="button" onClick={() => setPaused((value) => !value)} aria-pressed={paused} aria-label={paused ? "הפעלת החלפת היעדים" : "עצירת החלפת היעדים"} className="hx-pause">
          <PauseIcon paused={paused} />
        </button>
      ) : null}
    </div>
  );
}
