import type { MetadataRoute } from "next";
import { navigation, site } from "@/content/site";

/** The four public navigation pages (owner 2026-11-30) and /legal, final since 2026-12-01 (owner). */
export default function sitemap(): MetadataRoute.Sitemap {
  const pages = navigation.map(({ href }) => ({ url: href === "/" ? `${site.url}/` : site.url + href, priority: href === "/" ? 1 : 0.7 }));
  return [...pages, { url: `${site.url}/legal`, priority: 0.3 }];
}
