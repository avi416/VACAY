import type { MetadataRoute } from "next";
import { navigation, site } from "@/content/site";

/** The four public navigation pages (owner 2026-11-30); /legal stays out while it is noindex (L5, G12). */
export default function sitemap(): MetadataRoute.Sitemap {
  return navigation.map(({ href }) => ({ url: href === "/" ? `${site.url}/` : site.url + href, priority: href === "/" ? 1 : 0.7 }));
}
