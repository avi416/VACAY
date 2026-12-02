import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import { preconnect } from "react-dom";
import { DestinationRotator, type Destination } from "@/components/sections/DestinationRotator";
import { HeroSlider } from "@/components/ui/HeroSlider";
import { HeroVideo, type HeroVideoProps } from "./HeroVideo";
import { frameHeight, frameWidth } from "@/components/ui/hero-crop";
import { heroPhotos } from "@/content/home";
import type { ImageRef } from "@/content/shared";
import { vacationsCta, vacationsHero } from "@/content/vacations";
import home from "./home-hero.module.css";
import styles from "./vacations-hero.module.css";

/** Owner 2026-12-01: the hero photo the owner made for this page (content/vacations.ts). */
const image = vacationsHero.image;

/** The home hero's px caps: the header's logo tab is drawn for this cube (SiteHeader frameCap). */
const caps = { "--frame-max-w": `${frameWidth(heroPhotos)}px`, "--frame-max-h": `${frameHeight(heroPhotos)}px` } as CSSProperties;

/** The vacations hero (owner 2026-11-30): the home hero's framed composition, reused by class from home-hero.module.css
    (as ContactHero does): one fixed photo on the whole stage, the page heading and sub-line low at the inline-start, and
    one home world card in the bottom cut at the inline-end whose destination photos cross-fade. Below 52em: the photo
    with the heading, then the card. */
type Props = {
  id?: string;
  title?: string;
  intro?: string;
  photo?: ImageRef;
  /** A looping video over its poster instead of the fixed photo (cruises page, 2026-12). */
  video?: HeroVideoProps;
  /** E6 U-E1: the rotating destinations / ships, from the managed page content (`vacationsPage` / `cruisesPage` hero.cards). */
  cards: Destination[];
  href?: string;
  actionLabel?: string;
  /** The home HeroSlider on the stage instead of the one fixed photo (was /destinations, now a redirect; no caller). */
  slides?: ImageRef[];
  /** Its own card in the cut instead of the destination rotator (was /destinations; no caller). */
  card?: ReactNode;
};

/** Defaults: /vacations. /cruises passes its own heading, photo and ship cards (owner 2026-11-30: the same framed hero). */
export function VacationsHero({
  id = "vacations-title", title = vacationsHero.title, intro = vacationsHero.intro, photo = image,
  cards, href = vacationsCta.action.href, actionLabel = vacationsCta.action.label, slides, card, video,
}: Props) {
  // The video comes straight from the storage host (the photos come through the site's own image address), so the
  // connection to it is opened while the page is still loading, not when the video element appears.
  if (video?.file.startsWith("https://")) preconnect(new URL(video.file).origin);
  const cut = card ?? <DestinationRotator destinations={cards} href={href} actionLabel={actionLabel} />;
  return (
    <section aria-labelledby={id} className={`${home.hero} ${home.bright} ${styles.root}`} style={caps} data-framed-hero="">
      <div className={home.cube}>
        <div className={home.stage}>
          {slides ? null : video ? <HeroVideo {...video} /> : (
            <div className={styles.media}>
              <Image src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} sizes="100vw" loading="eager" fetchPriority="high" className={styles.photo} style={{ maxInlineSize: frameWidth([photo]) }} />
            </div>
          )}
          {/* Owner 2026-12-02: over the video there is no blue haze behind the heading; the text keeps a stronger shadow. */}
          <div className={video ? `${home.copy} ${styles.plain}` : home.copy}>
            <h1 id={id} className={home.headline}>{title}</h1>
            {intro ? <p className={home.sub}>{intro}</p> : null}
          </div>
          {slides ? (
            <HeroSlider slides={slides} label="מקומות בעולם" dockClassName={`${home.cut} ${styles.cut}`} toggleClassName={home.toggle}>{cut}</HeroSlider>
          ) : (
            <div className={`${home.cut} ${styles.cut}`}>{cut}</div>
          )}
        </div>
      </div>
    </section>
  );
}
