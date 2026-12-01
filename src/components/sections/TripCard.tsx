import Image from "next/image";
import { useId, type ReactNode } from "react";
import { buttonClass } from "@/components/ui/Button";
import { dialogCopy, type TripCardData } from "@/content/shared";
import { whatsappDefaults, type WhatsappSettings } from "@/content/site";
import { buildWhatsappUrl } from "@/lib/whatsapp";
import { keepSeparator } from "@/lib/typography";
import styles from "./dialog-cards.module.css";
import { useWhatsapp } from "./WhatsappSettings";

/** WhatsApp link with one extra "label: value" line after the greeting (handoff-dev §2.3/4 template). `wa`: the
    published settings (server: getPublished("settings"); client: useWhatsapp()). */
export function whatsappRequestHref(label: string, value: string, wa: WhatsappSettings = whatsappDefaults): string {
  return buildWhatsappUrl(`${wa.whatsappGreeting}\n${label}: ${value}`, wa.whatsapp);
}

export function ExternalLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
      <span className="sr-only"> ({dialogCopy.newTab})</span>
    </a>
  );
}

/**
 * R5 (design-spec v2.4): a portrait source (height > width) in a 3/2 frame keeps its upper part (towers, faces).
 * A record may set its own `objectPosition`, which wins; the content type does not declare it yet, so it is read optionally.
 */
export function objectPosition(image: { width: number; height: number; objectPosition?: string }): string | undefined {
  return image.objectPosition ?? (image.height > image.width ? "50% 20%" : undefined);
}

/** Vacation photo frame (design-spec Imagery): 3/2, at most 720px and never wider than the source allows. */
const photoWidth = (width: number, height: number) => Math.min(720, width, Math.round(height * 1.5));

/** `ctaTopic` (E6-D5): the item's WhatsApp topic; empty = its title. */
type Props = { card: Omit<TripCardData, "group"> & { ctaTopic?: string }; headingLevel?: 3 | 4 | 5 };

/** A destination's details inside a vacation dialog (E5b: opened from its photo card, DialogItems). */
export function TripCard({ card, headingLevel = 4 }: Props) {
  const Heading = `h${headingLevel}` as const;
  // useId: card ids repeat across categories (austria, greece, uae, spain).
  const headingId = useId();
  const wa = useWhatsapp();
  const max = photoWidth(card.image.width, card.image.height);

  return (
    <article className={styles.card} aria-labelledby={headingId}>
      {/* Never upscaled: the tile is capped with its photo (design-spec Imagery). */}
      <div className={styles.media} style={{ maxInlineSize: max }}>
        <Image
          src={card.image.src}
          alt={card.image.alt}
          width={card.image.width}
          height={card.image.height}
          sizes={`(max-width: ${max}px) 100vw, ${max}px`}
          className={styles.photo}
          style={{ maxInlineSize: max, aspectRatio: "3 / 2", objectPosition: objectPosition(card.image) }}
        />
      </div>
      {/* E5b: the details view of a dialog card; the title (with the gold line) and the English name under the photo. */}
      <Heading id={headingId} className={styles.detailsTitle}>{keepSeparator(card.titleHe)}</Heading>
      {card.titleEn ? <p lang="en" className={styles.english}><bdi dir="ltr">{keepSeparator(card.titleEn)}</bdi></p> : null}
      <p>{card.summary}</p>
      {card.more ? (
        <details className={styles.more}>
          <summary className={styles.summary}>{dialogCopy.more}</summary>
          <p>{card.more.text}</p>
          {card.more.sources?.length ? (
            <ul className={styles.sources}>
              {card.more.sources.map((source) => (
                <li key={source.href}>
                  <ExternalLink href={source.href}><bdi>{source.label}</bdi></ExternalLink>
                </li>
              ))}
            </ul>
          ) : null}
        </details>
      ) : null}
      <ExternalLink href={whatsappRequestHref("יעד", card.ctaTopic?.trim() || card.titleHe, wa)} className={buttonClass("primary", styles.cta, "compact")}>
        {dialogCopy.tripCta}
      </ExternalLink>
    </article>
  );
}
