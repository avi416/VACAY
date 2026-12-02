// The hero video store (cruises hero video, 2026-12). A request body on the host is limited to a few MB, so the browser
// sends the file in pieces (VIDEO_CHUNK_BYTES each) through the guarded admin actions; the server keeps the pieces in a
// private temporary place, joins and inspects them, and only then writes the public file.
// Firebase: pieces in `content-video-tmp/` (no public rule), the file in `content-video/<sha256:12>.<mp4|webm>`.
// Local provider (development only): pieces in the OS temp folder, the file in public/uploads-dev/.
// The name comes from the content hash; the user's file name is never used (UPL-03).
import "server-only";
import { createHash } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { DEV_VIDEO_SRC } from "@/lib/content/schema";
import { DEV_UPLOAD_DIR, devImagesAvailable } from "@/lib/images/dev-local";
import { storageBucket, storageBucketName, storageImagesAvailable } from "@/lib/images/firebase-storage";
import { MAX_VIDEO_BYTES, type VideoType } from "./inspect";

const FOLDER = "content-video";
const TEMP_FOLDER = "content-video-tmp";
const NAME = /^[a-f0-9]{12}\.(mp4|webm)$/;
const DEV_TEMP_DIR = path.join(tmpdir(), "vacay-video-upload");

export type VideoStore = "firebase" | "local";

export const videoStoreAvailable = (store: VideoStore): boolean => (store === "firebase" ? storageImagesAvailable() : devImagesAvailable());

const urlPrefix = (bucket: string) => `https://firebasestorage.googleapis.com/v0/b/${bucket}/o/${FOLDER}%2F`;

/** The object name for a src of this bucket's content-video/, or null for anything else (other folders, `..`, hosts). */
export function storageVideoName(src: string): string | null {
  const bucket = storageBucketName();
  if (!bucket || typeof src !== "string" || !src.startsWith(urlPrefix(bucket))) return null;
  const name = src.slice(urlPrefix(bucket).length).replace(/\?alt=media$/, "");
  return NAME.test(name) ? name : null;
}

/** One upload's pieces live under the admin's own id, so two admins never read each other's pieces. */
const owner = (uid: string) => createHash("sha256").update(uid).digest("hex").slice(0, 16);
const pieceObject = (uid: string, uploadId: string, index: number) => `${TEMP_FOLDER}/${owner(uid)}/${uploadId}/${index}`;
const pieceFile = (uid: string, uploadId: string, index: number) => path.join(DEV_TEMP_DIR, `${owner(uid)}-${uploadId}-${index}`);

function assertDev(): void {
  if (!devImagesAvailable()) throw new Error("the dev-local video store is for development only");
}

export async function saveVideoPiece(store: VideoStore, uid: string, uploadId: string, index: number, bytes: Uint8Array): Promise<void> {
  if (store === "firebase") {
    await (await storageBucket()).file(pieceObject(uid, uploadId, index)).save(Buffer.from(bytes), { resumable: false, contentType: "application/octet-stream" });
    return;
  }
  assertDev();
  await mkdir(DEV_TEMP_DIR, { recursive: true });
  await writeFile(pieceFile(uid, uploadId, index), bytes);
}

/** The pieces 0..count-1 joined, or null when one is missing or the whole is over MAX_VIDEO_BYTES. */
export async function readVideoPieces(store: VideoStore, uid: string, uploadId: string, count: number): Promise<Uint8Array | null> {
  const parts: Uint8Array[] = [];
  let total = 0;
  for (let index = 0; index < count; index += 1) {
    let part: Uint8Array;
    try {
      if (store === "firebase") [part] = await (await storageBucket()).file(pieceObject(uid, uploadId, index)).download();
      else {
        assertDev();
        part = await readFile(pieceFile(uid, uploadId, index));
      }
    } catch (error) {
      const code = (error as { code?: unknown }).code;
      if (code === 404 || code === "ENOENT") return null;
      throw error;
    }
    total += part.length;
    if (total > MAX_VIDEO_BYTES) return null;
    parts.push(part);
  }
  const whole = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    whole.set(part, offset);
    offset += part.length;
  }
  return whole;
}

/** Removes the pieces of one upload. A missing piece is not an error. */
export async function dropVideoPieces(store: VideoStore, uid: string, uploadId: string, count: number): Promise<void> {
  for (let index = 0; index < count; index += 1) {
    if (store === "firebase") await (await storageBucket()).file(pieceObject(uid, uploadId, index)).delete({ ignoreNotFound: true });
    else await rm(pieceFile(uid, uploadId, index), { force: true });
  }
}

/** Stores already inspected bytes; returns the public src. */
export async function saveVideo(store: VideoStore, bytes: Uint8Array, type: VideoType): Promise<string> {
  const name = `${createHash("sha256").update(bytes).digest("hex").slice(0, 12)}.${type}`;
  if (store === "firebase") {
    const bucket = await storageBucket();
    await bucket.file(`${FOLDER}/${name}`).save(Buffer.from(bytes), {
      resumable: false,
      contentType: `video/${type}`,
      metadata: { cacheControl: "public, max-age=31536000, immutable" }, // the name is the content hash
    });
    return `${urlPrefix(bucket.name)}${name}?alt=media`;
  }
  assertDev();
  await mkdir(DEV_UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(DEV_UPLOAD_DIR, name), bytes);
  return `/uploads-dev/${name}`;
}

/** Deletes one stored video by its src; false when the src is not one of ours. A missing file is not an error. */
export async function deleteVideo(store: VideoStore, src: string): Promise<boolean> {
  if (store === "firebase") {
    const name = storageVideoName(src);
    if (!name) return false;
    await (await storageBucket()).file(`${FOLDER}/${name}`).delete({ ignoreNotFound: true });
    return true;
  }
  assertDev();
  if (typeof src !== "string" || !DEV_VIDEO_SRC.test(src)) return false;
  await rm(path.join(DEV_UPLOAD_DIR, path.basename(src)), { force: true });
  return true;
}
