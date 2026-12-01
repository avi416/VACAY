import Image from "next/image";
import { useId } from "react";
import { buttonClass } from "@/components/ui/Button";
import { dialogCopy, type ShipCardData } from "@/content/shared";
import { ExternalLink, whatsappRequestHref } from "./TripCard";
import styles from "./dialog-cards.module.css";
import { useWhatsapp } from "./WhatsappSettings";

/** Ship photo frame (design-spec Imagery): 16/9, at most 720px (photo-21 800x275 -> 489px). */
const photoWidth = (width: number, height: number) => Math.min(720, width, Math.round((height * 16) / 9));

type Props = { ship: ShipCardData; headingLevel?: 3 | 4 | 5 };

/** A ship card inside a cruise dialog: the company only (U4-1), the photo alt is the ship name. */
export function ShipCard({ ship, headingLevel = 4 }: Props) {
  const Heading = `h${headingLevel}` as const;
  const headingId = useId();
  const wa = useWhatsapp();
  const max = photoWidth(ship.image.width, ship.image.height);

  return (
    <article className={styles.card} aria-labelledby={headingId}>
      {/* Never upscaled: the tile is capped with its photo (design-spec Imagery). */}
      <div className={styles.media} style={{ maxInlineSize: max }}>
        <Image
          src={ship.image.src}
          alt={ship.name}
          width={ship.image.width}
          height={ship.image.height}
          sizes={`(max-width: ${max}px) 100vw, ${max}px`}
          className={styles.photo}
          style={{ maxInlineSize: max, aspectRatio: "16 / 9" }}
        />
      </div>
      {/* E5b: the details view of a ship card; the title (with the gold line) under the photo. */}
      <Heading id={headingId} className={styles.detailsTitle}><bdi lang="en">{ship.name}</bdi></Heading>
      <p lang="en" className={styles.english}><bdi dir="ltr">{ship.company}</bdi></p>
      <p>{ship.description}</p>
      <div className={styles.actions}>
        <ExternalLink href={whatsappRequestHref("קרוז", `${ship.name} (${ship.company})`, wa)} className={buttonClass("primary", styles.cta, "compact")}>
          {dialogCopy.shipCta}
        </ExternalLink>
        {ship.officialUrl ? <ExternalLink href={ship.officialUrl} className={styles.link}>{dialogCopy.shipOfficial}</ExternalLink> : null}
      </div>
    </article>
  );
}
