// PR-2 U-L (parallel-admin-integration §ב.3, P-D1): the publish history. Every publish stores the published copy it
// replaces as one entry, in the same atomic write as the publish, and keeps the HISTORY_KEEP newest entries per key.
// Firestore layout: a top-level collection `content-history`, one document `{key}--{version}` per entry (not a
// subcollection of `content/{key}`, and not a field of the content doc: vacationCategories is already near
// DOC_MAX_BYTES). The client rules deny it like every path; only the server's Admin SDK reads and writes it.
// Local provider: a top-level `history` array in the `.content-dev` file.
// No personal field (P-D6, checklist 63): no uid, no email, no name. Restore lives in repository.ts (upgrade, validate).
import type { ContentKey, Snapshot } from "./types";

export const HISTORY_KEEP = 5;
export const HISTORY_COLLECTION = "content-history";

export type HistoryEntry<K extends ContentKey = ContentKey> = {
  schemaVersion: 1 | 2;
  key: K;
  /** The content doc version that this copy was published at and superseded from (the publish's baseVersion). */
  version: number;
  /** ISO: when this copy was published. */
  publishedAt: string;
  published: Snapshot<K>;
};

/** What the admin lists: no data. */
export type HistoryItem = { version: number; date: string };

export const historyId = (key: ContentKey, version: number) => `${key}--${version}`;

const versionOf = (entry: unknown): number | null => {
  const version = (entry as { version?: unknown } | null)?.version;
  return Number.isSafeInteger(version) && (version as number) >= 0 ? (version as number) : null;
};

/**
 * Splits the stored entries of one key into the ones kept next to a new entry (the HISTORY_KEEP - 1 newest valid ones)
 * and the ones to delete (older or corrupt). One with the new entry's version is in neither: the new entry replaces it.
 */
export function pruneHistory<T>(existing: readonly T[], read: (item: T) => unknown, newVersion: number): { keep: T[]; drop: T[] } {
  const others = existing.filter((item) => versionOf(read(item)) !== newVersion);
  const keep = others
    .filter((item) => versionOf(read(item)) !== null)
    .sort((a, b) => (versionOf(read(b)) as number) - (versionOf(read(a)) as number))
    .slice(0, HISTORY_KEEP - 1);
  return { keep, drop: others.filter((item) => !keep.includes(item)) };
}

/** A stored entry as a list item, or null when it is not one of `key`'s valid entries. */
export function historyItem(key: ContentKey, entry: unknown): HistoryItem | null {
  const { key: entryKey, publishedAt } = (entry ?? {}) as { key?: unknown; publishedAt?: unknown };
  const version = versionOf(entry);
  if (entryKey !== key || version === null || typeof publishedAt !== "string" || Number.isNaN(Date.parse(publishedAt))) return null;
  return { version, date: publishedAt };
}
