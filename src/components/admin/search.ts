import type { Field } from "@/lib/content/fields";
import { siteModel, type SectionKey, type SiteContent } from "@/lib/content/model";

export type Hit = { section: SectionKey; keys: string[]; where: string; text: string };

/** Every piece of text on the site with the way to reach it in the admin, so an editor can find a sentence by typing part of it. */
export function findText(content: SiteContent, query: string, limit = 12): Hit[] {
  const wanted = query.trim().toLowerCase();
  if (wanted.length < 2) return [];
  const hits: Hit[] = [];
  const walk = (field: Field, value: unknown, section: SectionKey, keys: string[], labels: string[]) => {
    if (hits.length >= limit) return;
    if (field.kind === "text") {
      const text = value as string;
      if (text.toLowerCase().includes(wanted)) hits.push({ section, keys, where: labels.join(" › "), text });
    } else if (field.kind === "image") {
      const alt = (value as { alt: string }).alt;
      if (alt.toLowerCase().includes(wanted)) hits.push({ section, keys, where: labels.join(" › "), text: `תמונה: ${alt}` });
    } else if (field.kind === "group") {
      for (const [key, child] of Object.entries(field.fields as Record<string, Field>)) walk(child, (value as Record<string, unknown>)[key], section, [...keys, key], [...labels, child.label]);
    } else if (field.kind === "list") {
      (value as unknown[]).forEach((item, index) => walk(field.item, item, section, [...keys, String(index)], [...labels, `${field.itemName} ${index + 1}`]));
    }
  };
  for (const [section, field] of Object.entries(siteModel.fields) as [SectionKey, Field][]) walk(field, content[section], section, [], [field.label]);
  return hits;
}
