// The managed content model (architecture-E4 §3): one type for every provider. Reuses the types of `@/content/shared`.
// E4-01b (owner mandate: the client edits everything it is reasonable to edit): adds home, israelVacations, cruiseExtras,
// testimonials and the wider settings. Navigation, legal, tokens, section headings and the CTA bands stay in code.
// Architect deviations approved by the orchestrator (2026-11-30): `href` was removed from the category tiles (a managed
// tile always opens its own dialog), and `places` gained an optional `text` (the region row subtitle).
// List convention (E4-01b): every managed list item carries a stable `id`, an `order` and `visible`; the site sorts by
// `order` and drops `visible: false`. Plain text lists (paragraphs, points) and the cards inside a dialog keep array order.
// E6 U-B (architecture-E6 §2.1, E6-D5): the windows hold groups -> entries (each an Item), the ships are Items, and
// the dialog-level `request` topic is gone (each entry has `ctaTopic`); the four page keys of U-A are wired in.
import type { CruiseDialog, ImageRef, PlaceDialog, ShipCardData, Tile, VacationDialog } from "@/content/shared";
import type { PagesMap } from "./pages-model";

/** `id`: ^[a-z0-9-]{1,60}$, unique per list. Delete = remove from the array. */
export type Item<T> = T & { id: string; order: number; visible: boolean };

/** A category tile with its own dialog. `href` is left out with `dialog`: a `Tile` has `href` xor `dialog`. */
type CategoryTile<D> = Omit<Tile, "image" | "dialog" | "href"> & { image?: ImageRef; dialog: D };

/** `href`: https only. */
export type SourceLink = { label: string; href: string };
/** One item in a window. `image` is required in vacationCategories; an Israel entry may have none yet (the site shows
 *  its in-code placeholder; `data:` is never stored). `ctaTopic` absent = `titleHe` (the WhatsApp topic). */
export type DialogEntry = Item<{
  titleHe: string;
  titleEn?: string;
  summary: string;
  more?: { text: string; sources?: SourceLink[] };
  image?: ImageRef;
  ctaTopic?: string;
}>;
/** `title` "" = no heading (allowed only when the window has one visible group). */
export type DialogGroup = Item<{ title: string; entries: DialogEntry[] }>;
export type ManagedVacationDialog = Omit<VacationDialog, "cards" | "request"> & { groups: DialogGroup[] };
/** Kept as an alias: the Israel windows have the same shape since U-B. */
export type IsraelDialog = ManagedVacationDialog;
export type ManagedCruiseDialog = Omit<CruiseDialog, "ships"> & { ships: Item<ShipCardData>[] };

/** A managed image may carry the editor's "תמונה דקורטיבית" choice; the rule is `missingAlt` in schema.ts (PR-2 U-N). */
export type ManagedImageRef = ImageRef & { decorative?: boolean };

export type PlaceKind ="chip" | "region" | "inspiration";

export type PageSeo = { title: string; description: string };
export type SocialNetwork = "facebook" | "instagram" | "tiktok" | "youtube";

export type ContentMap = {
  settings: {
    /** ^972\d{8,9}$; the phone link, the WhatsApp link and JSON-LD derive from it. */
    whatsapp: string;
    phoneDisplay: string;
    /** The opening line of every WhatsApp message. */
    whatsappGreeting: string;
    /** https only. */
    social?: Partial<Record<SocialNetwork, string>>;
    footerText: string;
    /** `googleVerification`: the token of Google's site-verification meta tag, ^[A-Za-z0-9_-]{20,100}$ (PR-2 U-N). */
    seo: Record<"home" | "vacations" | "cruises" | "contact", PageSeo> & { googleVerification?: string };
  };
  home: {
    /** `images`: 1..8, at least one visible. */
    hero: { title: string; subtitle: string; images: Item<ImageRef>[] };
    about: { title: string; paragraphs: string[] };
    why: { title: string; text: string; points: string[] };
    faq: Item<{ question: string; answer: string }>[];
  };
  vacationCategories: Item<CategoryTile<ManagedVacationDialog>>[];
  israelVacations: Item<CategoryTile<ManagedVacationDialog>>[];
  cruiseCategories: Item<CategoryTile<ManagedCruiseDialog>>[];
  cruiseExtras: {
    /** `topic`: the /contact topic the route card prefills. */
    routes: Item<{ title: string; text: string; image: ImageRef; topic: string }>[];
    tips: Item<{ title: string; text: string }>[];
    /** No `logo` = the card shows the name. `description` (client update 2026-12-02): a short text under the logo. */
    companies: Item<{ name: string; url: string; logo?: ImageRef; description?: string }>[];
    alreadyAbroad: { text: string; cities: Item<{ name: string }>[] };
    /** `link.href`: https or an internal path. */
    futureCruises: Item<{ title: string; text: string; link: { label: string; href: string } }>[];
  };
  /** `text`: the tile subtitle the region row shows (chips and inspiration have none). */
  places: Item<{ kind: PlaceKind; label: string; text?: string; image?: ImageRef; dialog: PlaceDialog }>[];
  /** Real testimonials only, added with consent; empty = the section is not rendered. */
  testimonials: Item<{ name: string; destination: string; text: string }>[];
} & PagesMap;

export type ContentKey = keyof ContentMap;
export const CONTENT_KEYS = [
  "settings",
  "home",
  "vacationCategories",
  "israelVacations",
  "cruiseCategories",
  "cruiseExtras",
  "places",
  "testimonials",
  "homePage",
  "vacationsPage",
  "cruisesPage",
  "contactPage",
] as const satisfies readonly ContentKey[];

export type Snapshot<K extends ContentKey> = { data: ContentMap[K]; updatedAt: string /* ISO */ };

/** No personal fields (no `updatedBy`, no email): checklist item 63. */
export type ContentDoc<K extends ContentKey> = {
  schemaVersion: 1 | 2;
  key: K;
  /** Optimistic concurrency: +1 per write. */
  version: number;
  published: Snapshot<K> | null;
  draft: Snapshot<K> | null;
};
