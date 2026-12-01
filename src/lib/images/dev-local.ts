// DEV ONLY: the local image store (architecture-E4 §5). Writes to public/uploads-dev/ (git-ignored) under a name made
// from the content hash; the user's file name is never used (UPL-03). Throws in production and on Vercel.
import "server-only";
import { createHash } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { DEV_UPLOAD_SRC } from "@/lib/content/schema";
import type { ImageType } from "./inspect";

export const DEV_UPLOAD_DIR = path.join(process.cwd(), "public", "uploads-dev");

export const devImagesAvailable = (): boolean => process.env.NODE_ENV !== "production" && process.env.VERCEL === undefined;

function assertDev(): void {
  if (!devImagesAvailable()) throw new Error("the dev-local image store is for development only");
}

/** Stores already inspected bytes; returns the public src `/uploads-dev/<12hex>.<ext>`. */
export async function saveDevImage(bytes: Uint8Array, type: ImageType): Promise<string> {
  assertDev();
  const name = `${createHash("sha256").update(bytes).digest("hex").slice(0, 12)}.${type}`;
  await mkdir(DEV_UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(DEV_UPLOAD_DIR, name), bytes);
  return `/uploads-dev/${name}`;
}

/** Deletes one stored image by its src; false when the src is not a dev upload. A missing file is not an error. */
export async function deleteDevImage(src: string): Promise<boolean> {
  assertDev();
  if (!DEV_UPLOAD_SRC.test(src)) return false;
  await rm(path.join(DEV_UPLOAD_DIR, path.basename(src)), { force: true });
  return true;
}
