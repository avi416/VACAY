"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { PersonStanding, X } from "lucide-react";
import { BrandIcon } from "@/components/ui/Icon";

type Settings = { motion: boolean; contrast: boolean; links: boolean; text: boolean; readable: boolean; spacing: boolean; focus: boolean };

const STORAGE_KEY = "vacay-a11y";
const empty: Settings = { motion: false, contrast: false, links: false, text: false, readable: false, spacing: false, focus: false };
const options: { key: keyof Settings; label: string }[] = [
  { key: "text", label: "הגדלת טקסט" },
  { key: "contrast", label: "ניגודיות גבוהה" },
  { key: "links", label: "הדגשת קישורים" },
  { key: "readable", label: "גופן קריא" },
  { key: "spacing", label: "ריווח לקריאה" },
  { key: "motion", label: "עצירת אנימציות" },
  { key: "focus", label: "הדגשת מיקוד מקלדת" },
];
const attributes: Record<keyof Settings, [string, string]> = {
  motion: ["motion", "reduce"], contrast: ["contrast", "high"], links: ["links", "highlight"], text: ["text", "large"],
  readable: ["readable", "on"], spacing: ["spacing", "on"], focus: ["focus", "on"],
};

function apply(settings: Settings) {
  const root = document.documentElement;
  for (const key of Object.keys(attributes) as (keyof Settings)[]) {
    const [name, value] = attributes[key];
    if (settings[key]) root.dataset[name] = value;
    else delete root.dataset[name];
  }
}

function readStored(): Settings {
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null");
    if (!saved || typeof saved !== "object") return empty;
    return Object.fromEntries(Object.keys(empty).map((key) => [key, (saved as Record<string, unknown>)[key] === true])) as Settings;
  } catch { return empty; }
}

type PageTopic = { path: string; topic: string };

/** The WhatsApp link with the page's subject added to the message ("נושא: עולם הקרוזים"), so the inquiry arrives sorted. */
function withTopic(href: string, label: string, topic: string): string {
  if (!href || !topic) return href;
  const url = new URL(href);
  const text = url.searchParams.get("text");
  url.searchParams.set("text", `${text ? `${text}\n` : ""}${label ? `${label}: ` : ""}${topic}`);
  return url.toString();
}

/** Floating WhatsApp button (when a number exists) and the accessibility menu. On the vacations and cruises pages the message names the page. */
export function FloatingActions({ whatsappHref, topicLabel = "", pageTopics = [] }: { whatsappHref: string; topicLabel?: string; pageTopics?: PageTopic[] }) {
  const pathname = usePathname();
  const pageTopic = pageTopics.find((page) => pathname === page.path || pathname.startsWith(`${page.path}/`))?.topic ?? "";
  const whatsapp = withTopic(whatsappHref, topicLabel, pageTopic);
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState<Settings>(empty);
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => { setOpen(false); toggleRef.current?.focus(); }, []);

  useEffect(() => {
    const stored = readStored();
    apply(stored);
    // Sync the menu with preferences saved on a previous visit.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSettings(stored);
  }, []);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") close(); };
    const outside = (event: PointerEvent) => { if (!rootRef.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", outside);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("pointerdown", outside); };
  }, [open, close]);

  const update = (next: Settings) => {
    setSettings(next);
    apply(next);
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { /* Still applies to this page. */ }
  };

  // Two small round buttons stacked at the bottom-right corner, as in the reference design: accessibility above, WhatsApp below.
  // Each is 36px across, with an invisible ring that makes the tap area 44px.
  const control = "relative grid size-9 place-items-center rounded-full border border-[#05979b] shadow-[0_12px_24px_#01325033] after:absolute after:-inset-1 after:rounded-full after:content-[''] active:scale-[0.97]";
  return (
    <div className="pointer-events-none fixed bottom-[calc(max(clamp(1rem,calc(.8846rem+.5128vw),1.5rem),env(safe-area-inset-bottom))+var(--consent-offset))] right-[clamp(1rem,calc(.8846rem+.5128vw),1.5rem)] z-[70] flex flex-col items-end gap-[clamp(.5rem,calc(.4423rem+.2564vw),.75rem)] [&>*]:pointer-events-auto">
      <div ref={rootRef} className="relative">
        <button ref={toggleRef} type="button" aria-expanded={open} aria-controls={panelId} aria-label="אפשרויות נגישות" onClick={() => setOpen((value) => !value)}
          className={`${control} bg-white text-navy-800`}>
          <PersonStanding className="size-5" strokeWidth={1.75} aria-hidden="true" />
        </button>
        <section id={panelId} hidden={!open} role="dialog" aria-label="אפשרויות נגישות"
          className="absolute bottom-full right-0 mb-3 w-[min(20rem,calc(100vw-2.5rem))] rounded-md bg-white p-5 text-navy-800 shadow-[0_30px_70px_-20px_rgb(2_20_33/0.6)] ring-1 ring-navy-800/10">
          <div className="flex items-center justify-between">
            <h2 className="font-sans text-xl font-extrabold">אפשרויות נגישות</h2>
            <button ref={closeRef} type="button" onClick={close} aria-label="סגירת אפשרויות נגישות" className="grid size-10 place-items-center rounded-full hover:bg-foam"><X className="size-5" aria-hidden="true" /></button>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {options.map((option) => (
              <button key={option.key} type="button" aria-pressed={settings[option.key]} onClick={() => update({ ...settings, [option.key]: !settings[option.key] })}
                className={`min-h-12 rounded-md border px-3 py-2 text-sm font-semibold transition-colors ${settings[option.key] ? "border-navy-800 bg-navy-800 text-white" : "border-navy-800/20 hover:bg-foam"}`}>
                {option.label}
              </button>
            ))}
            <button type="button" onClick={() => update(empty)} className="min-h-12 rounded-md border border-navy-800/20 px-3 py-2 text-sm font-semibold hover:bg-foam">איפוס</button>
          </div>
        </section>
      </div>

      {whatsapp ? (
        <a href={whatsapp} target="_blank" rel="noopener noreferrer" aria-label="יצירת קשר בוואטסאפ (נפתח בלשונית חדשה)" className={`${control} bg-[#1a9e4f] text-white`}>
          <BrandIcon name="whatsapp" className="relative size-5" />
        </a>
      ) : null}
    </div>
  );
}
