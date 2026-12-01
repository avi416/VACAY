// Development only: every collection in one JSON file outside `src` (`.content-dev/`, git-ignored). Throws in production.
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { ContentError, type ContentRepository } from "./repository";
import type { ContentDoc, ContentKey } from "./types";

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

  // One writer at a time, so the version check and the write are atomic within this process.
  let queue: Promise<unknown> = Promise.resolve();

  return {
    name: "local",
    writable: true,
    async get<K extends ContentKey>(key: K) {
      const all = await readAll();
      return Object.hasOwn(all, key) ? (all[key] as ContentDoc<K>) : null;
    },
    put<K extends ContentKey>(key: K, doc: ContentDoc<K>, baseVersion: number) {
      const run = queue.then(async () => {
        const all = await readAll();
        const stored = Object.hasOwn(all, key) ? (all[key] as { version?: unknown })?.version : 0;
        if (stored !== baseVersion) throw new ContentError("conflict");
        const version = baseVersion + 1;
        await mkdir(path.dirname(file), { recursive: true });
        const temp = `${file}.${process.pid}.tmp`;
        await writeFile(temp, JSON.stringify({ ...all, [key]: { ...doc, version } }, null, 2), "utf8");
        await rename(temp, file);
        return version;
      });
      queue = run.catch(() => undefined);
      return run;
    },
  };
}
