"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import type { ImageValue } from "@/lib/content/fields";

const MENU_EVENT = "vacay:menu";

/** Opens the menu from anywhere on the page. */
export function openMenu() {
  window.dispatchEvent(new Event(MENU_EVENT));
}

type Props = {
  links: { href: string; label: string }[];
  logo: ImageValue;
  brandName: string;
};

/** Pages that open on a framed photograph carry their own logo notch and menu inside it. */
const framedPage = (pathname: string) => ["/", "/vacations", "/cruises", "/about", "/contact"].includes(pathname) || /^\/(vacations|cruises|services)\/.+/.test(pathname);

/**
 * The site's bar, as in the reference design (styles in app/hero.css).
 * Wide screens: a thin white strip with the logo and the menu slides down once the page scrolls.
 * Phones: one round menu button stays at the top-left, and opens the menu as a small card under it.
 * Pages without an opening photograph also get the logo on a white tab and the menu at the top.
 */
export function Header({ links, logo, brandName }: Props) {
  const pathname = usePathname();
  const framed = framedPage(pathname);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const capsule = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const sync = () => setScrolled(window.scrollY > 8);
    sync();
    window.addEventListener("scroll", sync, { passive: true });
    return () => window.removeEventListener("scroll", sync);
  }, []);

  useEffect(() => {
    // A link to the page already open, such as the logo on the home page, goes back to the top of it:
    // the router keeps the scroll position when the address does not change.
    const onClick = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(link instanceof HTMLAnchorElement) || link.target === "_blank") return;
      const url = new URL(link.href);
      if (url.origin !== window.location.origin || url.pathname !== window.location.pathname || url.search !== window.location.search || url.hash) return;
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "reduce";
      window.scrollTo({ top: 0, behavior: still ? "instant" : "smooth" });
      document.getElementById("main")?.focus({ preventScroll: true });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  useEffect(() => {
    const show = () => { setOpen(true); window.setTimeout(() => toggle.current?.focus(), 30); };
    window.addEventListener(MENU_EVENT, show);
    return () => window.removeEventListener(MENU_EVENT, show);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") { setOpen(false); toggle.current?.focus(); } };
    const outside = (event: PointerEvent) => { if (!capsule.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", outside);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("pointerdown", outside); };
  }, [open]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const navList = (
    <ul className="hx-navlist">
      {links.map((item) => <li key={item.href}><Link href={item.href} aria-current={isActive(item.href) ? "page" : undefined} className="hx-navlink">{item.label}</Link></li>)}
    </ul>
  );
  const logoImage = (height: string) => logo.src
    // eslint-disable-next-line @next/next/no-img-element -- the logo keeps its own proportions at a height set in CSS
    ? <img src={logo.src} alt="" />
    : <span className={`font-display font-bold text-navy-800 ${height}`}>{brandName}</span>;

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:right-4 focus:top-3 focus:z-[60] focus:rounded-full focus:bg-[#17b8af] focus:px-5 focus:py-2 focus:font-bold focus:text-navy-800">דילוג לתוכן</a>

      {!framed ? (
        <div className="hx-barroot">
          <div className="hx-bar hx-bar-plain">
            <div className="hx-tab"><Link href="/" aria-label={`${brandName}, לעמוד הבית`} className="hx-logo-link">{logoImage("text-xl")}</Link></div>
            <nav aria-label="תפריט ראשי" className="hx-nav">{navList}</nav>
          </div>
        </div>
      ) : null}

      <div className="hx-strip" data-shown={scrolled}>
        <div className="hx-strip-inner">
          <Link href="/" aria-label={`${brandName}, לעמוד הבית`} className="hx-strip-logo">{logoImage("text-2xl")}</Link>
          <nav aria-label="תפריט ראשי">{navList}</nav>
        </div>
      </div>

      <div ref={capsule} className="hx-fixed-menu">
        <button ref={toggle} type="button" aria-expanded={open} aria-controls="site-menu" aria-label={open ? "סגירת התפריט" : "תפריט"} onClick={() => setOpen((value) => !value)} className="hx-menu-btn">
          {open ? <X strokeWidth={1.75} aria-hidden="true" /> : <Menu strokeWidth={1.75} aria-hidden="true" />}
        </button>
        <div id="site-menu" hidden={!open} className="hx-menu-card">
          <nav aria-label="תפריט ראשי">
            <ul className="hx-menu-list">
              {links.map((item) => (
                <li key={item.href}><Link href={item.href} onClick={() => setOpen(false)} aria-current={isActive(item.href) ? "page" : undefined} className="hx-menu-link">{item.label}</Link></li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </>
  );
}
