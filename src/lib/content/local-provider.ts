// Development only: every collection in one JSON file outside `src` (`.content-dev/`, git-ignored). Throws in production.
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { ContentError, type ContentRepository } from "./repository";
import { pruneHistory, type HistoryEntry } from "./history";
import type { ContentDoc, ContentKey } from "./types";

/** The `history` array of the file (history.ts); anything else there reads as no history. */
const historyOf = (all: Record<string, unknown>): unknown[] => (Array.isArray(all.history) ? all.history : []);

export const LOCAL_CONTENT_FILE = path.join(process.cwd(), ".content-dev", "content.json");

export function createLocalProvider(file: string = LOCAL_CONTENT_FILE): ContentRepository {
  if (process.env.NODE_ENV === "production") throw new ContentError("not_configured", "the local content provider is for development only");

  async function readAll(): Promise<Record<string, unknown>> {
    let raw: string;
    try {
      raw = await readFile(file, "utf8");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return {};
      throw new ContentError("unavailable");
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new ContentError("invalid", "the local content file is not JSON");
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new ContentError("invalid", "the local content file is not an object");
    return parsed as Record<string, unknown>;
  }

  const listHistory = async (key: ContentKey) =>
    historyOf(await readAll()).filter((entry) => (entry as { key?: unknown } | null)?.key === key);

  // One writer at a time, so the version check and the write are atomic within this process.
  let queue: Promise<unknown> = Promise.resolve();

  return {
    name: "local",
    writable: true,
    async get<K extends ContentKey>(key: K) {
      const all = await readAll();
      return Object.hasOwn(all, key) ? (all[key] as ContentDoc<K>) : null;
    },
    listHistory,
    async getHistory(key: ContentKey, version: number) {
      return (await listHistory(key)).find((entry) => (entry as { version?: unknown }).version === version) ?? null;
    },
    put<K extends ContentKey>(key: K, doc: ContentDoc<K>, baseVersion: number, history?: HistoryEntry<K>) {
      const run = queue.then(async () => {
        const all = await readAll();
        const stored = Object.hasOwn(all, key) ? (all[key] as { version?: unknown })?.version : 0;
        if (stored !== baseVersion) throw new ContentError("conflict");
        const version = baseVersion + 1;
        // U-L: the history entry and the pruning go in the same file write as the doc.
        let next: Record<string, unknown> = { ...all, [key]: { ...doc, version } };
        if (history) {
          const entries = historyOf(all);
          const own = entries.filter((entry) => (entry as { key?: unknown } | null)?.key === key);
          const { keep } = pruneHistory(own, (entry) => entry, history.version);
          next = { ...next, history: [...entries.filter((entry) => !own.includes(entry)), ...keep, history] };
        }
        await mkdir(path.dirname(file), { recursive: true });
        const temp = `${file}.${process.pid}.tmp`;
        await writeFile(temp, JSON.stringify(next, null, 2), "utf8");
        await rename(temp, file);
        return version;
      });
      queue = run.catch(() => undefined);
      return run;
    },
  };
}
