import type { Metadata } from "next";
import type { SiteContent } from "@/lib/content/model";
import { siteUrl } from "@/lib/site-url";

/** Page metadata from the editable SEO fields. The canonical address is emitted only when the site origin is known. */
export function pageMetadata(content: SiteContent, seo: { title: string; description: string }, path: string): Metadata {
  const { brand, seo: site } = content.settings;
  const suffix = site.titleSuffix || brand.name;
  const title = seo.title ? (suffix && !seo.title.includes(suffix) ? `${seo.title} | ${suffix}` : seo.title) : suffix;
  const description = seo.description || site.description;
  const image = site.image.src;
  return {
    title,
    description,
    alternates: siteUrl ? { canonical: path } : undefined,
    openGraph: { title, description, type: "website", locale: "he_IL", siteName: brand.name, url: siteUrl ? path : undefined, images: image ? [{ url: image, alt: site.image.alt }] : undefined },
    twitter: { card: image ? "summary_large_image" : "summary", title, description, images: image ? [image] : undefined },
    verification: site.googleVerification ? { google: site.googleVerification } : undefined,
  };
}
