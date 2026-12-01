import "server-only";
// The Firestore content provider (architecture-E4 §4, §9): collection `content`, one document per key, laid out
// exactly as scripts/firebase-seed.mjs writes it. Server only, through the Admin SDK (the rules deny every client).
// Disabled until configured: no Admin app -> ContentError("not_configured"). The Firebase modules are loaded with
// import() so a server that never selects this provider never loads them.
import { HISTORY_COLLECTION, historyId, pruneHistory, type HistoryEntry } from "./history";
import { ContentError, type ContentRepository } from "./repository";
import type { ContentDoc, ContentKey } from "./types";

const COLLECTION = "content";

async function db() {
  const { getFirebaseAdminApp } = await import("@/lib/firebase/admin");
  const app = await getFirebaseAdminApp();
  if (!app) throw new ContentError("not_configured");
  const { getFirestore } = await import("firebase-admin/firestore");
  return getFirestore(app);
}

const contentDoc = async (key: ContentKey) => (await db()).collection(COLLECTION).doc(key);
/** `content-history/{key}--{version}` (layout: history.ts). */
const historyCollection = async () => (await db()).collection(HISTORY_COLLECTION);

/** Any failure that is not ours becomes `unavailable`: the provider's message never leaves this module, only its code
 *  is logged (E4-R2 EM#4). */
function asContentError(error: unknown): ContentError {
  if (error instanceof ContentError) return error;
  const code = (error as { code?: unknown } | null)?.code;
  const label = (typeof code === "string" || typeof code === "number") && /^[\w/.-]{1,64}$/.test(String(code)) ? code : "unexpected";
  console.error(`[content] firestore: ${label}`);
  return new ContentError("unavailable");
}

export function createFirebaseProvider(): ContentRepository {
  // A configuration error is loud: in production the build fails instead of serving the defaults forever.
  if (process.env.NODE_ENV === "production" && !process.env.FIREBASE_PROJECT_ID) {
    throw new ContentError("not_configured", "CONTENT_PROVIDER=firebase needs FIREBASE_PROJECT_ID");
  }
  return {
    name: "firebase",
    writable: true,
    async get<K extends ContentKey>(key: K) {
      try {
        const snapshot = await (await contentDoc(key)).get();
        return snapshot.exists ? (snapshot.data() as ContentDoc<K>) : null;
      } catch (error) {
        throw asContentError(error);
      }
    },
    async listHistory(key: ContentKey) {
      try {
        // Single-field equality: served by Firestore's automatic index, no composite index needed. No data is read.
        const query = (await historyCollection()).where("key", "==", key).select("key", "version", "publishedAt");
        return (await query.get()).docs.map((snapshot) => snapshot.data());
      } catch (error) {
        throw asContentError(error);
      }
    },
    async getHistory(key: ContentKey, version: number) {
      try {
        const snapshot = await (await historyCollection()).doc(historyId(key, version)).get();
        return snapshot.exists ? snapshot.data() : null;
      } catch (error) {
        throw asContentError(error);
      }
    },
    async put<K extends ContentKey>(key: K, doc: ContentDoc<K>, baseVersion: number, history?: HistoryEntry<K>) {
      try {
        const ref = await contentDoc(key);
        const version = baseVersion + 1;
        // Firestore rejects `undefined`; the validated doc is plain JSON, so a JSON round trip drops it.
        const stored = JSON.parse(JSON.stringify({ ...doc, version })) as ContentDoc<K>;
        const historyCol = history ? await historyCollection() : null;
        // The version check and the write in one transaction: a concurrent writer makes this one `conflict`.
        // U-L: the history entry and the pruning of the key's older entries commit with it, or not at all.
        await ref.firestore.runTransaction(async (tx) => {
          const current = await tx.get(ref);
          const own = historyCol ? (await tx.get(historyCol.where("key", "==", key))).docs : [];
          if ((current.exists ? current.get("version") : 0) !== baseVersion) throw new ContentError("conflict");
          tx.set(ref, stored);
          if (!historyCol || !history) return;
          for (const old of pruneHistory(own, (snapshot) => snapshot.data(), history.version).drop) tx.delete(old.ref);
          tx.set(historyCol.doc(historyId(key, history.version)), JSON.parse(JSON.stringify(history)));
        });
        return version;
      } catch (error) {
        throw asContentError(error);
      }
    },
  };
}
