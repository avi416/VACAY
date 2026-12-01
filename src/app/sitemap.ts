import type { MetadataRoute } from "next";
import { routes } from "@/lib/links";
import { siteUrl } from "@/lib/site-url";

export default function sitemap(): MetadataRoute.Sitemap {
  if (!siteUrl) return [];
  // The four main pages, as on the reference site.
  return [routes.home, routes.vacations, routes.cruises, routes.contact].map((path) => ({ url: `${siteUrl}${path === "/" ? "" : path}`, changeFrequency: "weekly" as const, priority: path === "/" ? 1 : 0.7 }));
}
