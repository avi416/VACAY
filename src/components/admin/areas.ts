// The admin's views (2026-12-02, the WordPress-like layout): the side menu, the dashboard and the screen share this list.
// Pure data: ids (also the URL hash, `/admin#cruises`), labels, icons, the public page and the content keys of each area.
import { Anchor, History, Home, Images, LayoutDashboard, type LucideIcon, MessageCircle, Plane, Settings } from "lucide-react";
import type { ContentKey } from "@/lib/content/types";

// `keys`: what "ביטול השינויים" resets and what "גרסאות קודמות" lists. The photos area has none: its photos belong to the
// other areas. No leads (P-D6), campaigns, UI strings or legal areas (E8, E6-D1).
export const AREAS = [
  { id: "home", label: "עמוד הבית", icon: Home, page: "/", keys: ["home", "homePage"], about: "הפתיחה, מי אנחנו והשאלות הנפוצות." },
  { id: "vacations", label: "חופשות בארץ ובעולם", icon: Plane, page: "/vacations",
    keys: ["vacationCategories", "israelVacations", "places", "testimonials", "vacationsPage"], about: "סוגי החופשות, יעדים והמלצות." },
  { id: "cruises", label: "קרוזים", icon: Anchor, page: "/cruises", keys: ["cruiseCategories", "cruiseExtras", "cruisesPage"],
    about: "סגנונות, מסלולים, חברות ואוניות." },
  { id: "contact", label: "צור קשר", icon: MessageCircle, page: "/contact", keys: ["contactPage"], about: "הטקסטים שליד טופס הפנייה." },
  { id: "images", label: "תמונות", icon: Images, page: null, keys: [], about: "החלפת תמונות ועדכון התיאור שלהן." },
  { id: "business", label: "פרטי העסק", icon: Settings, page: null, keys: ["settings"], about: "טלפון, וואטסאפ, רשתות ומראה בגוגל." },
] as const satisfies readonly { id: string; label: string; icon: LucideIcon; about: string; page: string | null; keys: readonly ContentKey[] }[];

export type Area = (typeof AREAS)[number];
export type AreaId = Area["id"];
export type View = "dashboard" | AreaId | "history";

/** The side menu, in order: the dashboard, the areas, the earlier versions. */
export const MENU: readonly { id: View; label: string; icon: LucideIcon }[] = [
  { id: "dashboard", label: "לוח בקרה", icon: LayoutDashboard },
  ...AREAS.map(({ id, label, icon }) => ({ id, label, icon })),
  { id: "history", label: "גרסאות קודמות", icon: History },
];

/** The view a URL hash names (`#cruises`); null for an empty or unknown hash. */
export function viewOf(hash: string): View | null {
  const id = hash.replace(/^#/, "");
  return MENU.find((item) => item.id === id)?.id ?? null;
}

export const areaOf = (key: ContentKey): Area | undefined => AREAS.find((area) => (area.keys as readonly ContentKey[]).includes(key));
