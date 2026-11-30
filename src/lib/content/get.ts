import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { readDoc } from "@/lib/store";
import { defaultContent } from "./defaults";
import { normalize } from "./fields";
import { siteModel, type SiteContent } from "./model";

export const CONTENT_TAG = "site-content";

export function toContent(stored: unknown): SiteContent {
  return normalize(siteModel, stored, defaultContent) as SiteContent;
}

/** Published content for the public site. Falls back to the built-in content, never to a blank page. */
export async function getContent(): Promise<SiteContent> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
  try {
    const doc = await readDoc("published");
    return doc ? toContent(doc.content) : defaultContent;
  } catch (error) {
    console.error("Reading published content failed", error);
    return defaultContent;
  }
}
