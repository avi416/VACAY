// IMG-HIRES (design-spec v2.3, "IMG-HIRES — כלל שאפשר ליישם בלי לחכות למיפוי"): the sharp library photo that replaces
// each small tile, taken from the dialog content modules by reference (never copied), so the credit travels with it.
// Server-only by use: the pages import it and pass the chosen ImageRef to the client grid as a prop.
import type { DialogContent } from "@/components/sections/DialogTiles";
import type { Credit, DialogId, ImageRef, Tile, VacationDialog } from "@/content/shared";
import type { DialogEntry } from "@/lib/content/types";
import { israelPlaceholder } from "@/content/dialogs/vacation-israel";
import { dialog as beach } from "@/content/dialogs/vacation-beach";
import { dialog as ski } from "@/content/dialogs/vacation-ski";
import { heroPhotos } from "@/content/home";
import { servicePhotos } from "@/content/vacations";

/** Unsplash License: free commercial use, no attribution required; the record satisfies the licence check (U4-7). */
const unsplash = (id: string): Credit => ({
  author: "Unsplash", license: "Unsplash License", licenseUrl: "https://unsplash.com/license", sourceUrl: `https://images.unsplash.com/${id}`,
});

/** Owner 2026-12-01: the owner's own photos (3:4, no third-party licence, so no /legal row); `license: "owner"` satisfies
    the licence check (U4-7). Tiles render them decorative (alt="") beside their title. */
const OWNER: Credit = { author: "owner", license: "owner" };
const owner = (file: string): ImageRef => ({ src: `/images/cards/owner/${file}.webp`, width: 1086, height: 1448, alt: "", credit: OWNER });

/** Owner 2026-12-01: the home #about photo (owner-provided, 3:4), beside the text. */
export const aboutPhoto: ImageRef = { src: "/images/about/planning.webp", width: 1086, height: 1448, alt: "תכנון טיול ים־תיכוני על המפה", credit: OWNER };

/** Rule 1: the vacation categories, keyed by tile id (owner photos 2026-12-01); ski keeps `cards[0].image` of its dialog. */
export const categoryPhotos: Record<string, ImageRef> = {
  city: owner("category-city"),
  beach: owner("category-beach"),
  ski: ski.cards[0].image,
  couple: owner("category-couple"),
  family: owner("category-family"),
  event: owner("category-event"),
};

/** Rule 2: the cruise styles, keyed by tile id (= the cruiseDialogs key); owner photos 2026-12-01. */
export const cruiseStylePhotos: Record<string, ImageRef> = {
  friends: owner("cruise-friends"),
  nature: owner("cruise-nature"),
  kids: owner("cruise-kids"),
  luxury: owner("cruise-luxury"),
  couple: owner("cruise-couple"),
  quiet: owner("cruise-quiet"),
};

/** Rule 4: the two home feature cards (owner-picked). Unsplash photo ids: photo-1573843981267-be1999ff37cd (owner: no longer a hero slide), photo-1780294181694-101764de9031. Kept out of the /legal list: no attribution due. */
export const featurePhotos = {
  vacay: { src: "/images/hero/home-maldives-villas.webp", width: 1920, height: 1440, alt: "בקתות מים על כלונסאות בלגונה טורקיזית באיים המלדיביים", credit: unsplash("photo-1573843981267-be1999ff37cd") },
  cruises: { src: "/images/ships/world-cruise.webp", alt: "אוניית קרוזים לבנה מפליגה בים כחול פתוח", width: 1600, height: 1067, credit: unsplash("photo-1780294181694-101764de9031") },
} satisfies Record<string, ImageRef>;

/** The /vacations region TILES, keyed by region id (shared with the home row): always the owner's photos (2026-12-01),
    Europe = home-europe. Explicit on purpose: the region DIALOGS keep their own right-place photos (dialogs/regions.ts). */
export const regionPhotos: Record<string, ImageRef> = {
  europe: owner("home-europe"),
  asia: owner("region-asia"),
  america: owner("region-america"),
  "middle-east": owner("region-middle-east"),
  oceania: owner("region-oceania"),
  africa: owner("region-africa"),
};

/** The six home explore tiles, keyed by tile id (owner photos 2026-12-01); the Middle East and America share the region photo. */
export const homeTilePhotos: Record<string, ImageRef> = {
  islands: owner("home-islands"),
  europe: owner("home-europe"),
  mediterranean: owner("home-mediterranean"),
  ski: owner("home-ski"),
  "middle-east": regionPhotos["middle-east"],
  america: regionPhotos.america,
};

/** Owner 2026-12-01: the home "two worlds" pair (decorative): a beach, then a cruise ship. */
export const worldsPhotos: [ImageRef, ImageRef] = [owner("category-beach"), owner("route-caribbean")];

/** Owner 2026-12-01: the home everything-for-the-trip tiles, keyed by tile id. Flights: the owner's AI hero slide (a plane
    over a bay, no third-party licence); car and transfers keep their Wikimedia credits; ski keeps its dialog photo. */
export const homeServicePhotos: Record<string, ImageRef> = {
  flights: { src: "/images/hero/home-slide-6.webp", width: 1672, height: 941, alt: "", credit: OWNER },
  hotels: owner("inspiration-boutique"),
  "car-rental": servicePhotos["השכרת רכב"],
  transfers: servicePhotos["העברות"],
  events: owner("category-event"),
  ski: ski.cards[0].image,
};

/** "חופשות בארץ" on /vacations, keyed by tile id (owner photos 2026-12-01); the dialog cards keep their own images. */
export const israelPhotos: Record<string, ImageRef> = Object.fromEntries(
  ["eilat", "dead-sea", "galilee", "golan", "tel-aviv", "jerusalem"].map((id) => [id, owner(`israel-${id}`)]),
);

/** DF3a-L1: every mapped photo, on every path, must carry a licensed credit (U4-7); checked once when the module loads. */
export function assertLicensed(photos: Record<string, ImageRef>): void {
  for (const [key, image] of Object.entries(photos)) {
    if (!image.credit?.license.trim()) throw new Error(`IMG-HIRES: the photo for "${key}" (${image.src}) has no licence.`);
  }
}
assertLicensed({
  ...Object.fromEntries(Object.entries(categoryPhotos).map(([k, v]) => [`category:${k}`, v])),
  ...Object.fromEntries(Object.entries(cruiseStylePhotos).map(([k, v]) => [`cruise:${k}`, v])),
  ...Object.fromEntries(Object.entries(regionPhotos).map(([k, v]) => [`region:${k}`, v])),
  ...Object.fromEntries(Object.entries(homeTilePhotos).map(([k, v]) => [`home:${k}`, v])),
  ...Object.fromEntries(Object.entries(israelPhotos).map(([k, v]) => [`israel:${k}`, v])),
  ...Object.fromEntries(Object.entries(homeServicePhotos).map(([k, v]) => [`home-service:${k}`, v])),
  "worlds:beach": worldsPhotos[0],
  "worlds:cruise": worldsPhotos[1],
  "feature:vacay": featurePhotos.vacay,
  "feature:cruises": featurePhotos.cruises,
});

function dialogCard(dialog: VacationDialog, id: string): ImageRef {
  const found = dialog.cards.find((item) => item.id === id);
  if (!found) throw new Error(`IMG-HIRES: no card "${id}" in ${dialog.id}.`);
  return found.image;
}

/** The inspiration tiles (on /vacations#inspiration), keyed by tile id: owner photos 2026-12-01; the islands tile keeps
    its licensed library photo. */
export const inspirationPhotos: Record<string, ImageRef> = {
  boutique: owner("inspiration-boutique"),
  nature: owner("inspiration-nature"),
  "city-night": owner("inspiration-city-night"),
  "cruise-city": owner("inspiration-cruise-city"),
  islands: dialogCard(beach, "beach-greece"),
  winter: owner("inspiration-winter"),
};
assertLicensed(Object.fromEntries(Object.entries(inspirationPhotos).map(([k, v]) => [`inspiration:${k}`, v])));

/** A former home hero photo by its file, so the alt travels with it. */
export function heroPhoto(src: string): ImageRef {
  const found = heroPhotos.find((item) => item.src === src);
  if (!found) throw new Error(`IMG-HIRES: no former home hero photo ${src}.`);
  return found;
}

/** The photo of a tile with neither a mapped photo nor its own image (E4-04, architecture-E4 §3): the in-code Israel block. */
export const placeholderPhoto: ImageRef = israelPlaceholder;

type TileInput = Omit<Tile, "image"> & { image?: ImageRef };

/** The tiles with their photo: the item's own image (an owner upload), else the IMG-HIRES photo for the id, else the
    placeholder. Never throws (E4-04). The content defaults carry no image where a mapping exists, so they keep the mapping. */
export function withPhotos(tiles: TileInput[], photos: Record<string, ImageRef> = {}): Tile[] {
  return tiles.map((tile) => ({ ...tile, image: tile.image ?? (Object.hasOwn(photos, tile.id) ? photos[tile.id] : undefined) ?? placeholderPhoto }));
}

type ManagedTile = { id: string; text?: string; image?: ImageRef; dialog: { id: DialogId } } & ({ title: string } | { label: string });

/** Managed category/place items as plain dialog tiles: only what the client grid needs, never the dialog body. */
export function managedTiles(items: readonly ManagedTile[], photos?: Record<string, ImageRef>): Tile[] {
  return withPhotos(
    items.map((item) => ({
      id: item.id,
      title: "title" in item ? item.title : item.label,
      ...(item.text === undefined ? {} : { text: item.text }),
      ...(item.image ? { image: item.image } : {}),
      dialog: item.dialog.id,
    })),
    photos,
  );
}

type ManagedDialog = { id: string; dialog: { id: DialogId; groups?: readonly { entries: readonly DialogEntry[] }[] } };

/** The dialog bodies that differ from the in-code ones (by item id) go inline to the grid, so an edit shows; unchanged
    ones keep their lazy chunk. Spread into the grid props: `{}` when none differ, so the default payload is unchanged. */
export function changedDialogs(kind: DialogContent["kind"], items: readonly ManagedDialog[], defaults: readonly ManagedDialog[]): { contents?: Record<string, DialogContent> } {
  // Key order differs once a provider's copy went through the validator: compare with sorted keys.
  const canonical = (value: unknown) =>
    JSON.stringify(value, (_, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) : v));
  const original = new Map(defaults.map((item) => [item.id, canonical(item.dialog)]));
  const changed = items
    .filter((item) => original.get(item.id) !== canonical(item.dialog))
    .map(({ dialog }) => {
      // A managed Israel entry may have no photo (data: is never stored): it shows the placeholder, as in code.
      const data = dialog.groups
        ? { ...dialog, groups: dialog.groups.map((group) => ({ ...group, entries: group.entries.map((entry) => ({ ...entry, image: entry.image ?? placeholderPhoto })) })) }
        : dialog;
      return [dialog.id, { kind, data } as DialogContent] as const;
    });
  return changed.length ? { contents: Object.fromEntries(changed) } : {};
}

// e3-cruises: the /cruises routes, keyed by route id: owner photos 2026-12-01.
export const routePhotos: Record<string, ImageRef> = {
  mediterranean: owner("route-mediterranean"),
  "greek-islands": owner("route-greek-islands"),
  caribbean: owner("route-caribbean"),
  "southeast-asia": owner("route-southeast-asia"),
  hawaii: owner("route-hawaii"),
};
assertLicensed(routePhotos);

