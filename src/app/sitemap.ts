import type { MetadataRoute } from "next";
import { routes } from "@/lib/links";
import { siteUrl } from "@/lib/site-url";

export default function sitemap(): MetadataRoute.Sitemap {
  if (!siteUrl) return [];
  const pages = Object.values(routes).map((path) => ({ url: `${siteUrl}${path === "/" ? "" : path}`, changeFrequency: "weekly" as const, priority: path === "/" ? 1 : path === "/privacy" || path === "/accessibility" ? 0.2 : 0.8 }));
  return pages;
}
