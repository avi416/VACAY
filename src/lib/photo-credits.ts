// The central photo-credits list (owner: no credit on any photo; the CC BY / BY-SA attribution lives once on
// /legal#photo-credits). Built from the content records, so a new credited photo joins the list by itself.
import type { Credit, ImageRef } from "@/content/shared";
import { homeHero } from "@/content/home";
import { heroJapanPhoto } from "@/content/vacations";
import { dialog as beach } from "@/content/dialogs/vacation-beach";
import { dialog as city } from "@/content/dialogs/vacation-city";
import { dialog as couple } from "@/content/dialogs/vacation-couple";
import { dialog as event } from "@/content/dialogs/vacation-event";
import { dialog as family } from "@/content/dialogs/vacation-family";
import { dialog as ski } from "@/content/dialogs/vacation-ski";
import { cruiseDialogs, ships } from "@/content/dialogs/ships";
import { countries } from "@/content/dialogs/countries";
import { inspiration, regions } from "@/content/dialogs/regions";

export type PhotoCredit = Credit & { src: string; label: string; lang?: "en" };

/** The hero slides after the first are decorative (alt=""), so they get a plain description. */
const HERO_LABEL = "תמונת פתיחה בעמוד הבית";

function entry(image: ImageRef, label: string, lang?: "en"): PhotoCredit[] {
  // Unsplash and the owner's own photos need no attribution; /legal covers Unsplash in one sentence, not as author-less rows.
  return image.credit && image.credit.author !== "Unsplash" && image.credit.author !== "owner" ? [{ ...image.credit, src: image.src, label, lang }] : [];
}

/** Every credited photo (hero slides, vacation cards, place dialogs, ships), one row per photo source, sorted by description. */
export function photoCredits(): PhotoCredit[] {
  const all = [
    ...homeHero.slides.flatMap((slide) => entry(slide, slide.alt || HERO_LABEL)),
    ...entry(heroJapanPhoto, heroJapanPhoto.alt),
    ...[city, beach, ski, couple, family, event].flatMap((dialog) => dialog.cards.flatMap((card) => entry(card.image, card.titleHe))),
    // updated 2026-12-01: countries stay credited - their files are served and the admin can show them again.
    ...[countries, regions, inspiration].flatMap((group) => Object.values(group).flatMap((place) => entry(place.image, place.title))),
    ...[...ships, ...Object.values(cruiseDialogs).flatMap((dialog) => dialog.ships)].flatMap((ship) => entry(ship.image, ship.name, "en")),
  ];
  // Tiles and feature cards reuse these records by reference (lib/hires-media), so they are covered here.
  const unique = [...new Map(all.map((item) => [item.sourceUrl ?? item.src, item])).values()];
  const collator = new Intl.Collator("he");
  return unique.sort((a, b) => collator.compare(a.label, b.label));
}
