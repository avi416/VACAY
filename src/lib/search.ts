import type { SiteContent } from "@/lib/content/model";
import { detailHref } from "@/lib/details";
import { routes } from "@/lib/links";

export type SearchKind = "type" | "region" | "cruise" | "cruiseRegion" | "service" | "page" | "faq" | "line";
/** `keys`: the section and type a result belongs to, so "קרוז" also finds cruise styles whose own words never say it. */
export type SearchItem = { title: string; text: string; href: string; image: string; kind: SearchKind; keys: string; blob: string };

/** Hebrew-friendly comparison: no vowel marks, no punctuation, final letters folded into their regular form. */
export function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/[֑-ׇ]/g, "")
    .replace(/ך/g, "כ").replace(/ם/g, "מ").replace(/ן/g, "נ").replace(/ף/g, "פ").replace(/ץ/g, "צ")
    .replace(/["'״׳`.,:;!?()\-–—/\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Everything a visitor might look for, in one small list the browser can search instantly. */
export function buildSearchIndex(content: SiteContent): SearchItem[] {
  const items: SearchItem[] = [];
  const { navigation } = content.settings;
  const { search } = content.ui;
  const add = (item: Omit<SearchItem, "blob" | "keys">, keys: string[], extra: string[] = []) => {
    if (!item.title) return;
    const keyText = normalize(keys.join(" "));
    items.push({ ...item, keys: keyText, blob: normalize([item.title, item.text, keyText, ...extra].join(" ")) });
  };
  const details = [
    ...content.vacations.types.items.map((item) => ({ item, kind: "type" as const, base: routes.vacations, keys: [search.kindType, navigation.vacations] })),
    ...content.vacations.regions.items.map((item) => ({ item, kind: "region" as const, base: routes.vacations, keys: [search.kindRegion, navigation.vacations] })),
    ...content.cruises.types.items.map((item) => ({ item, kind: "cruise" as const, base: routes.cruises, keys: [search.kindCruise, navigation.cruises] })),
    ...content.cruises.regions.items.map((item) => ({ item, kind: "cruiseRegion" as const, base: routes.cruises, keys: [search.kindCruiseRegion, navigation.cruises] })),
    ...content.services.items.map((item) => ({ item, kind: "service" as const, base: routes.services, keys: [search.kindService, navigation.services] })),
  ];
  for (const { item, kind, base, keys } of details) {
    add({ title: item.title, text: item.text, href: detailHref(base, item), image: item.image.src, kind }, keys, [item.lead, ...item.highlights]);
  }
  const pages: [string, string, string, string][] = [
    [navigation.vacations, content.vacations.hero.subtitle, routes.vacations, content.vacations.hero.image.src],
    [navigation.cruises, content.cruises.hero.subtitle, routes.cruises, content.cruises.hero.image.src],
    [navigation.destinations, content.destinations.hero.subtitle, routes.destinations, content.destinations.hero.image.src],
    [navigation.services, content.services.intro, routes.services, ""],
    [navigation.about, content.about.hero.subtitle, routes.about, content.about.hero.image.src],
    [navigation.contact, content.contact.hero.subtitle, routes.contact, content.contact.hero.image.src],
  ];
  for (const [title, text, href, image] of pages) add({ title, text, href, image, kind: "page" }, [search.kindPage]);
  for (const line of content.cruises.lines.items) add({ title: line, text: content.cruises.lines.title, href: `${routes.cruises}#lines`, image: "", kind: "line" }, [search.kindLine, navigation.cruises]);
  for (const faq of content.home.faq.items) add({ title: faq.question, text: faq.answer.slice(0, 140), href: `${routes.home}#faq`, image: "", kind: "faq" }, [search.kindFaq], [faq.answer]);
  return items;
}

export function searchItems(items: SearchItem[], query: string, limit = 10): SearchItem[] {
  const wanted = normalize(query);
  if (wanted.length < 2) return [];
  const words = wanted.split(" ");
  // Best first: the words in the name, then in the short line under it or its section, then anywhere in the page. Questions come after pages at each level.
  const rank = (item: SearchItem) => {
    const title = normalize(item.title);
    const text = normalize(item.text);
    const level = title.startsWith(wanted) ? 0 : title.includes(wanted) ? 1 : words.every((word) => title.includes(word)) ? 2 : text.includes(wanted) || words.every((word) => item.keys.includes(word)) ? 3 : 4;
    return level * 2 + (item.kind === "faq" ? 1 : 0);
  };
  return items
    .filter((item) => words.every((word) => item.blob.includes(word)))
    .map((item) => ({ item, score: rank(item) }))
    .sort((a, b) => a.score - b.score)
    .slice(0, limit)
    .map(({ item }) => item);
}
