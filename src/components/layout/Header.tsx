"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { SearchButton } from "@/components/search/SearchDialog";
import type { ImageValue } from "@/lib/content/fields";

const MENU_EVENT = "vacay:menu";

/** Opens the menu from anywhere on the page, such as the round button in the opening photograph. */
export function openMenu() {
  window.dispatchEvent(new Event(MENU_EVENT));
}

type Props = {
  links: { href: string; label: string }[];
  logo: ImageValue;
  brandName: string;
  searchLabel: string;
};

/** Pages that open on a framed photograph carry their own logo and buttons inside it. The others open on a light panel under this bar. */
const framedPage = (pathname: string) => ["/", "/vacations", "/cruises", "/destinations", "/about", "/contact"].includes(pathname) || /^\/(vacations|cruises|services)\/.+/.test(pathname);

/** A white bar. On pages that open on a framed photograph it waits until the page scrolls past the top of the frame. */
export function Header({ links, logo, brandName, searchLabel }: Props) {
  const pathname = usePathname();
  const [solid, setSolid] = useState(false);
  const [past, setPast] = useState(false);
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const sync = () => { setSolid(window.scrollY > 24); setPast(window.scrollY > 120); };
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
      // Keyboard users start again from the top too; this bar hides there, so focus would otherwise be left on a hidden link.
      document.getElementById("main")?.focus({ preventScroll: true });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  useEffect(() => {
    const show = () => {
      opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setOpen(true);
      window.setTimeout(() => toggle.current?.focus(), 60);
    };
    window.addEventListener(MENU_EVENT, show);
    return () => window.removeEventListener(MENU_EVENT, show);
  }, []);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") { setOpen(false); if (!opener.current) toggle.current?.focus(); } };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
      // Opened from a button in the photograph: focus goes back there, since this bar hides again at the top of the page.
      const back = opener.current;
      opener.current = null;
      if (back?.isConnected) back.focus();
    };
  }, [open]);

  const hidden = framedPage(pathname) && !past && !open;
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const leave = () => { opener.current = null; setOpen(false); };

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:right-4 focus:top-3 focus:z-[60] focus:rounded-full focus:bg-white focus:px-5 focus:py-2 focus:font-bold focus:text-navy-800 focus:shadow-card">דילוג לתוכן</a>
      <header className={`fixed inset-x-0 top-0 z-50 bg-white transition-[transform,visibility,box-shadow] duration-500 ${hidden ? "invisible -translate-y-full" : "visible translate-y-0"} ${solid || open ? "shadow-[0_1px_0_rgb(2_50_81/0.12)]" : ""}`}>
        <div className="shell flex h-20 items-center justify-between gap-6">
          <Link href="/" aria-label={`${brandName}, לעמוד הבית`} className="relative block h-11 w-[11.5rem] shrink-0" onClick={leave}>
            {logo.src ? <Image src={logo.src} alt="" fill sizes="184px" priority className="object-contain object-right" />
              : <span className="font-display text-3xl font-medium text-navy-800">{brandName}</span>}
          </Link>

          <nav aria-label="תפריט ראשי" className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {links.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} aria-current={isActive(item.href) ? "page" : undefined}
                    className="group relative block px-4 py-2 text-[1.02rem] font-semibold text-navy-800/85 transition-colors hover:text-navy-800">
                    {item.label}
                    <span className={`absolute inset-x-4 -bottom-0.5 h-0.5 origin-right rounded-full bg-teal-500 transition-transform duration-300 ${isActive(item.href) ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"}`} />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex items-center gap-2">
            <SearchButton label={searchLabel} />
            <button ref={toggle} type="button" aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? "סגירת התפריט" : "פתיחת התפריט"}
              onClick={() => setOpen((value) => !value)}
              className="grid size-11 place-items-center rounded-full border border-navy-800/20 text-navy-800 transition-colors hover:bg-ice lg:hidden">
              {open ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
            </button>
          </div>
        </div>

        <div id="mobile-menu" hidden={!open} className="lg:hidden">
          <nav aria-label="תפריט ראשי בנייד" className="metal flex h-[calc(100dvh-5rem)] flex-col overflow-y-auto px-[var(--gutter)] pb-10 pt-6">
            <ul>
              {links.map((item) => (
                <li key={item.href} className="border-b border-white/15">
                  <Link href={item.href} onClick={leave} aria-current={isActive(item.href) ? "page" : undefined}
                    className={`flex items-baseline gap-4 py-5 font-display text-4xl ${isActive(item.href) ? "text-teal-300" : "text-white"}`}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>
    </>
  );
}
