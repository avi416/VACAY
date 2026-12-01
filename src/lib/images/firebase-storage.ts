// The Firebase Storage image store (architecture-E4 §5, §9; baseline UPL-01..03): already inspected PNG/WebP bytes go
// to `content-images/<sha256:12>.<png|webp>` through the Admin SDK; the user's file name is never used. Disabled until
// configured: available only with a ready Admin app and FIREBASE_STORAGE_BUCKET. Deletes stay inside content-images/.
import "server-only";
import { createHash } from "node:crypto";
import { firebaseAdminReady, getFirebaseAdminApp } from "@/lib/firebase/admin";
import type { ImageType } from "./inspect";

const FOLDER = "content-images";
const BUCKET = /^[a-z0-9][a-z0-9._-]{1,220}[a-z0-9]$/;
const NAME = /^[a-f0-9]{12}\.(png|webp)$/;

const bucketName = (): string | null => {
  const bucket = process.env.FIREBASE_STORAGE_BUCKET;
  return bucket && BUCKET.test(bucket) ? bucket : null;
};

export const storageImagesAvailable = (): boolean => firebaseAdminReady() && bucketName() !== null;

// The public download URL the content schema accepts (src/lib/content/schema.ts storagePrefix); the rules make
// content-images/ public to read, so no token is needed.
const urlPrefix = (bucket: string) => `https://firebasestorage.googleapis.com/v0/b/${bucket}/o/${FOLDER}%2F`;

/** The object name for a src of this bucket's content-images/, or null for anything else (other folders, `..`, hosts). */
export function storageImageName(src: string): string | null {
  const bucket = bucketName();
  if (!bucket || typeof src !== "string" || !src.startsWith(urlPrefix(bucket))) return null;
  const name = src.slice(urlPrefix(bucket).length).replace(/\?alt=media(&token=[a-f0-9-]{36})?$/, "");
  return NAME.test(name) ? name : null;
}

async function bucket() {
  const name = bucketName();
  const app = await getFirebaseAdminApp();
  if (!app || !name) throw new Error("the Firebase image store is not configured");
  const { getStorage } = await import("firebase-admin/storage");
  return getStorage(app).bucket(name);
}

/** Stores already inspected bytes; returns the public src. */
export async function saveStorageImage(bytes: Uint8Array, type: ImageType): Promise<string> {
  const name = `${createHash("sha256").update(bytes).digest("hex").slice(0, 12)}.${type}`;
  const store = await bucket();
  await store.file(`${FOLDER}/${name}`).save(Buffer.from(bytes), {
    resumable: false,
    contentType: `image/${type}`,
    metadata: { cacheControl: "public, max-age=31536000, immutable" }, // the name is the content hash
  });
  return `${urlPrefix(store.name)}${name}?alt=media`;
}

/** Deletes one stored image by its src; false when the src is not in content-images/. A missing object is not an error. */
export async function deleteStorageImage(src: string): Promise<boolean> {
  const name = storageImageName(src);
  if (!name) return false;
  await (await bucket()).file(`${FOLDER}/${name}`).delete({ ignoreNotFound: true });
  return true;
}
