// The public entry of the content layer (architecture-E4 §4): provider selection, the cached public read with its
// fallback order (provider -> last good copy -> defaults), and the admin draft/publish operations.
import "server-only";
import { cacheLife, cacheTag, updateTag } from "next/cache";
import { firebaseOnly, firebaseOnlyProblem } from "@/lib/admin/env";
import { defaultProvider } from "./default-provider";
import { defaults } from "./defaults";
import { createFirebaseProvider } from "./firebase-provider";
import { createLocalProvider } from "./local-provider";
import {
  ContentError,
  discardDraftFrom,
  errorCode,
  getDraftFrom,
  publishedData,
  publishTo,
  readDoc,
  saveDraftTo,
  visibleOnly,
  type ContentRepository,
  type DraftView,
} from "./repository";
import type { ContentDoc, ContentKey, ContentMap } from "./types";

export { ContentError, type ContentErrorCode, type ContentRepository, type DraftView } from "./repository";
export type { ContentDoc, ContentKey, ContentMap } from "./types";

export const contentTag = (key: ContentKey) => `content:${key}`;

let selected: { setting: string; repo: ContentRepository } | undefined;

/** CONTENT_PROVIDER=default|local|firebase (default: default). A configuration error is loud: it throws. */
export function getRepository(): ContentRepository {
  // E9-B: the Firebase-only switch with a wrong configuration is an error, never the in-code content.
  const problem = firebaseOnlyProblem();
  if (problem) throw new ContentError("not_configured", problem);
  const setting = process.env.CONTENT_PROVIDER || "default";
  if (selected?.setting === setting) return selected.repo;
  let repo: ContentRepository;
  if (setting === "default") repo = defaultProvider;
  else if (setting === "local") repo = createLocalProvider();
  else if (setting === "firebase") repo = createFirebaseProvider();
  else throw new ContentError("not_configured", `unknown CONTENT_PROVIDER "${setting}"`);
  selected = { setting, repo };
  return repo;
}

// Throws on unavailable or invalid, so a failed refresh never stores the defaults as a cache entry.
async function cachedRead<K extends ContentKey>(key: K): Promise<ContentDoc<K> | null> {
  "use cache";
  cacheTag(contentTag(key));
  cacheLife("days");
  return readDoc(getRepository(), key);
}

// shortcut: per-instance memory; Next's own cache does not serve a stale entry once a refresh fails past its
// revalidate time (see the E4-02 report). A shared last-good store belongs to the Firebase provider if ever needed.
const lastGood = new Map<ContentKey, ContentDoc<ContentKey> | null>();

/**
 * What visitors see: published content only, without `visible: false` items. Never throws on provider failure, except
 * with CONTENT_FIREBASE_ONLY=1 (E9-B): then the in-code defaults are never shown; a key without a published Firestore
 * copy throws, and a failed read with no last good copy throws (the error boundary / 503 shows instead).
 */
export async function getPublished<K extends ContentKey>(key: K): Promise<ContentMap[K]> {
  getRepository(); // configuration errors stay loud
  const only = firebaseOnly();
  let doc: ContentDoc<K> | null;
  try {
    doc = await cachedRead(key);
  } catch (error) {
    // E4-R2 EM#6: a missing configuration stays loud at read time too, never a silent fallback to the defaults.
    if (errorCode(error) === "not_configured") throw error;
    const fallback = lastGood.has(key) ? "last good copy" : only ? "nothing (firebase-only)" : "defaults";
    // The code only: never the content, the issues or the provider's message.
    console.error(`[content] ${key}: ${errorCode(error)}, serving the ${fallback}`);
    if (lastGood.has(key)) return publishedData(key, lastGood.get(key) as ContentDoc<K> | null);
    if (only) throw new ContentError("unavailable", `content ${key}: no copy to serve (firebase-only)`);
    return visibleOnly(defaults[key]);
  }
  if (only && !doc?.published) throw new ContentError("unavailable", `content ${key} has no published copy in Firebase (firebase-only)`);
  lastGood.set(key, doc);
  return publishedData(key, doc);
}

/** The admin view: draft ?? published ?? defaults (never the defaults with CONTENT_FIREBASE_ONLY=1), hidden items
 *  included. Throws ContentError. */
export const getDraft = <K extends ContentKey>(key: K): Promise<DraftView<K>> =>
  getDraftFrom(getRepository(), key, { allowDefaults: !firebaseOnly() });

/** Writes the draft only; visitors do not see it. Throws ContentError (conflict, invalid, read_only, unavailable). */
export const saveDraft = <K extends ContentKey>(key: K, data: unknown, baseVersion: number): Promise<number> =>
  saveDraftTo(getRepository(), key, data, baseVersion);

/** Server Actions only (updateTag): draft -> published, then the next read waits for the fresh copy. */
export async function publish(key: ContentKey, baseVersion: number): Promise<number> {
  const version = await publishTo(getRepository(), key, baseVersion);
  updateTag(contentTag(key));
  return version;
}

export const discardDraft = (key: ContentKey, baseVersion: number): Promise<number> => discardDraftFrom(getRepository(), key, baseVersion);
