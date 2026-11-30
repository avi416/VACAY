import Image from "next/image";
import type { ImageValue } from "@/lib/content/fields";

/** A light lift for photographs: a little brighter, clearer and more colourful, so the site looks sunny. */
const lift = "brightness-[1.05] contrast-[1.04] saturate-[1.15]";

/**
 * Fills its (positioned) parent. An image with no source leaves the parent's own background showing.
 * Photographs are served sharper and lifted; pass tone={false} for a logo, which keeps its own colours.
 */
export function Photo({ image, sizes, priority = false, className = "", tone = true }: { image: ImageValue; sizes: string; priority?: boolean; className?: string; tone?: boolean }) {
  if (!image.src) return null;
  return <Image src={image.src} alt={image.alt} fill sizes={sizes} priority={priority} quality={tone ? 85 : undefined} className={`object-cover ${tone ? lift : ""} ${className}`} />;
}
