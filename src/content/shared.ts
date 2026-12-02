// Content types (handoff-dev §2.2) and copy shared by several pages. Text is verbatim from the client demo.

export type Credit = { author: string; license: string; licenseUrl?: string; sourceUrl?: string };
export type ImageRef = { src: string; alt: string; width: number; height: number; credit?: Credit };

export type DialogId = `vacation-${string}` | `country-${string}` | `cruise-${string}` | `region-${string}` | `service-${string}`;

/** A home service window (client update 2026-12-02): its own title and text; `href` is where its button leads (/contact prefilled). */
export type ServiceDialog = { title: string; text: string; href: string };

/** `href` xor `dialog`. */
export type Tile = { id: string; title: string; text?: string; image: ImageRef; href?: string; dialog?: DialogId };

export type TripCardData = {
  id: string;
  titleHe: string;
  titleEn?: string;
  summary: string;
  more?: { text: string; sources?: { label: string; href: string }[] };
  image: ImageRef;
  /** Ski only: the country the resort is grouped under. */
  group?: string;
};

/** The demo has one field for the cruise line (`linesByShip`); it is `company`. `line` stays optional until the data has a separate value. */
export type ShipCardData = { id: string; name: string; company: string; line?: string; description: string; image: ImageRef; officialUrl?: string };

export type VacationDialog = {
  id: DialogId;
  title: string;
  intro: string;
  /** Topic sent in the WhatsApp request. */
  request: string;
  noteTitle?: string;
  note?: string;
  extra?: string;
  cards: TripCardData[];
};
export type CruiseDialog = { id: DialogId; intro: string; seasons: string; ships: ShipCardData[] };
export type PlaceDialog = { id: DialogId; title: string; text: string; image: ImageRef };

/** Icons the content asks for; `Icon` gains them in U5. */
export type ContentIcon = "plane" | "bed" | "car" | "bus" | "ticket" | "snow" | "globe" | "ship" | "gem" | "award";

export type Link = { label: string; href: string };
export type PageHeroContent = { title: string; intro: string; image: ImageRef };
export type CtaContent = { title: string; text?: string; action: Link };

export const contactTypes = ["חופשה בחו״ל", "קרוז", "קרוז מאורגן", "קרוז כשר", "קרוז בשילוב טיול קיים"] as const;
export type ContactType = (typeof contactTypes)[number];

/** `/contact` prefilled from `?type=&topic=` (read client-side in U7). */
export function contactHref(type?: ContactType, topic?: string): string {
  const query = [type && `type=${encodeURIComponent(type)}`, topic && `topic=${encodeURIComponent(topic)}`].filter(Boolean).join("&");
  return query ? `/contact?${query}` : "/contact";
}

export const benefits: { icon: ContentIcon; text: string }[] = [
  { icon: "award", text: "אמינות וביטחון" },
  { icon: "gem", text: "התאמה אישית לכל חופשה" },
  { icon: "ship", text: "מומחיות בקרוזים" },
  { icon: "globe", text: "שירות אישי וליווי מלא" },
];

export const services: { icon: ContentIcon; label: string; href: string }[] = [
  { icon: "plane", label: "טיסות", href: contactHref("חופשה בחו״ל", "טיסות") },
  { icon: "bed", label: "מלונות", href: contactHref("חופשה בחו״ל", "מלונות") },
  { icon: "car", label: "השכרת רכב", href: contactHref("חופשה בחו״ל", "השכרת רכב") },
  { icon: "bus", label: "העברות", href: contactHref("חופשה בחו״ל", "העברות") },
  { icon: "ticket", label: "הופעות וכדורגל", href: contactHref("חופשה בחו״ל", "הופעות וכדורגל") },
  { icon: "snow", label: "חופשות סקי", href: contactHref("חופשה בחו״ל", "חופשות סקי") },
];

export const quizLabel = "לטופס ההתאמה";

/** Copy inside the dialogs. */
export const dialogCopy = {
  close: "סגירת החלון",
  more: "עוד על החוויה",
  // CNT-4 fallback: the full label (~15em + 2×--space-s) wraps in the 216px dialog content at 320px (CNT-4, w2-content).
  tripCta: "להצעה בוואטסאפ",
  shipCta: "להצעה לקרוז הזה בוואטסאפ",
  placeCta: "להצעה אישית בוואטסאפ",
  serviceCta: "בקשו הצעה מותאמת",
  shipOfficial: "מידע רשמי מחברת השייט",
  photoLicense: "רישיון התמונה",
  seasonsTitle: "יעדים, עונות ונמלי יציאה",
  cruiseHelp: "לא בטוחים מה מתאים לכם? אנחנו כאן כדי למצוא את הקרוז שלכם.",
  vacationNotice: "היעדים והחוויות המוצגים באתר נועדו להשראה בלבד. כל חופשה נבנית בהתאמה אישית, בכפוף לזמינות ולתנאי הספקים.",
  newTab: "נפתח בלשונית חדשה",
} as const;

/** Shared images (natural sizes read from the WebP headers). */
export const images = {
  map: { src: "/images/cards/map.webp", alt: "", width: 545, height: 164 },
  beach: { src: "/images/cards/beach.webp", alt: "", width: 230, height: 214 },
  ship: { src: "/images/cards/ship.webp", alt: "", width: 263, height: 219 },
} satisfies Record<string, ImageRef>;
