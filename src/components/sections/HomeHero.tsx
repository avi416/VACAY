import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { heroPhotos, homeFeatures } from "@/content/home";
import { ButtonArrow } from "@/components/ui/Button";
import { HeroSlider } from "@/components/ui/HeroSlider";
import { frameHeight, frameWidth } from "@/components/ui/hero-crop";
import type { ContentMap } from "@/lib/content/types";
import styles from "./home-hero.module.css";

/** The worlds' logos (the files FeatureCard uses); never shown past their natural size. */
const LOGOS = {
  vacay: { src: "/images/logo/logo-vacay-v2.png", width: 465, height: 112 },
  cruises: { src: "/images/logo/logo-cruises-v2.png", width: 640, height: 175 },
} as const;

/** The home hero (hero-v4 structure, owner 2026-11-30): a white cube (the page colour, no shadow) around a rounded
    full-screen photo stage. The logo tab and the menu button are the SiteHeader's; the stage carries only the heading,
    low at the inline-start, and the bottom cut at the inline-end holds two small horizontal feature cards, one per
    world, each one link. The sub-line sits under the heading (owner, 2026-11-30).
    Layers (z, inside the stage): media 0, thread 2 (reserved), content and cuts 3; no scrim on home (.bright). */
export function HomeHero({ hero, features }: { hero: ContentMap["home"]["hero"]; features: ContentMap["homePage"]["features"] }) {
  // E6 U-D: each world's title, button text and photo are the managed `homePage.features`; the logo, the link and the
  // order stay in code (homeFeatures, owner 2026-11-30).
  const worlds = homeFeatures.map(({ logo, action }) => ({ ...features[logo], href: action.href, mark: LOGOS[logo] }));
  // Ruling (c): the owner's one optional line break lives in `title`. With it, one nowrap line each (the owner's look);
  // without it, the title wraps balanced.
  const titleLines = hero.title.split("\n");
  const broken = titleLines.length > 1;
  const { subtitle: intro, images: slides } = hero;
  const caps = { "--frame-max-w": `${frameWidth(heroPhotos)}px`, "--frame-max-h": `${frameHeight(heroPhotos)}px` } as CSSProperties;
  return (
    <section aria-labelledby="hero-title" className={`${styles.hero} ${styles.bright}`} style={caps}>
      <div className={styles.cube}>
        <div className={styles.stage}>
          <div className={styles.copy}>
            {broken ? (
              <h1 id="hero-title" className={styles.headline}>
                {titleLines.map((line, i) => <span key={i} className={styles.line}>{line}{i < titleLines.length - 1 ? " " : ""}</span>)}
              </h1>
            ) : (
              <h1 id="hero-title" className={`${styles.headline} text-balance`}>{hero.title}</h1>
            )}
            <p className={styles.sub}>{intro}</p>
          </div>
          <HeroSlider slides={slides} dockClassName={styles.cut} toggleClassName={styles.toggle}>
            <ul className={styles.worlds}>
              {worlds.map((world) => (
                <li key={world.href}>
                  <Link href={world.href} className={styles.world}>
                    <span className={styles.panel}>
                      <Image src={world.mark.src} alt="" width={world.mark.width} height={world.mark.height} sizes="240px" className={styles.logo} style={{ maxInlineSize: world.mark.width }} />
                      <span className={styles.title}>{world.title}</span>
                      <span className={styles.action}>{world.action}<ButtonArrow /></span>
                    </span>
                    <Image src={world.image.src} alt="" width={world.image.width} height={world.image.height} sizes="(min-width: 52em) 320px, 50vw" className={styles.photo} style={{ maxInlineSize: world.image.width }} />
                  </Link>
                </li>
              ))}
            </ul>
          </HeroSlider>
        </div>
      </div>
    </section>
  );
}
