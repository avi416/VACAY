"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import type { IconName } from "@/lib/content/model";

type Item = { icon: IconName; title: string; href: string };

/**
 * The services moving slowly along a slightly tilted band, under their heading. It stops on hover, while a link in it
 * has keyboard focus, and with the pause button; it stands still for visitors who asked for less motion. Built like the reference design.
 */
export function ServiceStrip({ title, items }: { title?: string; items: Item[] }) {
  const [paused, setPaused] = useState(false);
  const id = useId();
  if (!items.length) return null;

  // Each run holds the list twice; the band moves one run's width and starts again, so the loop has no seam.
  const list = (copy: number) => (
    <ul className="sx-strip-list" aria-hidden={copy > 0 ? true : undefined} inert={copy > 0 ? true : undefined}>
      {items.map((item, index) => (
        <li key={index} className="sx-strip-item">
          {/* #name opens a content window on this page: a plain link, so the browser announces the change. */}
          {item.href.startsWith("#")
            ? <a href={item.href} tabIndex={copy > 0 ? -1 : undefined} className="sx-strip-link"><Icon name={item.icon} className="size-6" /><span>{item.title}</span></a>
            : <Link href={item.href} tabIndex={copy > 0 ? -1 : undefined} className="sx-strip-link"><Icon name={item.icon} className="size-6" /><span>{item.title}</span></Link>}
        </li>
      ))}
    </ul>
  );

  return (
    <section aria-labelledby={title ? `${id}-title` : undefined} aria-label={title ? undefined : "השירותים שלנו"} className="sx-strip">
      {title ? <h2 id={`${id}-title`} className="sx-strip-title">{title}</h2> : null}
      <div className="sx-strip-stage">
        <div className="sx-strip-rail">
          <button type="button" onClick={() => setPaused((value) => !value)} aria-controls={id} aria-pressed={paused} aria-label={paused ? "הפעלת התנועה" : "עצירת התנועה"} className="sx-strip-toggle">
            <span className="sx-strip-disk">
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                {paused ? <path d="M8 5v14l11-7z" fill="currentColor" /> : <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" />}
              </svg>
            </span>
          </button>
          <div className="sx-strip-band">
            <div id={id} data-paused={paused} className="sx-strip-track">
              <div className="sx-strip-run">{list(0)}{list(1)}</div>
              <div className="sx-strip-run" aria-hidden="true">{list(2)}{list(3)}</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
