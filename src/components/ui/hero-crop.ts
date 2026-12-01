import type { ImageRef } from "@/content/shared";

/**
 * design-spec v2.2 M4: hero pictures with text baked into their inline-end edge are shown in a 2/1 frame
 * (max width min(w, h x 2)) with a per-file focus, so the crop drops the text. object-position is the picture's
 * own geometry, not the page direction, so it stays physical. Needs a visual check (design-lead / GMD).
 */
const FOCUS: Record<string, string> = {
  // 542x231; the text sits on the right edge (x ~490-542). The 462px window from 0 keeps the domes, drops the text.
  "/images/hero/hero-greece.webp": "0% 50%",
  // 530x203; the text sits at x ~485-530. 40% puts the 406px window at x ~50-456: the town and the sea, not the text.
  "/images/hero/hero-inspiration.webp": "40% 50%",
};

export type HeroCrop = { position: string; width: number };

/** The crop of a hero picture with baked-in text, or undefined for a picture shown whole. */
export function heroCrop(image: Pick<ImageRef, "src" | "width" | "height">): HeroCrop | undefined {
  const position = FOCUS[image.src];
  return position ? { position, width: Math.min(image.width, image.height * 2) } : undefined;
}

/** hero-v3 §1 (F13): a slide is never shown larger than its natural size x 1.05. */
const UPSCALE_TOLERANCE = 1.05;

/** The home image layer's px cap: the narrowest source's natural width x 1.05 (hero-v3 §1, F13). */
export function frameWidth(slides: Pick<ImageRef, "width">[]): number {
  return Math.min(...slides.map((s) => Math.round(s.width * UPSCALE_TOLERANCE)));
}

/** The home frame's px block cap: the shortest source's natural height x 1.05 (hero-v4 decision 2, F13). */
export function frameHeight(slides: Pick<ImageRef, "height">[]): number {
  return Math.min(...slides.map((s) => Math.round(s.height * UPSCALE_TOLERANCE)));
}
