"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { BrandIcon } from "@/components/ui/Icon";
import type { ImageValue } from "@/lib/content/fields";

type Props = {
  links: { href: string; label: string }[];
  logo: ImageValue;
  logoLight: ImageValue;
  brandName: string;
  whatsappHref: string;
  whatsappLabel: string;
};

/** Clear over a page's opening photograph, white once the page scrolls or where the page opens on a light background. */
export function Header({ links, logo, logoLight, brandName, whatsappHref, whatsappLabel }: Props) {
  const pathname = usePathname();
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const sync = () => setSolid(window.scrollY > 24);
    sync();
    window.addEventListener("scroll", sync, { passive: true });
    return () => window.removeEventListener("scroll", sync);
  }, []);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") { setOpen(false); toggle.current?.focus(); } };
    document.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = ""; document.removeEventListener("keydown", onKey); };
  }, [open]);

  // Pages that open on a full photograph: the bar starts clear over it.
  const overPhoto = ["/", "/vacations", "/cruises", "/about", "/contact"].includes(pathname) || /^\/(vacations|cruises|services)\/.+/.test(pathname);
  const light = overPhoto && !solid && !open;
  const current = light ? logoLight : logo;
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow] duration-500 ${light ? "bg-transparent" : `bg-white ${solid || open ? "shadow-[0_1px_0_rgb(2_50_81/0.12)]" : ""}`}`}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:right-4 focus:top-3 focus:z-50 focus:rounded-full focus:bg-white focus:px-5 focus:py-2 focus:font-bold focus:text-navy-800">דילוג לתוכן</a>
      <div className="shell flex h-20 items-center justify-between gap-6">
        <Link href="/" aria-label={`${brandName}, לעמוד הבית`} className="relative block h-11 w-[11.5rem] shrink-0" onClick={() => setOpen(false)}>
          {current.src ? <Image src={current.src} alt="" fill sizes="184px" priority className="object-contain object-right" />
            : <span className={`font-display text-3xl font-medium ${light ? "text-white" : "text-navy-800"}`}>{brandName}</span>}
        </Link>

        <nav aria-label="תפריט ראשי" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {links.map((item) => (
              <li key={item.href}>
                <Link href={item.href} aria-current={isActive(item.href) ? "page" : undefined}
                  className={`group relative block px-4 py-2 text-[1.02rem] font-semibold transition-colors ${light ? "text-white/90 hover:text-white" : "text-navy-800/85 hover:text-navy-800"}`}>
                  {item.label}
                  <span className={`absolute inset-x-4 -bottom-0.5 h-0.5 origin-right rounded-full bg-teal-500 transition-transform duration-300 ${isActive(item.href) ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"}`} />
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-3">
          {whatsappHref ? (
            <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp !min-h-11 !px-5 !py-2 !text-[0.95rem] max-sm:!hidden">
              <BrandIcon name="whatsapp" className="size-5" />{whatsappLabel}
            </a>
          ) : null}
          <button ref={toggle} type="button" aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? "סגירת התפריט" : "פתיחת התפריט"}
            onClick={() => setOpen((value) => !value)}
            className={`grid size-11 place-items-center rounded-md border lg:hidden ${light ? "border-white/50 text-white" : "border-navy-800/25 text-navy-800"}`}>
            {open ? <X className="size-6" aria-hidden="true" /> : <Menu className="size-6" aria-hidden="true" />}
          </button>
        </div>
      </div>

      <div id="mobile-menu" hidden={!open} className="lg:hidden">
        <nav aria-label="תפריט ראשי בנייד" className="metal flex h-[calc(100dvh-5rem)] flex-col overflow-y-auto px-[var(--gutter)] pb-10 pt-6">
          <ul>
            {links.map((item, index) => (
              <li key={item.href} className="border-b border-white/15">
                <Link href={item.href} onClick={() => setOpen(false)} aria-current={isActive(item.href) ? "page" : undefined}
                  className={`flex items-baseline gap-4 py-5 font-display text-4xl ${isActive(item.href) ? "text-teal-300" : "text-white"}`}>
                  <span className="text-sm font-semibold tabular-nums text-teal-300">{String(index + 1).padStart(2, "0")}</span>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          {whatsappHref ? (
            <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp mt-auto">
              <BrandIcon name="whatsapp" className="size-5" />{whatsappLabel}
            </a>
          ) : null}
        </nav>
      </div>
    </header>
  );
}
