"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { BedDouble, Bus, Car, Plane, Snowflake, Tickets, type LucideIcon } from "lucide-react";
import { services, type ContentIcon } from "@/content/shared";
import { buttonClass } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { container, cubeGap } from "@/lib/styles";
import styles from "./service-strip.module.css";

/** `id`: the managed item id (E6), the React key; the static default list has none, so its unique href is the key. */
type Item = { id?: string; icon: ContentIcon; label: string; href: string };

type ServiceStripProps = {
  /** Section heading (h2); without one the strip is a plain band. */
  title?: string;
  id?: string;
  items?: Item[];
};

/** Lucide icons in the band only (owner); any other content icon falls back to the site icon set. */
const LUCIDE: Partial<Record<ContentIcon, LucideIcon>> = { plane: Plane, bed: BedDouble, car: Car, bus: Bus, snow: Snowflake, ticket: Tickets };

function BandIcon({ name }: { name: ContentIcon }) {
  const Lucide = LUCIDE[name];
  return Lucide ? <Lucide size="1em" strokeWidth={2} aria-hidden="true" focusable="false" /> : <Icon name={name} className="size-[1em]" />;
}

/** One set of the six links. Only the first set is exposed; repeats fill the loop, hidden and out of the tab order. */
function List({ items, copy }: { items: Item[]; copy?: boolean }) {
  return (
    <ul className={styles.list} aria-hidden={copy || undefined} inert={copy || undefined}>
      {items.map(({ id, icon, label, href }) => (
        <li key={id ?? href} className={styles.item}>
          <Link href={href} className={styles.link} tabIndex={copy ? -1 : undefined}>
            <BandIcon name={icon} />
            <span>{label}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/**
 * The services as a full-width, slightly tilted band of large links, moving in a seamless loop (two identical runs,
 * each the services twice). Stops under reduced motion (static band, no button), on hover, while a link has focus,
 * and with the pause button above the band (WCAG 2.2.2).
 */
export function ServiceStrip({ title, id = "services-title", items = services }: ServiceStripProps) {
  const [paused, setPaused] = useState(false);
  const trackId = useId();
  // Without a title the band is a plain block, not an unnamed section.
  const Frame = title ? "section" : "div";
  return (
    <Frame aria-labelledby={title ? id : undefined} className={`${styles.frame} ${cubeGap}`}>
      {title && <h2 id={id} className={`${container} ${styles.title}`}>{title}</h2>}
      <div className={styles.stage}>
        {/* The rail carries the tilt, so the pause disc sits on the band axis at its inline end. */}
        <div className={styles.rail}>
          <button
            type="button"
            className={buttonClass("ghost", styles.toggle, "iconOnly")}
            aria-controls={trackId}
            aria-pressed={paused}
            // APG toggle: a constant label, only aria-pressed changes (DF3-4).
            aria-label="עצירת התנועה"
            onClick={() => setPaused((value) => !value)}
          >
            <span className={styles.disk}>
              <svg viewBox="0 0 16 16" className={styles.toggleIcon} aria-hidden="true" focusable="false">
                <path d={paused ? "M4 2.5v11L13 8z" : "M4 2.5h3v11H4zM9 2.5h3v11H9z"} fill="currentColor" />
              </svg>
            </span>
          </button>
          <div className={styles.band}>
            <div id={trackId} className={styles.track} data-paused={paused}>
              <div className={styles.run}>
                <List items={items} />
                <List items={items} copy />
              </div>
              <div className={styles.run}>
                <List items={items} copy />
                <List items={items} copy />
              </div>
            </div>
          </div>
        </div>
      </div>
    </Frame>
  );
}
