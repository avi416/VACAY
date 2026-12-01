import type { MetadataRoute } from "next";
import { site } from "@/content/site";
import { AI_SEARCH_AGENTS, AI_TRAINING_AGENTS } from "@/lib/ai-crawlers";
import { indexingAllowed } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: indexingAllowed ? [
      // The admin is served on its own host (src/proxy.ts); /admin is excluded here as a second line.
      { userAgent: "*", allow: "/", disallow: "/admin" },
      { userAgent: [...AI_SEARCH_AGENTS], allow: "/", disallow: "/admin" },
      { userAgent: [...AI_TRAINING_AGENTS], disallow: "/" },
    ] : [
      // Disallow: / already covers /admin.
      { userAgent: "*", disallow: "/" },
      { userAgent: [...AI_SEARCH_AGENTS, ...AI_TRAINING_AGENTS], disallow: "/" },
    ],
    sitemap: `${site.url}/sitemap.xml`,
    host: site.url,
  };
}
