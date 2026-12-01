import type { ImageRef } from "@/content/shared";

/** Tile frame is 3:1 (design-spec v2.2 M1). Shared by the server grid and the client card. */
export const TILE_RATIO = 3;

/** The widest a tile image may show: its natural width, or the width of its 3:1 crop. */
export const mediaCap = (image: ImageRef): number => Math.min(image.width, Math.round(image.height * TILE_RATIO));
