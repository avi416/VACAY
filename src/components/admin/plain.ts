// Plain-Hebrew names for the admin (P-D7): a content key, a validator path (`vacationCategories[2].image.alt`), a date.
// Pure: no React, no DOM.
import type { ContentKey } from "@/lib/content/types";

export const KEY_LABEL: Record<ContentKey, string> = {
  settings: "פרטי העסק",
  home: "עמוד הבית",
  homePage: "עמוד הבית: חלקים נוספים",
  vacationCategories: "סוגי חופשות",
  israelVacations: "חופשות בארץ",
  places: "יעדים, אזורים והשראה",
  testimonials: "המלצות של לקוחות",
  vacationsPage: "עמוד החופשות: חלקים נוספים",
  cruiseCategories: "סגנונות קרוז",
  cruiseExtras: "קרוזים: מסלולים וחברות",
  cruisesPage: "עמוד הקרוזים: חלקים נוספים",
  contactPage: "צור קשר",
};

// `null`: a container whose items already name themselves (the item's title follows).
const WORDS: Record<string, string | null> = {
  image: "תמונה", alt: "תיאור התמונה", src: "קובץ התמונה", dialog: "החלון", logo: "לוגו", hero: "הפתיחה",
  title: "כותרת", titleHe: "שם", titleEn: "שם באנגלית", summary: "תיאור קצר", more: "עוד על החוויה", sources: "מקורות",
  href: "קישור", label: "שם", intro: "פתיחה", text: "טקסט", note: "הערה", extra: "שורה נוספת", name: "שם", question: "שאלה",
  answer: "תשובה", description: "תיאור", video: "וידאו", poster: "תמונת פוסטר", file: "קובץ", media: "סוג הפתיחה", company: "חברה", phone: "טלפון", whatsapp: "וואטסאפ", ships: "אוניות",
  groups: null, entries: null, items: null, cards: null, slides: null, photos: null,
};
const NAME_KEYS = ["titleHe", "title", "label", "name", "question"];

const nameOf = (node: unknown): string => {
  if (!node || typeof node !== "object") return "";
  const record = node as Record<string, unknown>;
  const found = NAME_KEYS.map((key) => record[key]).find((value): value is string => typeof value === "string" && value.trim() !== "");
  return found ? (found.length > 40 ? `${found.slice(0, 39)}…` : found) : "";
};

/** `key.a[2].b` -> "סוגי חופשות › אירופה › תמונה › תיאור התמונה"; unknown words stay as they are. */
export function plainPath(path: string, data: unknown): string {
  const tokens = [...path.matchAll(/[^.[\]]+|\[(\d+)\]/g)].map((match) => (match[1] !== undefined ? Number(match[1]) : match[0]));
  const parts: string[] = [];
  let node: unknown = data;
  tokens.forEach((token, index) => {
    node = node && typeof node === "object" ? (node as Record<string | number, unknown>)[token] : undefined;
    if (index === 0 && typeof token === "string" && token in KEY_LABEL) parts.push(KEY_LABEL[token as ContentKey]);
    else if (typeof token === "number") parts.push(nameOf(node) || `פריט ${token + 1}`);
    else if (WORDS[token] !== null) parts.push(WORDS[token] ?? token);
  });
  return parts.join(" › ");
}

/** he-IL date and time, in Israel time on the server and in the browser alike (no hydration mismatch). */
export function when(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("he-IL", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Jerusalem" }).format(date);
}
