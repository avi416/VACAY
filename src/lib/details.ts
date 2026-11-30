import type { ImageValue } from "@/lib/content/fields";
import type { SiteContent } from "@/lib/content/model";
import { contactHref, routes, slugify } from "@/lib/links";

/** What every card with a detail page has in common. */
export type Detail = { title: string; text: string; image: ImageValue; heroImage: ImageValue; lead: string; body: string; highlights: string[]; bestTime: string; gallery: ImageValue[] };
export type DetailBase = typeof routes.vacations | typeof routes.cruises | typeof routes.services;

/** A card opens a detail page only once something was written for that page. */
export const hasDetail = (item: Detail) => Boolean(slugify(item.title) && (item.lead.trim() || item.body.trim()));

/** The detail page when there is one, otherwise the contact form with the subject filled in. */
export const detailHref = (base: DetailBase, item: Detail) => (hasDetail(item) ? `${base}/${slugify(item.title)}` : contactHref(item.title));

export function detailGroups(content: SiteContent, base: DetailBase): { label: string; items: Detail[] }[] {
  if (base === routes.services) return [{ label: content.services.title, items: content.services.items }];
  return base === routes.vacations
    ? [{ label: content.vacations.types.title, items: content.vacations.types.items }, { label: content.vacations.regions.title, items: content.vacations.regions.items }]
    : [{ label: content.cruises.types.title, items: content.cruises.types.items }, { label: content.cruises.regions.title, items: content.cruises.regions.items }];
}

export function findDetail(content: SiteContent, base: DetailBase, rawSlug: string): { item: Detail; siblings: Detail[] } | null {
  let slug = rawSlug;
  try { slug = decodeURIComponent(rawSlug); } catch { /* Already decoded, or not valid: compare as given. */ }
  for (const group of detailGroups(content, base)) {
    const item = group.items.find((candidate) => hasDetail(candidate) && slugify(candidate.title) === slug);
    if (item) return { item, siblings: group.items.filter((other) => other !== item && hasDetail(other)) };
  }
  return null;
}

export function detailSlugs(content: SiteContent, base: DetailBase): string[] {
  return [...new Set(detailGroups(content, base).flatMap((group) => group.items.filter(hasDetail).map((item) => slugify(item.title))))];
}

/** Home page cards: a card named like an existing detail page opens that page. */
export function hrefByTitle(content: SiteContent, title: string): string {
  const wanted = slugify(title);
  for (const base of [routes.vacations, routes.cruises, routes.services] as const) {
    for (const group of detailGroups(content, base)) {
      const item = group.items.find((candidate) => hasDetail(candidate) && slugify(candidate.title) === wanted);
      if (item) return `${base}/${wanted}`;
    }
  }
  return contactHref(title);
}
