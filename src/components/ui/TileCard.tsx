"use client";

import Image from "next/image";
import Link from "next/link";
import { objectPosition } from "@/components/sections/TripCard";
import type { ImageRef } from "@/content/shared";
import { ButtonArrow, buttonClass } from "./Button";
import styles from "./tile-card.module.css";
import { mediaCap } from "./tile-media";

export type HeadingLevel = 2 | 3 | 4;
/**
 * "tile": a small image on a passe-partout above the text (regions, v2.3 N3). "thumb": horizontal card with a 128px 3:2
 * thumbnail (v2.2 S3). "photo": a sharp IMG-HIRES photo, 3:2 cover at the card width.
 */
export type TileVariant = "tile" | "thumb" | "photo";

/** The inspiration thumbnail: 3:2 at 128px (design-spec v2.2 S3). */
const THUMB = { width: 128, ratio: 1.5 };

type Action = { href: string; onOpen?: never } | { onOpen: () => void; href?: never };
type Heading = `h${HeadingLevel}`;

export type TileCardProps = {
  title: string;
  text?: string;
  image: ImageRef;
  /** Heading level of the title inside the page outline. */
  level?: HeadingLevel;
  variant?: TileVariant;
  /** "photo" only (client update 2026-12-02): the text under the photo, on the white card; the title stays on the photo. */
  textBelow?: boolean;
} & Action;

/** The card's one action, inside its heading: navigation is a <Link>, opening a dialog is a <button>. */
function TileTitle({ heading: Tag, title, hasArrow, ...action }: { heading: Heading; title: string; hasArrow: boolean } & Action) {
  const label = hasArrow ? <><span>{title}</span><span className={styles.arrow}><ButtonArrow /></span></> : title;
  return (
    <Tag className={styles.title}>
      {action.href !== undefined ? (
        <Link href={action.href} className={styles.action}>{label}</Link>
      ) : (
        <button type="button" aria-haspopup="dialog" onClick={action.onOpen} className={buttonClass("bare", styles.action)}>{label}</button>
      )}
    </Tag>
  );
}

/**
 * One tile: image, heading and optional text. The action's ::after covers the card, so the whole card is one target.
 * In a TileGrid the "tile" image width is `--grid-media-max`, so all mats of a grid show the same size.
 * "photo" (IMG-HIRES, site-cubes-spec §2): a full-bleed photo cube; the white title (and its short text, if any) sits on a
 * deep-blue fade at the bottom of the photo (owner 2026-11-30: the category tiles look like the home explore row). F13 per page and per tile: tests/hires-media.test.mjs. Photo credits are listed once on /legal#photo-credits, never on the card (owner).
 * Client leaf: an `onOpen` tile is rendered from a client parent (the dialog controller).
 */
export function TileCard({ title, text, image, level = 3, variant = "tile", textBelow = false, ...action }: TileCardProps) {
  const heading: Heading = `h${level}`;
  // site-cubes-spec §2: a photo tile carries its title (and text) on a fade at the bottom of the photo.
  const isOverlay = variant === "photo";
  const body = (
    <div className={styles.body}>
      <TileTitle heading={heading} title={title} hasArrow={isOverlay} {...action} />
      {text ? <p className={styles.text}>{text}</p> : null}
    </div>
  );
  if (variant === "photo" && textBelow) {
    // The photo and the title share one grid cell (no positioned box between the card and the action), so the action's
    // ::after still covers the whole card: one target, the text under the photo included.
    return (
      <article className={`${styles.card} ${styles.captioned}`}>
        <div className={styles.figure}>
          <Image src={image.src} alt="" width={image.width} height={image.height} sizes="(max-width: 40rem) 66vw, 20rem" className={styles.photo} style={{ maxInlineSize: image.width, objectPosition: objectPosition(image) }} />
          <div className={styles.body}>
            <TileTitle heading={heading} title={title} hasArrow {...action} />
          </div>
        </div>
        {text ? <p className={styles.caption}>{text}</p> : null}
      </article>
    );
  }
  if (variant === "photo") {
    return (
      <article className={`${styles.card} ${styles.photoCard}${isOverlay ? ` ${styles.overlay}` : ""}`}>
        <Image src={image.src} alt="" width={image.width} height={image.height} sizes="(max-width: 40rem) 66vw, 20rem" className={styles.photo} style={{ maxInlineSize: image.width, objectPosition: objectPosition(image) }} />
        {body}
      </article>
    );
  }
  const isThumb = variant === "thumb";
  const cap = isThumb ? Math.min(image.width, Math.round(image.height * THUMB.ratio), THUMB.width) : mediaCap(image);
  const photo = (
    <Image
      src={image.src}
      alt=""
      width={image.width}
      height={image.height}
      sizes={`${cap}px`}
      className={isThumb ? styles.thumb : styles.image}
      style={{ maxInlineSize: Math.min(image.width, cap) }}
    />
  );
  return (
    <article className={isThumb ? `${styles.card} ${styles.horizontal}` : styles.card}>
      {isThumb ? photo : <div className={styles.mat}>{photo}</div>}
      {body}
    </article>
  );
}
