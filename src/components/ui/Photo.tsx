import Image from "next/image";
import type { ImageValue } from "@/lib/content/fields";

/** Fills its (positioned) parent. An image with no source leaves the parent's own background showing. */
export function Photo({ image, sizes, priority = false, className = "" }: { image: ImageValue; sizes: string; priority?: boolean; className?: string }) {
  if (!image.src) return null;
  return <Image src={image.src} alt={image.alt} fill sizes={sizes} priority={priority} className={`object-cover ${className}`} />;
}
