import Image from "next/image";
import { Fragment, type CSSProperties, type ReactNode } from "react";
import type { ImageRef } from "@/content/shared";
import styles from "./page-hero.module.css";
import motion from "@/components/ui/hero-motion.module.css";
import { heroCrop } from "@/components/ui/hero-crop";
import { cn, container, cube, cubeGap, gradientText, lead } from "@/lib/styles";

type PageHeroProps = {
  /** Two or three lines; the last one may hold an accent word (pass JSX). */
  title: ReactNode;
  intro?: ReactNode;
  actions?: ReactNode;
  /** A framed image beside the text (below it in a narrow container), capped at its natural width (QA-Q5). Without one the hero is text-led (S4). */
  image?: ImageRef;
  centered?: boolean;
  children?: ReactNode;
};

/**
 * Plain-text titles break after each sentence ("All projects. By field and type.").
 * A sentence ends after a word of 3+ letters, so "1. ", "Sr. ", "v2.0" and "וכו'." stay intact.
 * The space between lines keeps the H1 text readable as one string.
 */
function titleLines(title: ReactNode): ReactNode {
  if (typeof title !== "string") return title;
  const lines = title.split(/(?<=\p{L}{3}[.?!])\s+/u).filter(Boolean);
  return lines.length < 2 ? title : lines.map((line, index) => (
    <Fragment key={index}>{index ? " " : null}<span className={styles.line}>{line}</span></Fragment>
  ));
}

/** The shown width: the natural width, or the 2/1 crop of a picture with baked-in text (M4). */
const shownWidth = (image: ImageRef) => heroCrop(image)?.width ?? image.width;

/** The framed hero image (the LCP candidate, eager with high priority), an inner box of the cube. */
function HeroImage({ image }: { image: ImageRef }) {
  const crop = heroCrop(image);
  const width = shownWidth(image);
  return (
    <div className={cn(styles.frame, crop && styles.cropped, motion.visual)} style={{ maxInlineSize: width }}>
      <Image
        src={image.src}
        alt={image.alt}
        width={image.width}
        height={image.height}
        sizes={`(min-width: ${width + 40}px) ${width}px, 100vw`}
        loading="eager"
        fetchPriority="high"
        className={styles.image}
        style={crop ? { objectPosition: crop.position } : undefined}
      />
    </div>
  );
}

/** The hero of an inner page (site-cubes-spec §2): a low white cube with the metallic H1, lead and actions, and an optional framed image. */
export function PageHero({ title, intro, actions, image, centered = false, children }: PageHeroProps) {
  return (
    <section
      className={cn(styles.hero, container, cubeGap, image ? styles.withImage : styles.textOnly)}
      style={image ? ({ "--hero-image": `${shownWidth(image)}px` } as CSSProperties) : undefined}
    >
      <div className={cn(cube, styles.box)}><div className={styles.composition}>
        <div className={cn(styles.copy, motion.intro, centered && styles.centered)}>
          <h1 className={cn(styles.title, gradientText, centered && "mx-auto")}>
            {titleLines(title)}
          </h1>
          {intro ? <div className={cn(lead, styles.intro)}>{intro}</div> : null}
          {actions ? <div className={styles.actions}>{actions}</div> : null}
          {children ? <div className={styles.extra}>{children}</div> : null}
        </div>
        {image ? <HeroImage image={image} /> : null}
      </div></div>
    </section>
  );
}
