import "server-only";
// After a publish, asks the image optimizer for every size of the key's images, so the first visitor already gets a
// ready file (an image nobody asked for yet takes the optimizer about a second and a half per size). Best effort:
// it runs after the response, never fails the publish, and stops on its own after a time budget.
import { getRepository, type ContentKey } from "@/lib/content";
import { readDoc } from "@/lib/content/repository";
import { SITE_HOST } from "@/lib/hosts";

/** The widths the pages and dialogs ask for on phones, tablets and desktops (next.config.ts imageSizes + deviceSizes). */
const WIDTHS = [256, 384, 512, 640, 828, 1080];
const QUALITY = 85; // next.config.ts images.qualities
const PARALLEL = 8;
const BUDGET_MS = 45_000;
const MAX_IMAGES = 160; // as the admin's own cap per document

/** Every image address in the data: an uploaded photo (https) or a file of the site (/images/…). */
export function imageSources(data: unknown): string[] {
  const found = new Set<string>();
  const stack: unknown[] = [data];
  for (let nodes = 0; stack.length && nodes < 10_000; nodes += 1) {
    const item = stack.pop();
    if (!item || typeof item !== "object") continue;
    const src = (item as { src?: unknown }).src;
    if (typeof src === "string" && /\.(webp|png)(\?|$)/.test(src) && (src.startsWith("https://") || src.startsWith("/images/"))) found.add(src);
    stack.push(...Object.values(item));
  }
  return [...found].slice(0, MAX_IMAGES);
}

export const optimizerUrl = (origin: string, src: string, width: number) =>
  `${origin}/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=${QUALITY}`;

/** Only on the deployed site: locally there is no shared image cache to fill. */
export async function warmPublishedImages(key: ContentKey): Promise<void> {
  if (process.env.VERCEL === undefined || process.env.NODE_ENV !== "production") return;
  try {
    const doc = await readDoc(getRepository(), key);
    const jobs = imageSources(doc?.published?.data).flatMap((src) => WIDTHS.map((width) => optimizerUrl(`https://${SITE_HOST}`, src, width)));
    const deadline = Date.now() + BUDGET_MS;
    const run = async () => {
      for (let url = jobs.shift(); url && Date.now() < deadline; url = jobs.shift()) {
        // The body is read to the end so the optimizer finishes and stores the file; a failed one is simply skipped.
        await fetch(url, { headers: { accept: "image/avif,image/webp,image/*" }, cache: "no-store", signal: AbortSignal.timeout(20_000) })
          .then((response) => response.arrayBuffer())
          .catch(() => undefined);
      }
    };
    await Promise.all(Array.from({ length: PARALLEL }, run));
  } catch {
    console.error(`[admin] warmImages ${key}: failed`);
  }
}
