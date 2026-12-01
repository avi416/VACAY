import Link from "next/link";
import { dialogCopy } from "@/content/shared";
import { buttonClass } from "./Button";
import styles from "./chip-list.module.css";

/** Chips share the outline filter button; chip-list.module.css adds the full-width chip look. */
const chip = buttonClass("outline", styles.chip, "filter");

/** A chip is a link (internal, or external in a new tab) or a button that opens a dialog; never both, never neither. */
export type ChipItem =
  | { label: string; href: string; /** New tab with rel="noopener noreferrer" and a hidden "opens in a new tab". */ external?: boolean; onOpen?: never }
  /** Opens a dialog; render the list from a client component when you use it. */
  | { label: string; onOpen: () => void; href?: never; external?: never };

/** Chip layouts (design-spec v2.2 M2): "six" = at most 3 columns, "eight" = 2 then 4 columns, "flow" = centred wrap. */
export type ChipLayout = "six" | "eight" | "flow";

/** A <ul> of chips: internal <Link>, external <a>, or a <button> that opens a dialog. */
export function ChipList({ items, layout = "six", className }: { items: ChipItem[]; layout?: ChipLayout; className?: string }) {
  const list = (
    <ul className={[styles.list, styles[layout], className].filter(Boolean).join(" ")}>
      {items.map((item, index) => (
        // The href is unique when present; labels may repeat, so buttons fall back to position.
        <li key={item.href ?? `${index}-${item.label}`}>
          {item.href && item.external ? (
            <a href={item.href} target="_blank" rel="noopener noreferrer" className={chip}>
              {item.label}<span className="sr-only"> ({dialogCopy.newTab})</span>
            </a>
          ) : item.href ? (
            <Link href={item.href} className={chip}>{item.label}</Link>
          ) : (
            <button type="button" aria-haspopup="dialog" onClick={item.onOpen} className={chip}>{item.label}</button>
          )}
        </li>
      ))}
    </ul>
  );
  // The eight-line grid switches on its own width, so it needs a container around the list.
  return layout === "eight" ? <div className={styles.frame}>{list}</div> : list;
}
