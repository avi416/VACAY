// The in-code content (src/content/*) mapped to the managed model (architecture-E4 §3): what the site shows while a
// collection was never managed, and the last fallback when a provider fails. Mapping moved from the E4-01b test.
// Protected by TS only (never stored); every managed list item gets `order` (array position) and `visible: true`.
import type { ImageRef } from "@/content/shared";
import { whatsappUrl, site } from "@/content/site";
import { whatsappGreeting } from "@/content/contact-fields";
import { defaultTitle } from "@/lib/seo";
import { homeHero, homeWhy } from "@/content/home";
import { aboutIntro } from "@/content/about";
import { faqItems } from "@/content/faq";
import { vacationTiles, topDestinations, vacationRegions, israelVacations, vacationsHero } from "@/content/vacations";
import { israelDialogs } from "@/content/dialogs/vacation-israel";
import { cruiseTiles, cruiseRoutes, cruiseTips, cruiseCompanies, alreadyAbroad, futureCruises, cruisesHero } from "@/content/cruises";
import { categoryPhotos, cruiseStylePhotos, routePhotos } from "@/lib/hires-media";
import { testimonials } from "@/content/testimonials";
import { inspirationTiles } from "@/content/destinations";
import { cruiseDialogs } from "@/content/dialogs/ships";
import { countries } from "@/content/dialogs/countries";
import { regions, inspiration } from "@/content/dialogs/regions";
import { dialog as city } from "@/content/dialogs/vacation-city";
import { dialog as beach } from "@/content/dialogs/vacation-beach";
import { dialog as ski } from "@/content/dialogs/vacation-ski";
import { dialog as couple } from "@/content/dialogs/vacation-couple";
import { dialog as family } from "@/content/dialogs/vacation-family";
import { dialog as event } from "@/content/dialogs/vacation-event";
import type { CruiseDialog, TripCardData, VacationDialog } from "@/content/shared";
import { pageDefaults } from "./pages-model";
import type { ContentMap, ManagedCruiseDialog, ManagedVacationDialog } from "./types";

const listed = <T extends object>(items: readonly T[], idOf?: (item: T, index: number) => string) =>
  // Items without `idOf` carry their own `id` (the schema test checks every default item has one).
  items.map((item, order) => ({ ...(idOf ? { id: idOf(item, order) } : {}), ...item, order, visible: true }) as T & { id: string; order: number; visible: boolean });

const vacationDialogs: Record<string, typeof city> = { city, beach, ski, couple, family, event };
const citySlug: Record<string, string> = {
  "ברצלונה": "barcelona", "רומא": "rome", "מיאמי": "miami", "סינגפור": "singapore", "ונקובר": "vancouver",
  "אתונה (פיראוס)": "athens", "אורלנדו (פורט קנברל)": "orlando", "סיאטל": "seattle",
};

// The small in-code tile images are not carried where a hires mapping exists (E4-04b): the page shows the mapped
// photo, and an image the owner sets on the item wins over it (withPhotos).

/** The Israel placeholder is a `data:` URL: it stays in code, so the managed entries have no image. */
const withoutPlaceholder = (dialog: (typeof israelDialogs)[string]) => ({
  ...dialog,
  cards: dialog.cards.map(({ image, ...card }) => (image.src.startsWith("data:") ? card : { ...card, image })),
});

/** E6 U-B §2.1: a stable id per today's group label ("" = the one unnamed group). */
export const GROUP_IDS: Record<string, string> = {
  "": "all", "צרפת": "france", "בולגריה": "bulgaria", "אוסטריה": "austria", "איטליה": "italy", "שווייץ": "switzerland",
  "אנדורה": "andorra", "גאורגיה": "georgia", "קנדה": "canada", "יפן": "japan",
};

/** A v1 window (`cards` with an optional `group`, a dialog `request`). */
export type CardsDialog = Omit<VacationDialog, "cards" | "request"> & { request?: string; cards: readonly (Omit<TripCardData, "image"> & { image?: ImageRef })[] };

/**
 * A v1 window as groups -> entries, in the order DialogTiles.groupCards shows today (first-seen group order, card order
 * inside). `request` is dropped (E6-D5: the topic is per entry; absent = titleHe, today's behaviour). A label without an
 * id throws unless `fallbackId` is given (the upgrade of stored data: an owner-typed group label is kept, not lost).
 */
export function toGroups({ cards, ...source }: CardsDialog, fallbackId?: (index: number) => string): ManagedVacationDialog {
  const dialog = { ...source };
  delete dialog.request;
  const labels = [...new Set(cards.map((card) => card.group ?? ""))];
  const groups = labels.map((label, order) => {
    const id = Object.hasOwn(GROUP_IDS, label) ? GROUP_IDS[label] : fallbackId?.(order);
    if (id === undefined) throw new Error(`content defaults: no group id for "${label}"`);
    const entries = cards
      .filter((card) => (card.group ?? "") === label)
      .map((card, index) => {
        const entry = { ...card, order: index, visible: true };
        delete entry.group;
        return entry;
      });
    return { id, title: label, entries, order, visible: true };
  });
  return { ...dialog, groups };
}

/** v1 ships as Items (array order, visible). */
export const toShips = (dialog: CruiseDialog): ManagedCruiseDialog => ({ ...dialog, ships: dialog.ships.map((ship, order) => ({ ...ship, order, visible: true })) });

function required<T>(value: T | undefined, what: string): T {
  if (value === undefined) throw new Error(`content defaults: missing ${what}`);
  return value;
}

// The one copy of the page SEO (E4-04): the pages read it through getPublished("settings") in generateMetadata.
export const defaults: ContentMap = {
  settings: {
    whatsapp: whatsappUrl.slice(whatsappUrl.lastIndexOf("/") + 1),
    phoneDisplay: site.phone.display,
    whatsappGreeting,
    footerText: "כל הזכויות שמורות",
    seo: {
      home: { title: defaultTitle, description: "VACAY, סוכנות תיירות בוטיק לחופשות בארץ ובעולם ולקרוזים בהתאמה אישית. הכירו אותנו ואת השירותים: טיסות, מלונות, השכרת רכב, העברות, הופעות וחופשות סקי." },
      vacations: { title: vacationsHero.title, description: "חופשות בארץ ובעולם: עירוניות, חופים ואיים, סקי וחורף, זוגיות, משפחתיות והופעות ואירועים, יעדים והשראה. חוויות בלתי נשכחות, בהתאמה אישית." },
      cruises: { title: cruisesHero.title, description: "עולם הקרוזים: חוויית שייט בהתאמה אישית, בכל רחבי העולם. קרוזים לחברים, למשפחות, לזוגות ולאוהבי טבע, יוקרה ושקט, במגוון חברות שייט." },
      contact: { title: "צור קשר", description: "ספרו לנו על החופשה או הקרוז שאתם מתכננים, ונחזור אליכם עם הצעה מותאמת." },
    },
  },
  home: {
    // The owner's line break lives in the value (ruling (c)); the site splits it at "\n".
    hero: { title: homeHero.titleLines.join("\n"),subtitle: homeHero.intro, images: listed<ImageRef>(homeHero.slides, (_, i) => `slide-${i + 1}`) },
    about: { title: aboutIntro.title, paragraphs: [...aboutIntro.paragraphs] },
    why: { title: homeWhy.title, text: required(homeWhy.text, "home why text"), points: [...homeWhy.points] },
    // E4-D7: the LRM/RLM marks in the answers are kept.
    faq: listed(faqItems.map(({ q, a }) => ({ question: q, answer: a })), (_, i) => `faq-${i + 1}`),
  },
  vacationCategories: listed(
    vacationTiles.tiles.map(({ id, title, text, image }) => ({ id, title, text, ...(Object.hasOwn(categoryPhotos, id) ? {} : { image }), dialog: toGroups(required(vacationDialogs[id], `vacation-${id}`)) })),
  ),
  israelVacations: listed(
    israelVacations.tiles.map(({ id, title, text }) => ({ id, title, text, dialog: toGroups(withoutPlaceholder(required(israelDialogs[id], `israel ${id}`))) })),
  ),
  cruiseCategories: listed(
    cruiseTiles.tiles.map(({ id, title, text, image }) => ({ id, title, text, ...(Object.hasOwn(cruiseStylePhotos, id) ? {} : { image }), dialog: toShips(required(cruiseDialogs[id], `cruise-${id}`)) })),
  ),
  cruiseExtras: {
    routes: listed(cruiseRoutes.tiles.map(({ id, title, text }) => ({ id, title, text: required(text, `route ${id} text`), image: required(routePhotos[id], `route ${id}`), topic: title }))),
    tips: listed(cruiseTips.items, (_, i) => `tip-${i + 1}`),
    companies: listed(
      cruiseCompanies.links.map(({ label, href, logo, description }) => ({ id: label.toLowerCase().replace(/ /g, "-"), name: label, url: href, ...(logo ? { logo } : {}), ...(description ? { description } : {}) })),
    ),
    alreadyAbroad: { text: alreadyAbroad.text, cities: listed(alreadyAbroad.cities.map((name) => ({ id: required(citySlug[name], name), name }))) },
    futureCruises: listed(futureCruises.items, (_, i) => `future-${i + 1}`),
  },
  places: listed([
    ...topDestinations.chips.map(({ label, dialog }) => {
      const id = dialog.replace("country-", "");
      return { id, kind: "chip" as const, label, dialog: required(countries[id], `country ${id}`) };
    }),
    ...vacationRegions.tiles.map(({ id, title, text }) => ({ id, kind: "region" as const, label: title, text: required(text, `region ${id} text`), dialog: required(regions[id], `region ${id}`) })),
    ...inspirationTiles.tiles.map(({ id, title }) => ({ id, kind: "inspiration" as const, label: title, dialog: required(inspiration[id], `inspiration ${id}`) })),
  ]),
  testimonials: listed(testimonials),
  ...pageDefaults,
};
