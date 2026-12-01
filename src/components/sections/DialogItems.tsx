"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ButtonArrow, buttonClass } from "@/components/ui/Button";
import type { ImageRef } from "@/content/shared";
import { objectPosition } from "./TripCard";
import styles from "./dialog-cards.module.css";

/** The in-dialog "back to the list" label (E5b, owner 2026-12-01). */
export const backLabel = "כל האפשרויות";

export type DialogItem = { key: string; title: ReactNode; text?: string; image: ImageRef; details: ReactNode };
export type DialogItemGroup = { id?: string; heading?: string; items: DialogItem[] };

const groupClass = "text-h4 leading-(--text-h4--line-height) font-extrabold text-mist";

/** A portrait 3:4 photo card (the page photo tiles' look): one <button> named by its visible title and text (WCAG 2.5.3). */
function ItemTile({ item, onOpen }: { item: DialogItem; onOpen: () => void }) {
  const titleId = useId();
  const textId = useId();
  return (
    <li>
      <button type="button" className={buttonClass("bare", styles.tile)} data-item={item.key} aria-labelledby={item.text ? `${titleId} ${textId}` : titleId} onClick={onOpen}>
        {/* sizes = the card width: 2 columns on phones, 3 from a ~44rem viewport, 4 (at most ~15rem) in the full-width dialog. */}
        <Image src={item.image.src} alt="" width={item.image.width} height={item.image.height} sizes="(min-width: 60rem) 15rem, (min-width: 44rem) 32vw, 50vw" className={styles.tilePhoto} style={{ objectPosition: objectPosition(item.image) }} />
        <span className={styles.tileBody}>
          <span className={styles.tileHead}>
            <span id={titleId} className={styles.tileTitle}>{item.title}</span>
            <span className={styles.tileArrow}><ButtonArrow /></span>
          </span>
          {/* A word break for text-based name checks (axe label-content-name-mismatch); a whitespace node is not a flex item. */}
          {item.text ? <>{" "}<span id={textId} className={styles.tileText}>{item.text}</span></> : null}
        </span>
      </button>
    </li>
  );
}

/**
 * E5b (owner 2026-12-01): the dialog's items as portrait photo cards per group; a card opens its details in the same
 * dialog (the grid view is replaced), and "כל האפשרויות" brings the grid back with focus on that card.
 * `before`/`after`: the dialog's own text around the grid (intro, notes), shown in the grid view only.
 */
export function DialogItems({ groups, before, after }: { groups: DialogItemGroup[]; before?: ReactNode; after?: ReactNode }) {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const lastKey = useRef<string | null>(null);
  const view = useRef<HTMLDivElement>(null);
  const changed = useRef(false);
  const item = openKey === null ? null : groups.flatMap((group) => group.items).find((entry) => entry.key === openKey) ?? null;

  useEffect(() => {
    const root = view.current;
    if (!changed.current || !root) return;
    changed.current = false;
    const scroller = root.closest("[data-dialog-scroll]");
    if (scroller) scroller.scrollTop = 0;
    if (openKey !== null) {
      const heading = root.querySelector<HTMLElement>("h4, h5");
      heading?.setAttribute("tabindex", "-1");
      heading?.focus();
    } else {
      [...root.querySelectorAll<HTMLElement>("button[data-item]")].find((button) => button.dataset.item === lastKey.current)?.focus();
    }
  }, [openKey]);

  function show(key: string | null) {
    if (key !== null) lastKey.current = key;
    changed.current = true;
    setOpenKey(key);
  }

  if (item) {
    return (
      <div key={`item-${item.key}`} ref={view} className={`grid gap-m ${styles.view} ${styles.forward}`}>
        <button type="button" className={buttonClass("ghost", styles.back, "compact")} onClick={() => show(null)}>
          <span className={styles.backArrow}><ButtonArrow /></span>
          {backLabel}
        </button>
        {item.details}
      </div>
    );
  }
  return (
    <div key="grid" ref={view} className={`grid gap-m ${styles.view}`}>
      {before}
      {/* E6 U-C: a group with no item is not shown. */}
      {groups.filter((group) => group.items.length > 0).map((group, index) => (
        <div key={group.id ?? index} className="grid gap-s">
          {group.heading ? <h4 className={groupClass}>{group.heading}</h4> : null}
          <ul className={styles.list}>
            {group.items.map((entry) => <ItemTile key={entry.key} item={entry} onOpen={() => show(entry.key)} />)}
          </ul>
        </div>
      ))}
      {after}
    </div>
  );
}
