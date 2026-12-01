"use client";
// In-panel drill-down (architecture-E6 §3.1): category › window › group › item on one screen and one URL. Every level
// stays mounted (hidden when not current), so list state and the button that opened a level survive the way back.
// Each level starts at h3; focus moves to the new level's heading, and back returns it to the opener. Esc does nothing.
import { createContext, type ReactNode, useContext, useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/styles";
import { smallButton } from "./Fields";

type Level = { label: string; render: () => ReactNode; opener: HTMLElement | null };
export type DrillApi = {
  /** Opens a deeper level. `render` runs on every render: read data inside it by path (useEditor), not from captured values. */
  open: (label: string, render: () => ReactNode, opener?: HTMLElement | null) => void;
  /** Back to `depth` (0 = the root); default: one level up. */
  back: (depth?: number) => void;
  depth: number;
};

const DrillContext = createContext<DrillApi | null>(null);
export function useDrill(): DrillApi {
  const drill = useContext(DrillContext);
  if (!drill) throw new Error("useDrill outside <Drill>");
  return drill;
}

const SHIFT_PX = 12;
const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "reduce";

/** A short fade + slide toward the reading direction (forward from inline-end, back from inline-start); none when reduced. */
function slide(element: HTMLElement | null, forward: boolean) {
  if (!element?.animate || reducedMotion()) return;
  const rtl = getComputedStyle(element).direction === "rtl";
  const shift = (forward ? 1 : -1) * (rtl ? -1 : 1) * SHIFT_PX;
  element.animate([{ opacity: 0, transform: `translateX(${shift}px)` }, { opacity: 1, transform: "none" }], { duration: 200, easing: "cubic-bezier(.2, .7, .2, 1)" });
}

/** `quietRoot`: the root heading is for screen readers only (a Row above already shows the same title, P-D7). */
export function Drill({ label, children, quietRoot }: { label: string; children: ReactNode; quietRoot?: boolean }) {
  const uid = useId();
  const [stack, setStack] = useState<Level[]>([]);
  const [announce, setAnnounce] = useState("");
  const pending = useRef<{ target: HTMLElement | null; forward: boolean } | null>(null);
  const levels: Level[] = [{ label, render: () => children, opener: null }, ...stack];
  const depth = levels.length - 1;

  useEffect(() => {
    const move = pending.current;
    if (!move) return;
    pending.current = null;
    const target = move.target?.isConnected ? move.target : document.getElementById(`${uid}-heading-${depth}`);
    target?.focus();
    slide(document.getElementById(`${uid}-level-${depth}`), move.forward);
  });

  const api: DrillApi = {
    depth,
    open(next, render, opener = document.activeElement as HTMLElement | null) {
      setStack((previous) => [...previous, { label: next, render, opener }]);
      pending.current = { target: null, forward: true };
      setAnnounce(`עריכה: ${next}`);
    },
    back(to = depth - 1) {
      const target = Math.max(0, Math.min(to, depth));
      pending.current = { target: target < depth ? levels[target + 1].opener : null, forward: false };
      setStack((previous) => previous.slice(0, target));
      setAnnounce(target < depth ? `חזרה אל: ${levels[target].label}` : "");
    },
  };

  return (
    <DrillContext value={api}>
      <div className="flex flex-col gap-s">
        {depth > 0 && (
          <div className="flex flex-wrap items-center gap-xs">
            <nav aria-label="מיקום בעריכה">
              <ol className="flex flex-wrap items-center gap-3xs">
                {levels.map((level, index) => (
                  <li key={index} className="flex items-center gap-3xs">
                    {index > 0 && <span aria-hidden="true" className="text-muted">›</span>}
                    <button
                      type="button" className={cn(smallButton, index === depth && "font-bold")} data-hover-grow="false"
                      aria-current={index === depth ? "location" : undefined} onClick={() => api.back(index)}
                    >
                      {level.label}
                    </button>
                  </li>
                ))}
              </ol>
            </nav>
            <button type="button" className={smallButton} data-hover-grow="false" onClick={() => api.back()}>
              חזרה<span className="sr-only"> אל {levels[depth - 1].label}</span>
            </button>
          </div>
        )}
        <p aria-live="polite" className="sr-only">{announce}</p>
        {levels.map((level, index) => (
          <section key={index} id={`${uid}-level-${index}`} aria-labelledby={`${uid}-heading-${index}`} hidden={index !== depth} className="flex flex-col gap-s">
            <h3 id={`${uid}-heading-${index}`} tabIndex={-1} className={cn("text-h3 font-bold text-mist", quietRoot && index === 0 && "sr-only")}>{level.label}</h3>
            {level.render()}
          </section>
        ))}
      </div>
    </DrillContext>
  );
}
