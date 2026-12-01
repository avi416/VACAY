"use server";
// The admin Server Actions (architecture-E4 §5, §6; baseline SES-05/09, UPL-01..05). Every write action starts with
// requireAdmin() (configuration, Origin, session) and the per-uid write budget before any work. Failures are
// `{ ok: false, error, issues? }`; the log gets the action, the key and the code only, never a body or a stack.
import { headers } from "next/headers";
import { redirect } from "next/navigation";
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
import { DEV_UPLOAD_SRC, type ContentIssue } from "@/lib/content/schema";
import { deleteDevImage, devImagesAvailable, saveDevImage } from "@/lib/images/dev-local";
import { deleteStorageImage, saveStorageImage, storageImageName, storageImagesAvailable } from "@/lib/images/firebase-storage";
import { inspectImage, MAX_IMAGE_BYTES } from "@/lib/images/inspect";

export type ActionError =
  | "unauthorized" | "invalid" | "conflict" | "read_only" | "unavailable" | "rate_limited" | "forbidden_origin" | "no_draft"
  | "type" | "size" | "dimensions" | "not_available" | "network";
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
async function guarded<T extends object>(action: string, key: string, work: () => Promise<Result<T>>): Promise<Result<T>> {
  try {
    const auth = await authorize();
    if ("ok" in auth) return auth;
    if (!takeWrite(auth.uid)) return fail("rate_limited");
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
  return guarded("publish", logKey(key), async () => checkInput(key, baseVersion) ?? { ok: true, version: await publishStored(key, baseVersion) });
}

export async function discardDraft(key: ContentKey, baseVersion: number): Promise<Result<{ version: number }>> {
  return guarded("discardDraft", logKey(key), async () => checkInput(key, baseVersion) ?? { ok: true, version: await discardStored(key, baseVersion) });
}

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

/** useActionState shape: redirects to /admin on success; otherwise `{ error }`. Origin and rate limit live in adminLogin. */
export async function login(_state: { error: LoginError } | null, form: FormData): Promise<{ error: LoginError } | null> {
  const field = (name: string) => (form instanceof FormData ? form.get(name) : null);
  let result: Awaited<ReturnType<typeof adminLogin>>;
  try {
    result = await adminLogin(field("email"), field("password"));
  } catch {
    console.error("[admin] login: unexpected");
    return { error: "not_configured" };
  }
  if (!result.ok) return { error: result.error }; // the screen shows its own Hebrew text for each code, unavailable included
  redirect("/admin");
}
