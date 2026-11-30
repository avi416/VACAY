"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { Menu, Pause, Play, Search } from "lucide-react";
import { openMenu } from "@/components/layout/Header";
import { openSearch } from "@/components/search/SearchDialog";
import type { ImageValue } from "@/lib/content/fields";

const INTERVAL = 6500;

type Props = {
  images: ImageValue[];
  logo: ImageValue;
  brandName: string;
  links: { href: string; label: string }[];
  searchLabel: string;
  /** Home: the whole first screen. Inner pages: a little shorter; `short` for pages where the content matters more. */
  tall?: boolean;
  short?: boolean;
  /** Sits in a white notch at the bottom-left corner on a desktop, and under the photograph on phones and tablets. */
  corner?: ReactNode;
  /** Width of the corner notch on a desktop, as a CSS length. */
  cornerWidth?: string;
  /**
   * The frame grows with its content instead of having a set height (the contact page, where the form sits on the photograph).
   * On phones the photograph covers only the top, and the content continues below it on white.
   */
  fit?: boolean;
  children: ReactNode;
};

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "reduce";
function onMotionChange(callback: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", callback);
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });
  return () => { query.removeEventListener("change", callback); observer.disconnect(); };
}

const round = "grid size-11 place-items-center rounded-full bg-white text-navy-800 shadow-[0_8px_24px_-10px_rgb(2_20_33/0.55)] transition-colors hover:bg-ice lg:size-12";

/**
 * The opening photograph of every page, set in a white frame with rounded corners.
 * The logo sits in a notch cut into the top-right corner; menu, search and pause are round buttons at the top-left.
 */
export function HeroFrame({ images, logo, brandName, links, searchLabel, tall = false, short = false, corner, cornerWidth = "min(40%, 36rem)", fit = false, children }: Props) {
  const pathname = usePathname();
  const slides = images.filter((image) => image.src);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const still = useSyncExternalStore(onMotionChange, reducedMotion, () => false);
  const canPlay = slides.length > 1 && !still;
  const playing = canPlay && !paused;

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => { if (!document.hidden) setActive((index) => (index + 1) % slides.length); }, INTERVAL);
    return () => window.clearInterval(timer);
  }, [playing, slides.length]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <section className="bg-white p-2.5 sm:p-4 lg:p-5">
      <div
        className={`frame relative isolate overflow-hidden ${fit ? "bg-white text-navy-800 lg:min-h-[calc(100svh-2.5rem)] lg:bg-lagoon-900 lg:text-white" : `bg-lagoon-900 text-white ${tall ? "h-[62svh] min-h-[25rem] sm:h-[70svh] lg:h-[calc(100svh-2.5rem)] lg:min-h-[42rem]" : short ? "h-[52svh] min-h-[24rem] lg:h-[62svh] lg:min-h-[32rem]" : "h-[64svh] min-h-[28rem] lg:h-[78svh] lg:min-h-[38rem]"}`}`}
        style={{ "--corner-w": cornerWidth } as CSSProperties}
      >
        <div className={`absolute -z-10 ${fit ? "inset-x-0 top-0 h-[19rem] overflow-hidden rounded-b-[var(--frame-r)] sm:h-[22rem] lg:inset-0 lg:h-auto lg:rounded-none" : "inset-0"}`}>
          {slides.map((image, index) => (
            <div key={image.src} aria-hidden={index !== active} className={`absolute inset-0 transition-opacity duration-[1800ms] ease-in-out ${index === active ? "opacity-100" : "opacity-0"}`}>
              <Image src={image.src} alt={index === active ? image.alt : ""} fill sizes="100vw" quality={85} priority={index === 0}
                className={`object-cover brightness-[1.05] contrast-[1.05] saturate-[1.18] ${index === active ? "slide-drift" : ""}`} style={{ animationPlayState: playing || slides.length < 2 ? "running" : "paused" }} />
            </div>
          ))}
          {/* A light lagoon-blue shade only under the text, so the photograph stays bright and sunny. */}
          <div className="absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-lagoon-900/40 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-lagoon-800/80 via-lagoon-800/30 via-45% to-transparent" />
          {/* With a form on the photograph (desktop): deep navy behind the form, fading out toward the far side. */}
          {fit ? <div className="absolute inset-0 hidden bg-[linear-gradient(to_left,rgb(1_50_80/0.75)_0%,rgb(1_50_80/0.75)_calc(100%-40rem),transparent_100%)] lg:block" /> : null}
        </div>

        <div className="notch notch-tr px-4 py-3 sm:px-6 sm:py-4 lg:px-7 lg:py-5">
          <Link href="/" aria-label={`${brandName}, לעמוד הבית`} className="relative block h-8 w-28 sm:h-10 sm:w-36 lg:h-12 lg:w-44">
            {logo.src ? <Image src={logo.src} alt="" fill sizes="176px" priority className="object-contain" /> : <span className="font-display text-3xl text-navy-800">{brandName}</span>}
          </Link>
        </div>

        {/* Above the page content (on the contact page the form block starts under it). Only the links take clicks, so the logo beside them stays clickable. */}
        <nav aria-label="תפריט ראשי" className="pointer-events-none absolute inset-x-0 top-0 z-10 hidden justify-center pt-8 lg:flex">
          <ul className="pointer-events-auto flex items-center gap-1">
            {links.map((item) => (
              <li key={item.href}>
                <Link href={item.href} aria-current={isActive(item.href) ? "page" : undefined}
                  className="group relative block px-4 py-2 text-[1.02rem] font-semibold text-white/90 transition-colors hover:text-white">
                  {item.label}
                  <span className={`absolute inset-x-4 -bottom-0.5 h-0.5 origin-right rounded-full bg-white transition-transform duration-300 ${isActive(item.href) ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"}`} />
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="absolute left-3 top-3 z-10 flex gap-2 sm:left-4 sm:top-4 lg:left-5 lg:top-5">
          <button type="button" onClick={() => openMenu()} aria-label="פתיחת התפריט" className={`${round} lg:hidden`}><Menu className="size-5" aria-hidden="true" /></button>
          <button type="button" onClick={() => openSearch()} aria-label={searchLabel} className={round}><Search className="size-5" aria-hidden="true" /></button>
          {canPlay ? (
            <button type="button" onClick={() => setPaused((value) => !value)} aria-pressed={paused} aria-label={paused ? "הפעלת התמונות המתחלפות" : "עצירת התמונות המתחלפות"}
              className="grid size-11 place-items-center rounded-full text-white transition-colors hover:bg-white/15 lg:size-12">
              {paused ? <Play className="size-5 fill-current" aria-hidden="true" /> : <Pause className="size-5 fill-current" aria-hidden="true" />}
            </button>
          ) : null}
        </div>

        {fit ? (
          <div className={`relative px-2.5 pb-2.5 pt-24 sm:px-6 sm:pb-6 sm:pt-28 lg:px-12 lg:pb-12 lg:pt-32 ${corner ? "lg:w-[calc(100%-var(--corner-w))]" : ""}`}>{children}</div>
        ) : (
          <div className={`absolute bottom-0 right-0 w-full p-5 pb-6 [text-shadow:0_2px_24px_rgb(4_45_66/0.45)] [&_.eyebrow]:text-white! sm:p-8 lg:p-12 ${corner ? "lg:w-[calc(100%-var(--corner-w))]" : ""}`}>{children}</div>
        )}

        {corner ? <div className="notch notch-bl hidden w-[var(--corner-w)] pr-3 pt-3 lg:block">{corner}</div> : null}
      </div>
      {corner ? <div className="mt-2.5 sm:mt-4 lg:hidden">{corner}</div> : null}
    </section>
  );
}
