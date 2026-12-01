import { brandSocialImage } from "@/lib/brand-image";
import { socialImageAlt } from "@/lib/seo";

export const alt = socialImageAlt;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return brandSocialImage();
}
