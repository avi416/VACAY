import type { Metadata } from "next";
import { site } from "@/content/site";

export const defaultTitle = "VACAY | חופשות בעולם וקרוזים בהתאמה אישית";
export const socialImageAlt = "VACAY — חופשות בעולם וקרוזים בהתאמה אישית";
/** Rendered by src/app/opengraph-image.tsx. Listed explicitly: a page's own `openGraph` object replaces the file-based image. */
export const socialImage = { url: "/opengraph-image", width: 1200, height: 630, alt: socialImageAlt };
// Search indexing stays blocked until the final domain is live; only NEXT_PUBLIC_ALLOW_INDEXING="true" opens it.
export const indexingAllowed = process.env.NEXT_PUBLIC_ALLOW_INDEXING === "true";
export const robotsMetadata: Metadata["robots"] = indexingAllowed
  ? { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } }
  : { index: false, follow: false };

/** PR-2 U-N: the managed Search Console token (settings.seo.googleVerification, schema-checked) -> `<meta name="google-site-verification">`. */
export const siteVerification = (google?: string): Metadata["verification"] => (google ? { google } : undefined);

/** Static page metadata. A string `title` is the page name (the root template adds "| VACAY"); no title = the home title. */
export function pageMetadata(path: string, metadata: Metadata = {}): Metadata {
  const title = typeof metadata.title === "string" ? `${metadata.title} | ${site.name}` : defaultTitle;
  const description = metadata.description || site.description;
  const url = new URL(path, site.url).href;
  return {
    ...metadata,
    title: metadata.title ?? { absolute: defaultTitle },
    description,
    alternates: { canonical: url },
    openGraph: { type: "website", locale: "he_IL", siteName: site.name, title, description, url, images: [socialImage] },
    twitter: { card: "summary_large_image", title, description, images: [socialImage] },
  };
}
