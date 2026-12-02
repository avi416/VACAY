"use server";
// The admin Server Actions (architecture-E4 §5, §6; baseline SES-05/09, UPL-01..05). Every write action starts with
// requireAdmin() (configuration, Origin, session) and the per-uid write budget before any work. Failures are
// `{ ok: false, error, issues? }`; the log gets the action, the key and the code only, never a body or a stack.
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { adminLogin, adminLogout, requireAdmin, type LoginError } from "@/lib/admin/auth";
import { takeWrite } from "@/lib/admin/limits";
import { adminMode } from "@/lib/admin/mode";
import "@/lib/firebase/auth"; // E4-D5: registers the Firebase Auth adapter when configured
import { isSameOrigin } from "@/lib/admin/request";
import {
  ContentError,
  discardDraft as discardStored,
  getRepository,
  publish as publishStored,
  saveDraft as saveStored,
  type ContentKey,
  type ContentMap,
} from "@/lib/content";
import { defaults } from "@/lib/content/defaults";
import type { HistoryItem } from "@/lib/content/history";
import { listHistoryFrom, restoreToDraftFrom } from "@/lib/content/repository";
import { DEV_UPLOAD_SRC, type ContentIssue } from "@/lib/content/schema";
import { deleteDevImage, devImagesAvailable, saveDevImage } from "@/lib/images/dev-local";
import { deleteStorageImage, saveStorageImage, storageImageName, storageImagesAvailable } from "@/lib/images/firebase-storage";
import { inspectImage, MAX_IMAGE_BYTES } from "@/lib/images/inspect";
import { warmPublishedImages } from "@/lib/images/warm";
import { fastStartMp4 } from "@/lib/video/faststart";
import { inspectVideo, MAX_VIDEO_CHUNKS, sniffVideo, VIDEO_CHUNK_BYTES, type VideoType } from "@/lib/video/inspect";
import { deleteVideo as deleteStoredVideo, dropVideoPieces, readVideoPieces, saveVideo, saveVideoPiece, videoStoreAvailable, type VideoStore } from "@/lib/video/store";

export type ActionError =
  | "unauthorized" | "invalid" | "conflict" | "read_only" | "unavailable" | "rate_limited" | "forbidden_origin" | "no_draft"
  | "type" | "size" | "dimensions" | "duration" | "not_available" | "network" | "not_found";
export type Failure = { ok: false; error: ActionError; issues?: ContentIssue[] };
export type Result<T extends object = object> = ({ ok: true } & T) | Failure;
export type UploadedImage = { src: string; width: number; height: number };

const fail = (error: ActionError, issues?: ContentIssue[]): Failure => (issues ? { ok: false, error, issues } : { ok: false, error });

function failFrom(action: string, key: string, error: unknown): Failure {
  if (error instanceof ContentError && error.code !== "not_configured" && error.code !== "unavailable") {
    return error.code === "invalid" ? fail("invalid", error.issues) : fail(error.code);
  }
  console.error(`[admin] ${action} ${key}: ${error instanceof ContentError ? error.code : "unexpected"}`);
  return fail("unavailable");
}

/** Configuration, Origin and session (requireAdmin also refreshes the idle stamp): the uid, or the failure. */
async function authorize(): Promise<{ uid: string } | Failure> {
  // FC-01: a disabled admin answers `unavailable` before any other check or work (a bad mock flag throws -> unavailable).
  if (adminMode() === "disabled") return fail("unavailable");
  const check = await requireAdmin();
  if (check.status === "forbidden_origin") return fail("forbidden_origin");
  if (check.status === "unavailable") return fail("unavailable");
  if (check.status !== "ok") return fail("unauthorized");
  return { uid: check.uid };
}

/** Auth, Origin and the write budget first; any throw after that becomes a code, never a stack. */
/** `write: false` for reads (listVersions): authenticated, but not counted against the write budget (PR2 EM M1). */
async function guarded<T extends object>(action: string, key: string, work: () => Promise<Result<T>>, write = true): Promise<Result<T>> {
  try {
    const auth = await authorize();
    if ("ok" in auth) return auth;
    if (write && !takeWrite(auth.uid)) return fail("rate_limited");
    return await work();
  } catch (error) {
    return failFrom(action, key, error);
  }
}

const isKey = (key: unknown): key is ContentKey => typeof key === "string" && Object.hasOwn(defaults, key);
const isVersion = (version: unknown): version is number => Number.isSafeInteger(version) && (version as number) >= 0;

function checkInput(key: unknown, baseVersion: unknown): Failure | null {
  const issues: ContentIssue[] = [];
  if (!isKey(key)) issues.push({ path: "key", message: "אוסף לא מוכר" });
  if (!isVersion(baseVersion)) issues.push({ path: "baseVersion", message: "גרסה לא תקינה" });
  return issues.length ? fail("invalid", issues) : null;
}

const logKey = (key: unknown) => (isKey(key) ? key : "-");

// E4-R2: images per content document, checked here before save (schema.ts has another owner). The largest default,
// vacationCategories, holds 76 image objects (anything with a string `src`, logos included); 160 is about twice that.
// Not exported: a "use server" file may export async functions only.
const MAX_IMAGES_PER_DOC = 160;

// E4-R4 N2: the raw input is walked before validation, so the walk is bounded. The largest default is 8 levels and
// 476 objects big; anything past these caps is not content. A shared object is counted at each place, as the stored JSON
// would hold it (shallow copies in the editor share nested objects, so rejecting a revisit would refuse real saves);
// a cycle has no end, so the depth cap catches it, and the node cap stops a shared-object blow-up.
const MAX_WALK_DEPTH = 12;
const MAX_WALK_NODES = 10_000;

/** Counts objects with a string `src`, or null past the depth or the node cap (a cycle always hits the depth cap). */
function countImages(value: unknown): number | null {
  let count = 0;
  let nodes = 0;
  const stack: [unknown, number][] = [[value, 0]];
  while (stack.length) {
    const [item, depth] = stack.pop()!;
    if (!item || typeof item !== "object") continue;
    if (depth > MAX_WALK_DEPTH || ++nodes > MAX_WALK_NODES) return null;
    if (!Array.isArray(item) && typeof (item as { src?: unknown }).src === "string") count += 1;
    for (const child of Object.values(item)) stack.push([child, depth + 1]);
  }
  return count;
}

/** Writes the draft only. `baseVersion` is DraftView.version from the last read; a mismatch -> `conflict`. */
export async function saveDraft<K extends ContentKey>(key: K, value: ContentMap[K], baseVersion: number): Promise<Result<{ version: number }>> {
  return guarded("saveDraft", logKey(key), async () => {
    const invalid = checkInput(key, baseVersion);
    if (invalid) return invalid;
    const images = countImages(value);
    if (images === null) return fail("invalid", [{ path: "(שורש)", message: "מבנה התוכן לא תקין" }]);
    if (images > MAX_IMAGES_PER_DOC) return fail("invalid", [{ path: "images", message: `יותר מדי תמונות (עד ${MAX_IMAGES_PER_DOC})` }]);
    return { ok: true, version: await saveStored(key, value, baseVersion) };
  });
}

/** draft -> published, then updateTag (inside the content layer). */
export async function publish(key: ContentKey, baseVersion: number): Promise<Result<{ version: number }>> {
  return guarded("publish", logKey(key), async () => {
    const invalid = checkInput(key, baseVersion);
    if (invalid) return invalid;
    const version = await publishStored(key, baseVersion);
    // After the answer is sent: prepare the optimized sizes of the key's images, so the first visitor gets them fast.
    // Never fails the publish: without a request to run after (a test, a script) the warm-up is simply skipped.
    try {
      after(() => warmPublishedImages(key));
    } catch {}
    return { ok: true, version };
  });
}

export async function discardDraft(key: ContentKey, baseVersion: number): Promise<Result<{ version: number }>> {
  return guarded("discardDraft", logKey(key), async () => checkInput(key, baseVersion) ?? { ok: true, version: await discardStored(key, baseVersion) });
}

/** U-M: the key's earlier published copies, newest first, without data (a key that keeps no history -> []). */
export async function listVersions(key: ContentKey): Promise<Result<{ versions: HistoryItem[] }>> {
  return guarded("listVersions", logKey(key), async () => {
    const invalid = checkInput(key, 0);
    if (invalid) return invalid;
    return { ok: true, versions: await listHistoryFrom(getRepository(), key) };
  }, false);
}

/** A history entry's version is the publish's baseVersion, so always >= 1. */
const isHistoryVersion = (version: unknown): version is number => isVersion(version) && version > 0;

/** U-M: one earlier copy -> the draft (never published). Same version check as saveDraft; a missing entry -> not_found. */
export async function restoreVersion(key: ContentKey, version: number, baseVersion: number): Promise<Result<{ version: number }>> {
  return guarded("restoreVersion", logKey(key), async () => {
    const invalid = checkInput(key, baseVersion) ?? (isHistoryVersion(version) ? null : fail("invalid", [{ path: "version", message: "גרסה לא תקינה" }]));
    if (invalid) return invalid;
    const result = await restoreToDraftFrom(getRepository(), key, version, baseVersion);
    if (result.ok) return { ok: true, version: result.version };
    if (result.code === "not_found") return fail("not_found");
    if (result.code === "invalid") return fail("invalid", result.issues);
    if (result.code === "conflict" || result.code === "read_only" || result.code === "no_draft") return fail(result.code);
    console.error(`[admin] restoreVersion ${key}: ${result.code}`);
    return fail("unavailable");
  });
}

/** Not exported as a value: a "use server" file may export async functions only. */
type UploadedVideo = { file: string; type: VideoType; width: number; height: number };

/** `default` provider -> read_only; no image store (Firebase not configured, local in production) -> not_available. */
function imageStoreError(): Failure | null {
  const provider = getRepository().name;
  if (provider === "default") return fail("read_only");
  const available = provider === "firebase" ? storageImagesAvailable() : provider === "local" && devImagesAvailable();
  return available ? null : fail("not_available");
}

const useStorage = () => getRepository().name === "firebase";

/** The type comes from the bytes (PNG/WebP only), the name from the content hash; the file name and MIME are ignored. */
export async function uploadImage(file: File): Promise<Result<{ image: UploadedImage }>> {
  return guarded("uploadImage", "-", async () => {
    const unavailable = imageStoreError();
    if (unavailable) return unavailable;
    if (!(file instanceof Blob)) return fail("type");
    if (file.size > MAX_IMAGE_BYTES) return fail("size");
    const bytes = new Uint8Array(await file.arrayBuffer());
    const inspected = inspectImage(bytes);
    if (!inspected.ok) return fail(inspected.error);
    const src = await (useStorage() ? saveStorageImage : saveDevImage)(bytes, inspected.type);
    return { ok: true, image: { src, width: inspected.width, height: inspected.height } };
  });
}

/** Deletes a dev upload by its src. Does not check whether content still refers to it. */
export async function deleteImage(path: string): Promise<Result> {
  return guarded("deleteImage", "-", async () => {
    const unavailable = imageStoreError();
    if (unavailable) return unavailable;
    const storage = useStorage();
    const valid = typeof path === "string" && (storage ? storageImageName(path) !== null : DEV_UPLOAD_SRC.test(path));
    if (!valid) return fail("invalid", [{ path: "path", message: "נתיב תמונה לא תקין" }]);
    await (storage ? deleteStorageImage : deleteDevImage)(path);
    return { ok: true };
  });
}

/** The video store of the provider, or the failure (`default` -> read_only; not configured, or local in production -> not_available). */
function videoStore(): VideoStore | Failure {
  const provider = getRepository().name;
  if (provider === "default") return fail("read_only");
  return videoStoreAvailable(provider) ? provider : fail("not_available");
}

const UPLOAD_ID = /^[a-f0-9]{32}$/;
const isPieceCount = (count: unknown): count is number => Number.isInteger(count) && (count as number) >= 1 && (count as number) <= MAX_VIDEO_CHUNKS;

/**
 * One piece of a hero video (the host limits a request body, so the browser sends VIDEO_CHUNK_BYTES at a time). Kept in
 * a private temporary place under the admin's own id; nothing is public until finishVideoUpload has inspected the whole.
 * The first piece must already start as an MP4 or a WebM, so anything else is refused before more is sent.
 */
export async function uploadVideoPiece(uploadId: string, index: number, piece: Blob): Promise<Result> {
  try {
    const auth = await authorize();
    if ("ok" in auth) return auth;
    if (!takeWrite(auth.uid)) return fail("rate_limited");
    const store = videoStore();
    if (typeof store !== "string") return store;
    if (typeof uploadId !== "string" || !UPLOAD_ID.test(uploadId) || !isPieceCount(index + 1)) return fail("invalid", [{ path: "upload", message: "העלאה לא תקינה" }]);
    if (!(piece instanceof Blob) || piece.size < 1) return fail("type");
    if (piece.size > VIDEO_CHUNK_BYTES) return fail("size");
    const bytes = new Uint8Array(await piece.arrayBuffer());
    if (index === 0 && !sniffVideo(bytes)) return fail("type");
    await saveVideoPiece(store, auth.uid, uploadId, index, bytes);
    return { ok: true };
  } catch (error) {
    return failFrom("uploadVideoPiece", "-", error);
  }
}

/** Joins the pieces, inspects the whole (MP4 H.264 or WebM by its bytes, 15MB, 30 seconds, 1920x1080) and stores it
 *  under its content hash. The pieces are removed whatever the outcome. */
export async function finishVideoUpload(uploadId: string, count: number): Promise<Result<{ video: UploadedVideo }>> {
  try {
    const auth = await authorize();
    if ("ok" in auth) return auth;
    if (!takeWrite(auth.uid)) return fail("rate_limited");
    const store = videoStore();
    if (typeof store !== "string") return store;
    if (typeof uploadId !== "string" || !UPLOAD_ID.test(uploadId) || !isPieceCount(count)) return fail("invalid", [{ path: "upload", message: "העלאה לא תקינה" }]);
    try {
      const bytes = await readVideoPieces(store, auth.uid, uploadId, count);
      if (!bytes) return fail("invalid", [{ path: "upload", message: "העלאה לא תקינה" }]); // a piece is missing
      const inspected = inspectVideo(bytes);
      if (!inspected.ok) return fail(inspected.error);
      // An MP4 whose index sits at its end starts a round trip later in the browser: the index is moved to the front.
      const file = await saveVideo(store, inspected.type === "mp4" ? fastStartMp4(bytes) : bytes, inspected.type);
      return { ok: true, video: { file, type: inspected.type, width: inspected.width, height: inspected.height } };
    } finally {
      await dropVideoPieces(store, auth.uid, uploadId, count).catch(() => console.error("[admin] finishVideoUpload -: cleanup"));
    }
  } catch (error) {
    return failFrom("finishVideoUpload", "-", error);
  }
}

/** Deletes a stored hero video by its address. Does not check whether content still refers to it. */
export async function deleteVideo(path: string): Promise<Result> {
  return guarded("deleteVideo", "-", async () => {
    const store = videoStore();
    if (typeof store !== "string") return store;
    return (await deleteStoredVideo(store, path)) ? { ok: true } : fail("invalid", [{ path: "path", message: "נתיב וידאו לא תקין" }]);
  });
}

/** E4-R4 N1: the same checks as every action, which re-issue the idle stamp; nothing else. Not a write, so it takes no
 *  write budget (the screen calls it at most every 5 minutes, and only while the owner edits). */
export async function keepAlive(): Promise<Result> {
  try {
    const auth = await authorize();
    return "ok" in auth ? auth : { ok: true };
  } catch (error) {
    return failFrom("keepAlive", "-", error);
  }
}

/** Expires the cookie (and revokes in Firebase mode), then goes to the login page. A foreign Origin does nothing. */
export async function logout(): Promise<void> {
  if (!isSameOrigin(await headers())) return;
  try {
    await adminLogout();
  } catch (error) {
    console.error(`[admin] logout: ${error instanceof ContentError ? error.code : "unexpected"}`);
  }
  redirect("/admin/login");
}

/**
 * The dev-mock login ("כניסת פיתוח"), useActionState shape: redirects to /admin on success; otherwise `{ error }`.
 * Origin and rate limit live in adminLogin. P-D9: Firebase mode signs in with Google (src/lib/admin/google.ts); no form fields are read.
 */
export async function login(): Promise<{ error: LoginError } | null> {
  let result: Awaited<ReturnType<typeof adminLogin>>;
  try {
    result = await adminLogin();
  } catch {
    console.error("[admin] login: unexpected");
    return { error: "not_configured" };
  }
  if (!result.ok) return { error: result.error }; // the screen shows its own Hebrew text for each code, unavailable included
  redirect("/admin");
}
