"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { BsUniversalAccess } from "react-icons/bs";
import { Icon } from "@/components/ui/Icon";
import { buttonClass } from "@/components/ui/Button";
import { dialogCopy } from "@/content/shared";
import { useSitePathname } from "@/lib/pathname";
import { cn } from "@/lib/styles";
import styles from "./floating-actions.module.css";

const WHATSAPP_LABEL = "יצירת קשר ב־WhatsApp";

type Settings = { motion: boolean; contrast: boolean; links: boolean; text: boolean; readable: boolean; spacing: boolean; focus: boolean };

const STORAGE_KEY = "vacay-a11y";
const empty: Settings = { motion: false, contrast: false, links: false, text: false, readable: false, spacing: false, focus: false };

const options: { key: keyof Settings; label: string }[] = [
  { key: "motion", label: "עצירת אנימציות" },
  { key: "contrast", label: "ניגודיות גבוהה" },
  { key: "links", label: "הדגשת קישורים" },
  { key: "text", label: "הגדלת טקסט" },
  { key: "readable", label: "גופן קריא" },
  { key: "spacing", label: "ריווח לקריאה" },
  { key: "focus", label: "הדגשת מיקוד מקלדת" },
];

function apply(settings: Settings) {
  const root = document.documentElement;
  if (settings.motion) root.dataset.motion = "reduce";
  else delete root.dataset.motion;
  if (settings.contrast) root.dataset.contrast = "high";
  else delete root.dataset.contrast;
  if (settings.links) root.dataset.links = "highlight";
  else delete root.dataset.links;
  if (settings.text) root.dataset.text = "large";
  else delete root.dataset.text;
  for (const key of ["readable", "spacing", "focus"] as const) {
    if (settings[key]) root.dataset[key] = "on";
    else delete root.dataset[key];
  }
}

function readStored(): Settings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const saved: unknown = raw ? JSON.parse(raw) : null;
    if (!saved || typeof saved !== "object") return empty;
    return Object.fromEntries(Object.keys(empty).map((key) => [key, (saved as Record<string, unknown>)[key] === true])) as Settings;
  } catch {
    return empty;
  }
}

const TOP_ZONE = 100;
const IDLE_MS = 1500;
const JITTER = 4;
export const IDLE_RETURN_MEDIA = "(min-width: 52em)";

/** Scroll rule for the floating cluster: hidden only while reading downwards, away from the page's top and end. */
export function shouldHide({ y, lastY, viewport, height, hidden }: { y: number; lastY: number; viewport: number; height: number; hidden: boolean }): boolean {
  if (y < TOP_ZONE || y + viewport >= height - 2) return false;
  if (y - lastY > JITTER) return true;
  if (lastY - y > JITTER) return false;
  return hidden;
}

/** Owner 2026-12-01: WhatsApp (when a number exists) in the bottom-right corner (inline start), the accessibility panel in the bottom-left (inline end). */
export function FloatingActions({ whatsappHref }: { whatsappHref?: string } = {}) {
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState<Settings>(empty);
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const clusterRef = useRef<HTMLDivElement>(null);
  const openRef = useRef(open);
  const close = useCallback(() => { setOpen(false); toggleRef.current?.focus(); }, []);
  const isAdmin = useSitePathname().startsWith("/admin"); // the admin screen has its own controls

  useEffect(() => {
    const stored = readStored();
    apply(stored);
    // Sync the panel with settings stored in a previous visit.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSettings(stored);
  }, []);

  // One passive listener, at most one rAF per frame; toggles data-hidden directly instead of re-rendering on scroll.
  useEffect(() => {
    const cluster = clusterRef.current;
    if (!cluster) return;
    let lastY = window.scrollY;
    let frame = 0;
    let idle = 0;
    const setHidden = (hidden: boolean) => cluster.toggleAttribute("data-hidden", hidden && !openRef.current);
    const measure = () => {
      frame = 0;
      const y = window.scrollY;
      setHidden(shouldHide({ y, lastY, viewport: window.innerHeight, height: document.documentElement.scrollHeight, hidden: cluster.hasAttribute("data-hidden") }));
      lastY = y;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
      window.clearTimeout(idle);
      // Narrow screens: no idle return, it would land on content the reader stopped on.
      if (window.matchMedia(IDLE_RETURN_MEDIA).matches) idle = window.setTimeout(() => setHidden(false), IDLE_MS);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); cancelAnimationFrame(frame); window.clearTimeout(idle); };
  }, []);

  useEffect(() => {
    openRef.current = open;
    if (open) clusterRef.current?.removeAttribute("data-hidden");
  }, [open]);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    const outside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", outside);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("pointerdown", outside); };
  }, [open, close]);

  const update = (next: Settings) => {
    setSettings(next);
    apply(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* Storage can be unavailable; the settings still apply to this page. */
    }
  };

  if (isAdmin) return null;
  return (
    // WhatsApp first, accessibility second: DOM order follows the RTL reading order, right corner then left corner.
    <div ref={clusterRef} className={styles.cluster}>
      {whatsappHref ? (
        // A11Y-6: a named landmark, so the floating link is not stray content (axe `region`).
        <aside aria-label={WHATSAPP_LABEL}>
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${WHATSAPP_LABEL} (${dialogCopy.newTab})`}
            className={buttonClass("primary", cn(styles.whatsapp, styles.control), "iconOnly")}
          >
            <span aria-hidden="true" className={styles.whatsappGlyph} />
            {/* A11Y-3: the new tab is announced, like every other target="_blank" link. */}
            <span className="sr-only">({dialogCopy.newTab})</span>
          </a>
        </aside>
      ) : null}

      {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions -- onBlur only detects focus leaving the menu; not a control */}
      <div ref={rootRef} className={styles.accessibility} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
        <button
          ref={toggleRef}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          aria-label="אפשרויות נגישות"
          onClick={() => setOpen((value) => !value)}
          className={buttonClass("outline", styles.control, "iconOnly")}
        >
          <BsUniversalAccess aria-hidden="true" focusable="false" className={styles.icon} />
        </button>
        <section
          id={panelId}
          hidden={!open}
          aria-label="אפשרויות נגישות"
          role="dialog"
          className={styles.panel}
        >
          <div className={styles.panelHeader}>
            <h2 className="text-h3 font-extrabold">אפשרויות נגישות</h2>
            <button ref={closeRef} type="button" onClick={close} aria-label="סגירת אפשרויות נגישות" className={buttonClass("ghost", "hover:bg-navy-800", "iconOnly")}>
              <Icon name="close" />
            </button>
          </div>
          <div className={styles.options}>
            {options.map((option) => (
              <button
                key={option.key}
                type="button"
                aria-pressed={settings[option.key]}
                onClick={() => update({ ...settings, [option.key]: !settings[option.key] })}
                className={buttonClass("outline", styles.option, "filter")}
              >
                {option.label}
              </button>
            ))}
            <button type="button" onClick={() => update(empty)} className={buttonClass("outline", styles.option, "filter")}>
              איפוס
            </button>
            {/* The footer only links to /legal, so the statement stays one step away from the panel too. */}
            <Link href="/legal#accessibility-statement" prefetch={false} onClick={() => setOpen(false)} className={buttonClass("outline", styles.option, "filter")}>
              הצהרת נגישות
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
