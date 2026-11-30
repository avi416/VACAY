import type { MetadataRoute } from "next";
import { getContent } from "@/lib/content/get";
import { detailSlugs } from "@/lib/details";
import { routes } from "@/lib/links";
import { siteUrl } from "@/lib/site-url";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!siteUrl) return [];
  const content = await getContent();
  const pages = Object.values(routes).map((path) => ({ url: `${siteUrl}${path === "/" ? "" : path}`, changeFrequency: "weekly" as const, priority: path === "/" ? 1 : path === "/privacy" || path === "/accessibility" ? 0.2 : 0.8 }));
  const details = ([routes.vacations, routes.cruises, routes.services] as const).flatMap((base) =>
    detailSlugs(content, base).map((slug) => ({ url: `${siteUrl}${base}/${encodeURIComponent(slug)}`, changeFrequency: "monthly" as const, priority: 0.6 })));
  return [...pages, ...details];
}
