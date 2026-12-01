import type { ImageValue } from "@/lib/content/fields";
import type { SiteContent } from "@/lib/content/model";
import { contactHref, routes, slugify } from "@/lib/links";

/** What every card with a content window has in common. */
export type Detail = { title: string; text: string; image: ImageValue; heroImage: ImageValue; lead: string; body: string; highlights: string[]; bestTime: string; gallery: ImageValue[] };

/** A card opens a content window only once something was written for it. */
export const hasDetail = (item: Detail) => Boolean(slugify(item.title) && (item.lead.trim() || item.body.trim() || item.highlights.length));

/** The window's address on its page: the card's name, so a link can open it directly (/vacations#אירופה). */
export const windowId = (title: string) => slugify(title);

/** On the card's own page: its window when it has one, otherwise the questionnaire with the subject filled in. */
export const cardHref = (item: Detail) => (hasDetail(item) ? `#${windowId(item.title)}` : contactHref(item.title));

/** The recommended ships, as cards (their name is the title). */
export const shipCards = (content: SiteContent) => content.cruises.ships.items.map((ship) => ({ ...ship, title: ship.name }));

/** Every group of cards with windows, by the page it lives on. */
function pageGroups(content: SiteContent): { route: string; items: Detail[] }[] {
  const { vacations, cruises } = content;
  return [
    { route: routes.vacations, items: [...vacations.types.items, ...vacations.israel.items, ...vacations.regions.items, ...vacations.inspiration.items] },
    { route: routes.cruises, items: [...cruises.types.items, ...shipCards(content), ...cruises.regions.items] },
  ];
}

/**
 * Home page cards: a card named like a category opens that category's window on its page.
 * "חופים ואיים" also finds "חופשות חופים ואיים". Anything else opens the questionnaire.
 */
export function windowHref(content: SiteContent, title: string): string {
  const wanted = [slugify(title), slugify(`חופשות ${title}`)];
  for (const group of pageGroups(content)) {
    const item = group.items.find((candidate) => hasDetail(candidate) && wanted.includes(slugify(candidate.title)));
    if (item) return `${group.route}#${windowId(item.title)}`;
  }
  return contactHref(title);
}
