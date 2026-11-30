import type { SiteContent } from "@/lib/content/model";
import { slugify } from "@/lib/links";

export type Landing = SiteContent["landings"]["items"][number];

export const landingSlugs = (content: SiteContent) => [...new Set(content.landings.items.map((item) => slugify(item.title)).filter(Boolean))];

export function findLanding(content: SiteContent, rawSlug: string): Landing | null {
  let slug = rawSlug;
  try { slug = decodeURIComponent(rawSlug); } catch { /* Compare as given. */ }
  return content.landings.items.find((item) => slugify(item.title) === slug) ?? null;
}
