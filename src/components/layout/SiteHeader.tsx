"use client";

import Image from "next/image";
import Link from "next/link";
import { isCurrentPage, useSitePathname } from "@/lib/pathname";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { Icon } from "@/components/ui/Icon";
import { buttonClass } from "@/components/ui/Button";
import { frameWidth } from "@/components/ui/hero-crop";
import { heroPhotos } from "@/content/home";
import { navigation } from "@/content/site";
import { cn } from "@/lib/styles";
import styles from "./site-header.module.css";

/** The home hero's px width cap (F13), so the bar lines up with the hero cube on wide screens. */
const frameCap = { "--frame-max-w": `${frameWidth(heroPhotos)}px` } as CSSProperties;

/** Pages whose hero is the framed photo stage (HomeHero, ContactHero): the logo tab is that frame's cut-out. */
const FRAMED_HERO_PAGES = ["/", "/contact", "/vacations", "/cruises"] as const;

function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

/** Floating header: the logo tab at the start corner. Under 52em one white round button with the three-line icon only
 *  (exact-match-delta §1) opens the menu sheet with the navigation links (no WhatsApp button in the header). From 52em
 *  (owner 2026-11-30) the button is gone and the same links sit in a row centred over the hero, scrolling with the logo.
 *  CSS shows exactly one of the two navs at a time, so there is one "ניווט ראשי" landmark. */
export function SiteHeader() {
  const pathname = useSitePathname();
  const [isOpen, setIsOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  // The tab is cut out of the hero's photo frame only on the pages with the framed hero (home, contact: ContactHero);
  // anywhere else it is a plain rounded shape, so its inverted corners never hang in the air.
  const isHome = FRAMED_HERO_PAGES.some((href) => isCurrentPage(href, pathname));

  // From 52em the compact strip replaces the hero bar as soon as the page scrolls: a 1px sentinel near the top of the
  // page leaves the viewport. An IntersectionObserver, no scroll listener.
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setIsScrolled(!entry.isIntersecting));
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  const close = useCallback(() => setIsOpen(false), []);

  // A header link to the page being viewed returns to the top instead of doing nothing.
  const navigate = useCallback((href: string) => (event: MouseEvent<HTMLAnchorElement>) => {
    close();
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!isCurrentPage(href, pathname)) return;
    event.preventDefault();
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "reduce";
    window.scrollTo({ top: 0, behavior: reduced ? "instant" : "smooth" });
    // Keyboard activation (detail 0) also moves focus back to the start of the content.
    if (event.detail === 0) document.getElementById("content")?.focus({ preventScroll: true });
  }, [close, pathname]);

  // Close the menu when the page is hidden by a navigation (Activity).
  useLayoutEffect(() => () => close(), [close]);

  // Escape closes and returns focus to the pill; a click outside the header closes.
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      toggleRef.current?.focus();
      close();
    };
    const onPointer = (event: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) close();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [isOpen, close]);

  const navLinks = navigation.map((entry) => (
    <li key={entry.href}>
      <Link href={entry.href} onClick={navigate(entry.href)} aria-current={isActive(pathname, entry.href) ? "page" : undefined} className={cn(styles.navLink, "min-h-11")}>
        {entry.label}
      </Link>
    </li>
  ));
  const logo = <Image src="/images/logo/logo-vacay-v2.png" width={465} height={112} alt="VACAY - לעמוד הבית" sizes="183px" loading="eager" className="h-(--logo-header) max-h-[112px] w-auto" />;

  return (
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions -- onBlur only detects focus leaving the header; not a control
    <header ref={headerRef} data-scrolled={isScrolled || undefined} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) close(); }} className={cn(styles.root, "pointer-events-none absolute inset-x-0 top-0 z-40")}>
      <div ref={sentinelRef} aria-hidden="true" className={styles.sentinel} />
      {/* From 52em, once scrolled: the thin full-width strip (visibility hidden otherwise, so one nav landmark at a time). */}
      <div className={cn(styles.strip, "pointer-events-auto")}>
        <div className={styles.stripInner} style={frameCap}>
          <Link href="/" onClick={navigate("/")} className={cn(styles.stripLogo, "flex min-h-11 items-center")}>{logo}</Link>
          <nav aria-label="ניווט ראשי"><ul className={styles.navList}>{navLinks}</ul></nav>
        </div>
      </div>
      {/* The same geometry as the home hero's cube, so the logo tab is the cube's cut-out on the home page. */}
      <div className={styles.bar} style={frameCap} data-home={isHome || undefined}>
        <div className={cn(styles.tab, "pointer-events-auto")}>
          {/* Raster logo: px+vw --logo-header height (33-44px), capped at its 112px natural height; min-inline-size keeps it from shrinking (design-spec v2.1). */}
          <Link href="/" onClick={navigate("/")} className={`${styles.logo} flex min-h-11 items-center`}>
            {logo}
          </Link>
        </div>
        {/* From 52em: the navigation row, centred over the hero photo at the tab's height; it scrolls with the tab. */}
        <nav aria-label="ניווט ראשי" className={cn(styles.nav, "pointer-events-auto")}>
          <ul className={styles.navList}>{navLinks}</ul>
        </nav>
        <div className={styles.capsule}>
          <button
            ref={toggleRef}
            type="button"
            aria-expanded={isOpen}
            aria-controls={menuId}
            aria-label="תפריט"
            data-hover-grow="false"
            onClick={() => setIsOpen((open) => !open)}
            className={buttonClass("ghost", cn(styles.menuButton, "pointer-events-auto"), "iconOnly")}
          >
            <Icon name={isOpen ? "close" : "menu"} />
          </button>

          <div id={menuId} hidden={!isOpen} className={cn(styles.menu, "pointer-events-auto")}>
            <nav aria-label="ניווט ראשי">
              <ul className="flex flex-col gap-3xs">
                {navigation.map((entry) => (
                  <li key={entry.href}>
                    <Link
                      href={entry.href}
                      onClick={navigate(entry.href)}
                      data-hover-grow="false"
                      aria-current={isActive(pathname, entry.href) ? "page" : undefined}
                      className={buttonClass("ghost", "w-full justify-start hover:bg-mist/[0.07] aria-[current=page]:text-gold-light aria-[current=page]:underline aria-[current=page]:decoration-brass aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-[0.4em]", "navigation")}
                    >
                      {entry.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>
      </div>
    </header>
  );
}
