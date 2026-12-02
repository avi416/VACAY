import type { CSSProperties } from "react";
import type { DialogId, Tile } from "@/content/shared";
import { TileCard, type HeadingLevel, type TileVariant } from "@/components/ui/TileCard";
import { mediaCap } from "@/components/ui/tile-media";
import styles from "./tile-grid.module.css";

type TileGridProps = {
  tiles: Tile[];
  level?: HeadingLevel;
  /** "thumb": horizontal cards with a 128px thumbnail (inspiration, design-spec v2.2 S3). */
  variant?: TileVariant;
  /** Required when a tile opens a dialog; then render the grid from a client component. */
  onOpen?: (dialog: DialogId) => void;
  /** "row" (home explore, owner 2026-11-30): five equal portrait tiles in one row at the hero cube's width; a snap scroller when narrow. */
  layout?: "row";
  /** "below" (photo tiles, client update 2026-12-02): the text under the photo on the white card, not on the photo. */
  text?: "below";
};

/**
 * Image cards (design-spec v2.2 M1/M2, v2.3 N3/IMG-HIRES): photo cards use the 1 / 1+2+2 / 5 layout for five tiles,
 * else the at-most-3-columns rule; mat tiles the centred N3 grid. `--grid-media-max` is the narrowest image cap in
 * the grid, so every mat shows the same image size.
 * Contract: an `href` tile renders anywhere (a server component is fine); a `dialog` tile needs `onOpen`,
 * so a grid with dialog tiles must render from a client component. A dialog tile without `onOpen` throws.
 * E6: any count the content allows renders, never throws (E6 review H2): none renders nothing, five use the bento,
 * any other count the fluid at-most-3 columns grid (.six), which wraps from seven on. Pages hide an empty section.
 */
export function TileGrid({ tiles, level = 3, variant = "tile", onOpen, layout, text: textPlace }: TileGridProps) {
  if (tiles.length === 0) return null;
  // "tile" (small images on mats, the regions) is the centred at-most-3×20rem grid (v2.3 N3); photo cards fill their tracks.
  const grid = layout === "row" ? styles.row : variant === "thumb" ? styles.thumbs : variant === "tile" ? styles.mats : tiles.length === 5 ? styles.five : styles.six;
  const mediaMax = { "--grid-media-max": `${Math.min(...tiles.map(({ image }) => mediaCap(image)))}px` } as CSSProperties;
  return (
    <div className={layout === "row" ? `${styles.frame} ${styles.bleed}` : styles.frame}>
      <ul className={`${styles.grid} ${grid}${textPlace === "below" ? ` ${styles.captioned}` : ""}`} style={mediaMax}>
        {tiles.map(({ id, title, text, image, href, dialog }) => {
          const card = { title, text, image, level, variant, textBelow: textPlace === "below" };
          if (href) return <li key={id}><TileCard {...card} href={href} /></li>;
          if (!dialog || !onOpen) throw new Error(`Tile "${id}" needs an href, or a dialog and an onOpen handler.`);
          return <li key={id}><TileCard {...card} onOpen={() => onOpen(dialog)} /></li>;
        })}
      </ul>
    </div>
  );
}
