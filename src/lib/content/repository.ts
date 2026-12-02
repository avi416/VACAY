// The content layer core (architecture-E4 §4): the provider contract, the errors, and the read/draft/publish rules.
// No Next imports: `index.ts` wires the cache and revalidation; tests drive these functions with any provider.
import { defaults, toGroups, toShips, type CardsDialog } from "./defaults";
import { HISTORY_KEEP, historyItem, type HistoryEntry, type HistoryItem } from "./history";
import { DOC_MAX_BYTES, missingAlt, missingHeroVideo, SCHEMA_VERSION, SUMMARY_MAX, validateDoc, type ContentIssue } from "./schema";
import type { ContentDoc, ContentKey, ContentMap } from "./types";

export type ProviderName = "default" | "local" | "firebase";

export interface ContentRepository {
  readonly name: ProviderName;
  readonly writable: boolean;
  /** null = this collection was never managed -> use defaults. Throws ContentError("unavailable") on I/O failure.
   *  The value is not trusted: `readDoc` validates it. */
  get<K extends ContentKey>(key: K): Promise<ContentDoc<K> | null>;
  /** Throws ContentError("conflict") when the stored version !== baseVersion. Returns the new version.
   *  `history` (publish only): stored, and the key's history pruned to HISTORY_KEEP, in the same atomic write. */
  put<K extends ContentKey>(key: K, doc: ContentDoc<K>, baseVersion: number, history?: HistoryEntry<K>): Promise<number>;
  /** The key's stored history entries, any order, untrusted (`version` and `publishedAt` are enough). Absent = none. */
  listHistory?(key: ContentKey): Promise<unknown[]>;
  /** One stored history entry, untrusted; null = none. */
  getHistory?(key: ContentKey, version: number): Promise<unknown>;
}

/** `unavailable` and `invalid` fall back; `not_configured` is loud; the rest go back to the admin as a result. */
export type ContentErrorCode = "unavailable" | "invalid" | "not_configured" | "conflict" | "read_only" | "no_draft";

export class ContentError extends Error {
  constructor(readonly code: ContentErrorCode, message: string = code, readonly issues: ContentIssue[] = []) {
    super(message);
    this.name = "ContentError";
  }
}

/** The error code only: safe to log (no content, no paths, no provider message). */
export const errorCode = (error: unknown): string => (error instanceof ContentError ? error.code : "unexpected");

const validateOptions = (repo: ContentRepository) => ({ provider: repo.name, storageBucket: process.env.FIREBASE_STORAGE_BUCKET });

const isObject = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);

/** One stored v1 window -> v2; anything not in the v1 shape is passed through for the validator to judge. */
function upgradeDialog(key: ContentKey, dialog: unknown): unknown {
  if (!isObject(dialog)) return dialog;
  if (key === "cruiseCategories") return Array.isArray(dialog.ships) && dialog.ships.every(isObject) ? toShips(dialog as never) : dialog;
  if (!Array.isArray(dialog.cards) || !dialog.cards.every(isObject) || "groups" in dialog) return dialog;
  // An owner-typed group label without a mapped id keeps its group (group-<n>), nothing is lost.
  const upgraded = toGroups(dialog as unknown as CardsDialog, (index) => `group-${index + 1}`);
  return { ...upgraded, groups: upgraded.groups.map((group) => ({ ...group, entries: group.entries.map(shortSummary) })) };
}

/** E6 review M1: v1 allowed a 1200-character summary, v2 caps it at SUMMARY_MAX; cut it (never mid surrogate pair)
 *  rather than invalidate the whole stored document. Idempotent: a short summary is returned as is. */
function shortSummary<E extends { summary?: unknown }>(entry: E): E {
  const { summary } = entry;
  if (typeof summary !== "string" || summary.length <= SUMMARY_MAX) return entry;
  return { ...entry, summary: summary.slice(0, SUMMARY_MAX).replace(/[\uD800-\uDBFF]$/, "") };
}

/** E6 review F1: the size cap runs before upgrade (toGroups is quadratic in cards); an oversized or unserialisable
 *  document is passed through untouched, and validateDoc rejects it. */
function tooLarge(raw: unknown): boolean {
  try {
    return new TextEncoder().encode(JSON.stringify(raw) ?? "").length > DOC_MAX_BYTES;
  } catch {
    return true;
  }
}

/**
 * E6 U-B §2.4: a stored schemaVersion 1 document of a window key (published and draft) becomes the v2 shape in memory,
 * before validation. Pure: returns a new object; any other key or version is returned as is. Writes store v2 (write()).
 */
export function upgrade(key: ContentKey, raw: unknown): unknown {
  if (!isObject(raw) || raw.schemaVersion !== 1 || SCHEMA_VERSION[key] !== 2 || tooLarge(raw)) return raw;
  const snapshot = (value: unknown) =>
    isObject(value) && Array.isArray(value.data)
      ? { ...value, data: value.data.map((tile) => (isObject(tile) ? { ...tile, dialog: upgradeDialog(key, tile.dialog) } : tile)) }
      : value;
  return { ...raw, schemaVersion: 2, published: snapshot(raw.published), draft: snapshot(raw.draft) };
}

/** Sections added to a key after documents of it were stored (client update 2026-12-02); all optional in the schema. */
const ADDED_SECTIONS: Partial<Record<ContentKey, readonly string[]>> = { homePage: ["tripServices"] };

/**
 * A stored document from before a section existed has no such key. The read fills it from the defaults, in the published
 * copy and in the draft, so the site keeps showing the section and the admin shows it filled, not empty. Only a missing
 * key is filled: a section the owner saved (also an emptied list) is never touched. Pure: returns a new object.
 */
export function withAddedSections(key: ContentKey, raw: unknown): unknown {
  const added = ADDED_SECTIONS[key];
  if (!added || !isObject(raw)) return raw;
  const base = defaults[key] as Record<string, unknown>;
  const snapshot = (value: unknown) => {
    if (!isObject(value) || !isObject(value.data)) return value;
    const data = value.data;
    const missing = added.filter((name) => !Object.hasOwn(data, name) && base[name] !== undefined);
    return missing.length ? { ...value, data: { ...data, ...Object.fromEntries(missing.map((name) => [name, base[name]])) } } : value;
  };
  return { ...raw, published: snapshot(raw.published), draft: snapshot(raw.draft) };
}

/** Reads and validates one collection. null = never managed. */
export async function readDoc<K extends ContentKey>(repo: ContentRepository, key: K): Promise<ContentDoc<K> | null> {
  const raw = withAddedSections(key, upgrade(key, await repo.get(key)));
  if (raw === null) return null;
  const result = validateDoc(key, raw, validateOptions(repo));
  if (!result.ok) throw new ContentError("invalid", `content ${key} is invalid`, result.issues);
  return result.doc;
}

/**
 * The admin's read (E4-R2 EM#5): a stored document that fails validation (a console edit, a later schema tightening)
 * must not lock the owner out. It is recovered to what still validates (its published copy without the draft, else
 * nothing, i.e. the defaults) with the stored version, so the next save overwrites it; that save is validated as usual.
 */
async function readForAdmin<K extends ContentKey>(repo: ContentRepository, key: K): Promise<{ doc: ContentDoc<K> | null; recovered: boolean }> {
  const raw: unknown = withAddedSections(key, upgrade(key, await repo.get(key)));
  if (raw === null) return { doc: null, recovered: false };
  const result = validateDoc(key, raw, validateOptions(repo));
  if (result.ok) return { doc: result.doc, recovered: false };
  const stored = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const published = validateDoc(key, { ...stored, draft: null }, validateOptions(repo));
  const version = Number.isSafeInteger(stored.version) && (stored.version as number) >= 0 ? (stored.version as number) : 0;
  console.error(`[content] ${key}: invalid stored copy, the admin gets the ${published.ok ? "published copy" : "defaults"}`);
  return { doc: { schemaVersion: SCHEMA_VERSION[key], key, version, published: published.ok ? published.doc.published : null, draft: null }, recovered: true };
}

type Listed = { visible: boolean; order: number };
const isListed = (value: unknown): value is Listed =>
  !!value && typeof value === "object" && typeof (value as Listed).visible === "boolean" && typeof (value as Listed).order === "number";

/** Drops `visible: false` items and sorts by `order`, in every managed list at any depth. Returns new objects. */
export function visibleOnly<T>(value: T): T {
  if (Array.isArray(value)) {
    const items = value.map(visibleOnly);
    return (items.length && items.every(isListed) ? items.filter((item) => item.visible).sort((a, b) => a.order - b.order) : items) as T;
  }
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, visibleOnly(v)])) as T;
  return value;
}

/** What visitors see: the published data, or the defaults when the collection was never published. Never merged:
 *  once published, a deleted or hidden default item does not come back. */
export function publishedData<K extends ContentKey>(key: K, doc: ContentDoc<K> | null): ContentMap[K] {
  return visibleOnly(doc?.published ? doc.published.data : defaults[key]);
}

export type DraftView<K extends ContentKey> = {
  /** draft ?? published ?? defaults, hidden items included. */
  data: ContentMap[K];
  /** The base version for the next write (0 = never managed). */
  version: number;
  hasUnpublishedChanges: boolean;
  /** true: the stored copy was invalid and `data` is its published copy or the defaults (see readForAdmin). */
  recovered: boolean;
};

/** `allowDefaults: false` (CONTENT_FIREBASE_ONLY=1): a key with no stored draft or published copy throws `unavailable`. */
export async function getDraftFrom<K extends ContentKey>(repo: ContentRepository, key: K, { allowDefaults = true } = {}): Promise<DraftView<K>> {
  const { doc, recovered } = await readForAdmin(repo, key);
  const stored = doc?.draft?.data ?? doc?.published?.data;
  if (stored === undefined && !allowDefaults) throw new ContentError("unavailable", `content ${key} has no stored copy (firebase-only)`);
  return {
    data: stored ?? defaults[key],
    version: doc?.version ?? 0,
    hasUnpublishedChanges: doc?.draft != null,
    recovered,
  };
}

/** Validates the whole next document, checks the version, writes. Returns the new version. */
async function write<K extends ContentKey>(
  repo: ContentRepository,
  key: K,
  baseVersion: number,
  next: (doc: ContentDoc<K>, now: string) => Pick<ContentDoc<K>, "published" | "draft">,
  keepHistory = false,
): Promise<number> {
  if (!repo.writable) throw new ContentError("read_only");
  const current = (await readForAdmin(repo, key)).doc ?? { schemaVersion: SCHEMA_VERSION[key], key, version: 0, published: null, draft: null };
  if (current.version !== baseVersion) throw new ContentError("conflict");
  const candidate = { ...current, ...next(current, new Date().toISOString()), version: baseVersion + 1 };
  const result = validateDoc(key, candidate, validateOptions(repo));
  if (!result.ok) throw new ContentError("invalid", `content ${key} is invalid`, result.issues);
  // U-L: the copy this publish replaces (validated, upgraded); put() stores it with the doc or not at all.
  const history: HistoryEntry<K> | undefined =
    keepHistory && current.published
      ? { schemaVersion: SCHEMA_VERSION[key], key, version: baseVersion, publishedAt: current.published.updatedAt, published: current.published }
      : undefined;
  return repo.put(key, result.doc, baseVersion, history);
}

export const saveDraftTo = <K extends ContentKey>(repo: ContentRepository, key: K, data: unknown, baseVersion: number) =>
  write(repo, key, baseVersion, (doc, now) => ({ published: doc.published, draft: { data: data as ContentMap[K], updatedAt: now } }));

/** PR-2 security review (PR2-p2-appsec M1): testimonials carry customer names, so a removed one must not linger in history. */
const NO_HISTORY: ReadonlySet<ContentKey> = new Set<ContentKey>(["testimonials"]);

export const publishTo = <K extends ContentKey>(repo: ContentRepository, key: K, baseVersion: number) =>
  write(repo, key, baseVersion, (doc, now) => {
    if (!doc.draft) throw new ContentError("no_draft");
    // PR-2 U-N: alt text is checked on publish only; issue paths are relative to the collection, as the admin's checkKey.
    const issues = [...missingAlt(doc.draft.data), ...missingHeroVideo(doc.draft.data)];
    if (issues.length) throw new ContentError("invalid", `content ${key}: missing alt text`, issues);
    return { published: { data: doc.draft.data, updatedAt: now }, draft: null };
  }, !NO_HISTORY.has(key));

export const discardDraftFrom = <K extends ContentKey>(repo: ContentRepository, key: K, baseVersion: number) =>
  write(repo, key, baseVersion, (doc) => {
    if (!doc.draft) throw new ContentError("no_draft");
    return { published: doc.published, draft: null };
  });

/** U-L: the key's publish history, newest first, at most HISTORY_KEEP, without data. Corrupt entries are skipped.
 *  Throws ContentError("unavailable") on I/O failure, like getDraft. */
export async function listHistoryFrom(repo: ContentRepository, key: ContentKey): Promise<HistoryItem[]> {
  const entries = repo.listHistory ? await repo.listHistory(key) : [];
  return entries
    .map((entry) => historyItem(key, entry))
    .filter((item): item is HistoryItem => item !== null)
    .sort((a, b) => b.version - a.version)
    .slice(0, HISTORY_KEEP);
}

/** `not_found`: no such entry for this key (restore only, so ContentErrorCode and the admin's codes stay as they are). */
export type RestoreResult = { ok: true; version: number } | { ok: false; code: ContentErrorCode | "not_found"; issues: ContentIssue[] };

/**
 * U-L: one history entry -> the draft (never published). Size check, then upgrade(), then validateDoc, then the same
 * write and optimistic concurrency as saveDraft (stale baseVersion -> conflict). Every ContentError is returned as a
 * result, so a corrupt, oversized or missing entry never throws to the caller.
 */
export async function restoreToDraftFrom<K extends ContentKey>(repo: ContentRepository, key: K, version: number, baseVersion: number): Promise<RestoreResult> {
  try {
    if (!repo.writable) throw new ContentError("read_only");
    const raw = Number.isSafeInteger(version) && version >= 0 && repo.getHistory ? await repo.getHistory(key, version) : null;
    if (!isObject(raw) || raw.key !== key || raw.version !== version) return { ok: false, code: "not_found", issues: [] };
    const invalid = (issues: ContentIssue[] = []) => new ContentError("invalid", `history ${key} is invalid`, issues);
    // E6 review F1 order: the size cap before upgrade().
    if (tooLarge(raw)) throw invalid();
    const doc = upgrade(key, { schemaVersion: raw.schemaVersion, key, version: 0, published: raw.published, draft: null });
    const result = validateDoc(key, doc, validateOptions(repo));
    if (!result.ok) throw invalid(result.issues);
    if (!result.doc.published) throw invalid();
    return { ok: true, version: await saveDraftTo(repo, key, result.doc.published.data, baseVersion) };
  } catch (error) {
    if (error instanceof ContentError) return { ok: false, code: error.code, issues: error.issues };
    throw error;
  }
}
