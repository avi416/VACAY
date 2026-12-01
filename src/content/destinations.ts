// `/destinations` content, verbatim from the client demo (#destinations). Dialog data: `dialogs/regions.ts`.
import { contactHref, quizLabel, type CtaContent, type PageHeroContent, type Tile } from "./shared";

export const destinationsHero: PageHeroContent = {
  title: "יעדים והשראה",
  intro: "רעיונות ומסלולים לחופשה הבאה שלכם",
  // Owner 2026-11-30: the first slide of the framed hero (in no other hero, nowhere else on this page; decorative under the h1).
  image: { src: "/images/hero/home-maldives-villas.webp", alt: "", width: 1920, height: 1440 },
};

/** Photos: `inspirationPhotos` in lib/hires-media (owner 2026-11-30). The regions row is shared with /vacations. */
export const inspirationTiles: { title: string; intro: string; tiles: Omit<Tile, "image">[] } = {
  title: "השראה לחופשה הבאה שלכם",
  // DRAFT copy, pending owner approval
  intro: "שישה סגנונות של חופשה, וכל אחד מהם מתחיל ביעד אחד. משם נבנה יחד את המסלול.",
  tiles: [
    { id: "boutique", title: "חופשות בוטיק", dialog: "region-boutique" },
    { id: "nature", title: "טבע ונופים", dialog: "region-nature" },
    { id: "city-night", title: "ערים שוקקות חיים", dialog: "region-city-night" },
    { id: "cruise-city", title: "שילוב קרוז ועיר", dialog: "region-cruise-city" },
    { id: "islands", title: "איים וחופים", dialog: "region-islands" },
    { id: "winter", title: "חופשות חורף", dialog: "region-winter" },
  ],
};

export const destinationsCta: CtaContent = {
  title: "מחפשים רעיון מיוחד לחופשה?",
  action: { label: quizLabel, href: contactHref("חופשה בחו״ל") },
};
