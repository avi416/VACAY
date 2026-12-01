import Image from "next/image";
import type { ImageRef, Link } from "@/content/shared";
import { ButtonLink } from "./Button";
import styles from "./feature-card.module.css";

/** Both cards carry their world's logo, so the twins align (design-spec v2.3 N4, replaces v2.2 M5). */
const LOGOS = {
  vacay: { src: "/images/logo/logo-vacay-v2.png", alt: "VACAY", width: 465, height: 112 },
  cruises: { src: "/images/logo/logo-cruises-v2.png", alt: "VACAY CRUISES", width: 640, height: 175 },
} as const;

/** Feature media frame is 16:9 (design-spec v2.2 S2). */
const RATIO = 16 / 9;

export type FeatureCardProps = { title: string; logo: keyof typeof LOGOS; image: ImageRef; action: Link; level?: 2 | 3 };

/**
 * A home feature card (design-spec v2.2 S2, v2.3 N4/N5): a sharp photo (IMG-HIRES), then the logo, the title and the button. The rows (media · logo · title · CTA) are a subgrid of the card
 * list, so both cards line up; the card is its own container: horizontal from 48rem of card width.
 */
export function FeatureCard({ title, logo, image, action, level = 3 }: FeatureCardProps) {
  const Heading = `h${level}` as const;
  const mark = LOGOS[logo];
  return (
    <article className={styles.card}>
      <div className={styles.layout}>
        <div className={styles.media}>
          <Image
            src={image.src}
            alt=""
            width={image.width}
            height={image.height}
            sizes={`(max-width: ${image.width}px) 100vw, ${image.width}px`}
            className={styles.image}
            style={{ maxInlineSize: Math.min(image.width, Math.round(image.height * RATIO)) }}
          />
        </div>
        <Image src={mark.src} alt={mark.alt} width={mark.width} height={mark.height} sizes={`${mark.width}px`} className={styles.logo} style={{ maxInlineSize: mark.width }} />
        <Heading className={styles.title}>{title}</Heading>
        <ButtonLink href={action.href} className={styles.action}>{action.label}</ButtonLink>
      </div>
    </article>
  );
}

/** The feature cards: one per row, two side by side from a 55em list (design-spec v2.4 DF3-3); the wrapper is the query box. */
export function FeatureCards({ items, level }: { items: FeatureCardProps[]; level?: 2 | 3 }) {
  return (
    <div className={styles.features}>
      <ul className={styles.grid}>
        {items.map((item) => <li key={item.action.href} className={styles.item}><FeatureCard {...item} level={level ?? item.level} /></li>)}
      </ul>
    </div>
  );
}
