"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useState, type ReactNode } from "react";
import { useReducedMotion } from "@/components/ui/useReducedMotion";
import type { ImageValue } from "@/lib/content/fields";
import { Logo } from "@/components/ui/Logo";

/** How long each photograph of the home slideshow stays. */
const INTERVAL = 6000;

type Props = {
  images: ImageValue[];
  logo: ImageValue;
  brandName: string;
  links: { href: string; label: string }[];
  /** A line break in the title is kept: each line stays whole (the home page). */
  title: string;
  subtitle?: string;
  /** Shown above the title, such as the trail of links on a detail page. */
  above?: ReactNode;
  /** Under the photograph on phones; in a white notch at the bottom-left of a wider screen. */
  corner?: ReactNode;
  /** The notch is one card wide instead of two. */
  half?: boolean;
  /** The contact page: the questionnaire inside the photograph. */
  form?: ReactNode;
};

/** The two bars of a pause sign and a play triangle, drawn like the reference design. */
export function PauseIcon({ paused }: { paused: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {paused ? <path d="M8 5v14l11-7z" fill="currentColor" /> : <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" />}
    </svg>
  );
}

/** The arrow in the round buttons. */
export function ArrowIcon() {
  return (
    <svg width="25" height="25" viewBox="0 0 25 25" aria-hidden="true" focusable="false" fill="none">
      <path fillRule="evenodd" clipRule="evenodd" d="M3.1582 12.5328L9.18008 6.5125L10.2848 7.61719L6.15039 11.7516L20.2801 11.7516V13.3141L6.15039 13.3141L10.2848 17.45L9.18008 18.5547L3.1582 12.5328Z" fill="currentColor" />
    </svg>
  );
}

/**
 * The opening photograph of every page, in a white frame with rounded corners.
 * The logo sits in a notch cut into the top-right corner and the menu runs along the top (on phones the site's round menu button, see Header).
 * The look and every size follow the reference design (see app/hero.css).
 */
export function HeroFrame({ images, logo, brandName, links, title, subtitle, above, corner, half = false, form }: Props) {
  const pathname = usePathname();
  const titleId = useId();
  const slides = images.filter((image) => image.src);
  const [active, setActive] = useState(0);
  // Slides up to this one are in the page. The first loads alone, the second once the first has arrived,
  // and each later one a turn before it shows, so the opening photograph never waits behind the others.
  const [reach, setReach] = useState(0);
  const [paused, setPaused] = useState(false);
  const still = useReducedMotion();
  const canPlay = slides.length > 1 && !still;
  const playing = canPlay && !paused;

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      setActive((index) => (index + 1) % slides.length);
      setReach((last) => Math.min(slides.length - 1, last + 1));
    }, INTERVAL);
    return () => window.clearInterval(timer);
  }, [playing, slides.length]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const lines = title.split(/\n+/).map((line) => line.trim()).filter(Boolean);
  const variant = form ? "hx-contact" : "hx-bright";

  return (
    <section aria-labelledby={titleId} className={`hx-hero ${variant} ${half ? "hx-half" : ""} ${corner || form ? "" : "hx-nocut"}`}>
      <div className="hx-barroot">
        <div className="hx-bar">
          <div className="hx-tab">
            <Link href="/" aria-label={`${brandName}, לעמוד הבית`} className="hx-logo-link">
              {logo.src ? <Logo src={logo.src} sizes="180px" eager /> : <span className="font-display text-2xl font-bold text-navy-800">{brandName}</span>}
            </Link>
          </div>
          <nav aria-label="תפריט ראשי" className="hx-nav">
            <ul className="hx-navlist">
              {links.map((item) => (
                <li key={item.href}><Link href={item.href} aria-current={isActive(item.href) ? "page" : undefined} className="hx-navlink">{item.label}</Link></li>
              ))}
            </ul>
          </nav>
        </div>
      </div>

      <div className="hx-cube">
        <div className="hx-stage">
          <div className="hx-media">
            {slides.length === 1 ? <Image src={slides[0].src} alt={slides[0].alt} fill sizes="100vw" quality={85} preload /> : slides.map((image, index) => (
              <div key={image.src} className="hx-slide" data-active={index === active} aria-hidden={index !== active}>
                {index <= Math.max(reach, active) ? (
                  <Image src={image.src} alt={index === active ? image.alt : ""} fill sizes="100vw" quality={85} preload={index === 0}
                    onLoad={index === 0 ? () => setReach((last) => Math.max(last, 1)) : undefined} />
                ) : null}
              </div>
            ))}
          </div>

          <div className="hx-copy">
            {above}
            <h1 id={titleId} className="hx-headline">
              {lines.length > 1 ? lines.map((line, index) => <span key={index} className="hx-line">{line}{index < lines.length - 1 ? " " : ""}</span>) : title}
            </h1>
            {subtitle ? <p className="hx-sub">{subtitle}</p> : null}
          </div>

          {form ? <div className="hx-card">{form}</div> : null}
          {corner ? <div className="hx-cut">{corner}</div> : null}

          {canPlay ? (
            <button type="button" onClick={() => setPaused((value) => !value)} aria-pressed={paused} aria-label={paused ? "הפעלת החלפת התמונות" : "עצירת החלפת התמונות"} className="hx-toggle">
              <PauseIcon paused={paused} />
            </button>
          ) : null}
        </div>
      </div>
    </section>
  );
}
