import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import { ContactAside } from "@/components/contact/ContactAside";
import { heroPhotos } from "@/content/home";
import type { ContactPage } from "@/lib/content/pages-model";
import { frameHeight, frameWidth } from "@/components/ui/hero-crop";
import home from "./home-hero.module.css";
import styles from "./contact-hero.module.css";

/** The home hero's px caps: the header's logo tab is drawn for this cube (SiteHeader frameCap), so both heroes share them. */
const caps = { "--frame-max-w": `${frameWidth(heroPhotos)}px`, "--frame-max-h": `${frameHeight(heroPhotos)}px` } as CSSProperties;

/** E6 U-E2: `hero` is the managed `contactPage.hero`. Its defaults are the photos chosen 2026-11-30: Lofoten (1920px, the
    sharpest that fills the frame; hero-contact.webp is 252px) and the Seychelles beach for the details card. */
type Props = { hero: ContactPage["hero"]; form: ReactNode };

/** The contact hero (owner 2026-11-30): the home hero's cube, rounded photo stage, scrim, heading and cut, reused from
    home-hero.module.css (one design source); contact-hero.module.css only re-lays the cut as a tall panel at the
    inline-end that holds the form, with "נשמח לשמוע מכם" under the heading on the photo. Below 52em: the photo with the
    heading (~60svh), then the form and the aside on the page colour.
    shortcut: the stage is reused by class, not a shared FramedHero component, so the home hero (and its source-pinned
    tests) stays byte-identical; extract one if a third framed page appears. */
export function ContactHero({ hero, form }: Props) {
  const { title, intro, image, cardImage: cardPhoto } = hero;
  return (
    <section aria-labelledby="contact-title" className={`${home.hero} ${styles.root}`} style={caps} data-framed-hero="">
      <div className={`${home.cube} ${styles.cube}`}>
        <div className={`${home.stage} ${styles.stage}`}>
          <div className={styles.media}>
            <Image src={image.src} alt={image.alt} width={image.width} height={image.height} sizes="100vw" loading="eager" fetchPriority="high" className={styles.photo} style={{ maxInlineSize: frameWidth([image]) }} />
          </div>
          <div className={`${home.copy} ${styles.copy}`}>
            <h1 id="contact-title" className={home.headline}>{title}</h1>
            {intro ? <p className={home.sub}>{intro}</p> : null}
          </div>
          <div className={styles.card}>{form}</div>
          <div className={`${home.cut} ${styles.cut}`}>
            {/* One card in the home world-card look (photo, fades, the thin turquoise frame); not one link: it holds two. */}
            <div className={`${home.world} ${styles.detail}`}>
              <div className={home.panel}><ContactAside titleClassName={home.title} actionClassName={home.action} /></div>
              <Image src={cardPhoto.src} alt="" width={cardPhoto.width} height={cardPhoto.height} sizes="320px" className={home.photo} style={{ maxInlineSize: cardPhoto.width }} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
