// "Find a sentence" in the admin (E6 PR-2 U-K, parallel admin §ב.4): every editable text, in the order the tabs show it.
// Pure: no React, no DOM.
import type { ContentKey, ContentMap } from "@/lib/content/types";

/** The admin tabs that hold text, with their content keys (same ids and keys as AREAS in areas.ts). */
export const SEARCH_TABS = {
  home: { label: "עמוד הבית", keys: ["home", "homePage"] },
  vacations: { label: "חופשות בארץ ובעולם", keys: ["vacationCategories", "israelVacations", "places", "testimonials", "vacationsPage"] },
  cruises: { label: "קרוזים", keys: ["cruiseCategories", "cruiseExtras", "cruisesPage"] },
  contact: { label: "צור קשר", keys: ["contactPage"] },
  business: { label: "פרטי העסק", keys: ["settings"] },
} as const satisfies Record<string, { label: string; keys: readonly ContentKey[] }>;
export type SearchTab = keyof typeof SEARCH_TABS;

export type SearchResult = { tab: SearchTab; key: ContentKey; path: (string | number)[]; label: string };

export const MIN_QUERY = 2;
const LABEL_MAX = 90;
// Strings no field edits: ids, file paths, enum values and photo credits.
// `file` and `media`: the hero video address and the image/video choice (cruises page).
const SKIP = new Set(["id", "src", "kind", "icon", "type", "author", "license", "licenseUrl", "sourceUrl", "file", "media"]);

/** Niqqud and cantillation dropped, every quote/geresh/gershayim one mark, whitespace collapsed, Latin lowercased. */
export function normalize(text: string): string {
  return text
    .replace(/[֑-ׇֽֿׁׂׅׄ]/g, "")
    .replace(/["'׳״‘’“”]/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

const clip = (text: string) => {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length > LABEL_MAX ? `${flat.slice(0, LABEL_MAX - 1)}…` : flat;
};

/** Every text that contains `query` (normalized); empty when the query is shorter than MIN_QUERY. */
export function findText(data: ContentMap, query: string): SearchResult[] {
  const needle = normalize(query);
  if (needle.length < MIN_QUERY) return [];
  const results: SearchResult[] = [];
  const walk = (tab: SearchTab, key: ContentKey, value: unknown, path: (string | number)[]) => {
    if (typeof value === "string") {
      if (normalize(value).includes(needle)) results.push({ tab, key, path, label: clip(value) });
    } else if (Array.isArray(value)) {
      value.forEach((item, index) => walk(tab, key, item, [...path, index]));
    } else if (value && typeof value === "object") {
      for (const [name, child] of Object.entries(value)) if (!SKIP.has(name)) walk(tab, key, child, [...path, name]);
    }
  };
  for (const [tab, { keys }] of Object.entries(SEARCH_TABS) as [SearchTab, (typeof SEARCH_TABS)[SearchTab]][]) {
    for (const key of keys) walk(tab, key, data[key], [key]);
  }
  return results;
}
