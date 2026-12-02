// E6 U-A (architecture-E6 §2.2): the page content model, one key per admin tab, and its defaults. Every default is
// built by reference from the static content the site shows today (src/content/**, lib/hires-media), so nothing visible
// changes. Links stay in code: the owner edits text and topics, `contactHref(type, topic)` builds the URL.
// U-B wires these keys into ContentMap / CONTENT_KEYS / the schema.
import { contactAside, contactHero, inquiry, quickContact } from "@/content/contact";
import { alreadyAbroad, cruiseCompanies, cruiseRoutes, cruisesCta, cruisesHero, cruiseTiles, cruiseTips, futureCruises } from "@/content/cruises";
import { inspirationTiles } from "@/content/destinations";
import { dialog as beach } from "@/content/dialogs/vacation-beach";
import { dialog as city } from "@/content/dialogs/vacation-city";
import { dialog as ski } from "@/content/dialogs/vacation-ski";
import { ships } from "@/content/dialogs/ships";
import { faqTitle } from "@/content/faq";
import { homeExplore, homeFeatures, homeServices, homeWhy } from "@/content/home";
import { benefits, contactTypes, dialogCopy, services, type ContactType, type ContentIcon, type ImageRef, type VacationDialog } from "@/content/shared";
import { testimonialsSection } from "@/content/testimonials";
import { israelVacations, vacationRegions, vacationsCta, vacationsHero, vacationTiles } from "@/content/vacations";
import { aboutPhoto, featurePhotos, heroPhoto } from "@/lib/hires-media";
import type { Item } from "./types";

/** Band title + button label; the link stays in code. */
export type Cta = { title: string; action: string };
export type Heading = { title: string; intro?: string };
/** E6-D4: the hero's rotating destinations / ships are their own list, not picked from dialog items. 1..8. */
export type HeroCard = Item<{ name: string; image: ImageRef }>;
type FeatureCard = { title: string; action: string; image: ImageRef };
type PageHero = { title: string; intro: string; image: ImageRef; cards: HeroCard[]; action: string };

/** Cruises hero video (2026-12). `file`, not `src`: an object with a `src` is an image everywhere (alt rule, warm-up, the
 *  images screen). `poster` and `description` are required on publish (schema missingHeroVideo). */
export type HeroVideo = { file: string; type: "mp4" | "webm"; width: number; height: number; poster?: ImageRef; description?: string };

export type HomePage = {
  /** H3: logo + href stay in code. */
  features: { vacay: FeatureCard; cruises: FeatureCard };
  /** H4, 1..12. */
  services: Item<{ icon: ContentIcon; label: string; type: ContactType; topic: string }>[];
  /** H5-H6: no tile `image` = the site keeps `homeTilePhotos` (withPhotos). */
  explore: Heading & { tiles: Item<{ title: string; text?: string; image?: ImageRef; type: ContactType; topic: string }>[] };
  /** "כל מה שצריך לחופשה" (client update 2026-12-02). Optional: a document stored before it has none, and the read fills it
   *  from the defaults (repository `withAddedSections`). A tile with both dialog fields opens a window; else it leads to the form. */
  tripServices?: Heading & { tiles: Item<{ title: string; text?: string; image?: ImageRef; type: ContactType; topic: string; dialogTitle?: string; dialogText?: string }>[] };
  aboutImage: ImageRef;
  /** H10: the button label; the link is contactHref("חופשה בחו״ל"). */
  whyAction: string;
  faqTitle: string;
  /** H13, 1..6. */
  benefits: Item<{ icon: ContentIcon; text: string }>[];
};

export type VacationsPage = {
  hero: PageHero;
  headings: Record<"categories" | "israel" | "regions" | "inspiration" | "testimonials", Heading>;
  dialogNotice: string;
  cta: Cta;
};

export type CruisesPage = {
  /** `media` absent or "image": the photo, as before. "video": `video` plays over its poster. */
  hero: PageHero & { media?: "image" | "video"; video?: HeroVideo };
  headings: Record<"styles" | "routes" | "alreadyAbroad" | "future" | "companies" | "tips", Heading>;
  seasonsTitle: string;
  cruiseHelp: string;
  cta: Cta;
};

export type ContactPage = {
  hero: { title: string; intro: string; image: ImageRef; cardImage: ImageRef };
  form: { title: string; intro: string; submit: string };
  aside: { title: string; items: Item<{ text: string }>[]; action: string; message: string };
  quick: Heading & { topics: Item<{ label: string }>[] };
};

export type PagesMap = { homePage: HomePage; vacationsPage: VacationsPage; cruisesPage: CruisesPage; contactPage: ContactPage };

const listed = <T extends object>(items: readonly T[], idOf: (item: T, index: number) => string): Item<T>[] =>
  items.map((item, order) => ({ id: idOf(item, order), ...item, order, visible: true }));

/** The type and topic of a static contactHref(type, topic) link. */
function queryOf(href: string): { type: ContactType; topic: string } {
  const query = new URL(href, "https://local.invalid").searchParams;
  const type = contactTypes.find((item) => item === query.get("type"));
  const topic = query.get("topic");
  if (!type || !topic) throw new Error(`pages-model: ${href} has no contact type and topic.`);
  return { type, topic };
}

function feature(logo: "vacay" | "cruises"): FeatureCard {
  const found = homeFeatures.find((item) => item.logo === logo);
  if (!found) throw new Error(`pages-model: no home feature "${logo}".`);
  return { title: found.title, action: found.action.label, image: featurePhotos[logo] };
}

/** The opening rotation of /vacations (client update 2026-12-02: Bali left the site); the name is the part before " · ". */
function pick(dialog: VacationDialog, id: string): HeroCard {
  const found = dialog.cards.find((card) => card.id === id);
  if (!found) throw new Error(`pages-model: no card "${id}" in ${dialog.id}.`);
  return { id, name: found.titleHe.split(" · ")[0], image: found.image, order: 0, visible: true };
}

/** The same six ships as cruises/page.tsx (`heroShips`). */
function ship(id: string): HeroCard {
  const found = ships.find((item) => item.id === id);
  if (!found) throw new Error(`pages-model: no ship "${id}".`);
  return { id, name: found.name, image: found.image, order: 0, visible: true };
}

const ordered = (cards: HeroCard[]): HeroCard[] => cards.map((card, order) => ({ ...card, order }));
const heading = ({ title, intro }: { title: string; intro?: string }): Heading => (intro === undefined ? { title } : { title, intro });

const seychelles = beach.cards.find((card) => card.id === "beach-seychelles");
if (!seychelles) throw new Error("pages-model: no beach-seychelles card.");

export const pageDefaults: PagesMap = {
  homePage: {
    features: { vacay: feature("vacay"), cruises: feature("cruises") },
    services: listed(services.map(({ icon, label, href }) => ({ icon, label, ...queryOf(href) })), (item) => item.icon),
    explore: {
      title: homeExplore.title,
      intro: homeExplore.intro,
      tiles: homeExplore.tiles.map(({ id, title, text, href }, order) => ({ id, title, ...(text === undefined ? {} : { text }), ...queryOf(href ?? ""), order, visible: true })),
    },
    tripServices: {
      title: homeServices.title,
      intro: homeServices.intro,
      tiles: homeServices.tiles.map(({ id, title, text, href, dialogTitle, dialogText }, order) => ({
        id, title, ...(text === undefined ? {} : { text }), ...queryOf(href ?? ""), ...(dialogTitle && dialogText ? { dialogTitle, dialogText } : {}), order, visible: true,
      })),
    },
    aboutImage: aboutPhoto, // owner 2026-12-01: the planning photo beside the about text
    whyAction: homeWhy.action.label,
    faqTitle,
    benefits: listed(benefits, (item) => item.icon),
  },
  vacationsPage: {
    hero: {
      title: vacationsHero.title,
      intro: vacationsHero.intro,
      image: vacationsHero.image,
      cards: ordered([pick(beach, "beach-mexico"), pick(ski, "madonna"), pick(beach, "beach-bahamas"), pick(city, "austria")]),
      action: vacationsCta.action.label,
    },
    headings: {
      categories: heading(vacationTiles),
      israel: heading(israelVacations),
      regions: heading(vacationRegions),
      inspiration: heading(inspirationTiles),
      testimonials: heading(testimonialsSection),
    },
    dialogNotice: dialogCopy.vacationNotice,
    cta: { title: vacationsCta.title, action: vacationsCta.action.label },
  },
  cruisesPage: {
    hero: {
      title: cruisesHero.title,
      intro: cruisesHero.intro,
      image: cruisesHero.image,
      cards: ordered(["norwegian-bliss", "scarlet-lady", "celebrity-beyond", "viking-star", "celebrity-ascent", "explora-i"].map(ship)),
      action: cruisesCta.action.label,
    },
    headings: {
      styles: heading(cruiseTiles),
      routes: heading(cruiseRoutes),
      alreadyAbroad: heading(alreadyAbroad),
      future: heading(futureCruises),
      companies: heading(cruiseCompanies),
      tips: heading(cruiseTips),
    },
    seasonsTitle: dialogCopy.seasonsTitle,
    cruiseHelp: dialogCopy.cruiseHelp,
    cta: { title: cruisesCta.title, action: cruisesCta.action.label },
  },
  contactPage: {
    // The photos ContactHero.tsx shows (Lofoten, the Seychelles card), not contactHero.image (252px, unused).
    hero: { title: contactHero.title, intro: contactHero.intro, image: heroPhoto("/images/hero/home-lofoten.webp"), cardImage: seychelles.image },
    form: { title: inquiry.title, intro: inquiry.intro, submit: inquiry.submit },
    aside: {
      title: contactAside.title,
      items: listed(contactAside.items.map((text) => ({ text })), (_, index) => `item-${index + 1}`),
      action: contactAside.cta.label,
      message: contactAside.cta.message,
    },
    quick: {
      title: quickContact.title,
      intro: quickContact.intro,
      topics: listed(quickContact.topics.map((label) => ({ label })), (_, index) => `topic-${index + 1}`),
    },
  },
};
