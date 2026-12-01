// E9-B: after `npm run cleanup:local-content -- --write`, src/content/firebase-only.json lists the local images that
// were removed from public/ (they live in Firebase Storage). Every test that checks the local file of an in-code
// ImageRef skips those through this one helper. Without the manifest nothing is skipped.
import { existsSync, readFileSync } from "node:fs";

export const MANIFEST = "src/content/firebase-only.json";

/** The manifest, or null before the cleanup. */
export const firebaseOnlyManifest = () => (existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, "utf8")) : null);

/** The removed srcs ("/images/..."), empty before the cleanup. */
export const removedImages = firebaseOnlyManifest()?.removedImages ?? [];
const removed = new Set(removedImages);

/** true for a src ("/images/...") or a public/ path whose local copy the cleanup removed. */
export const isRemovedImage = (srcOrFile) => removed.has(`/${String(srcOrFile).replaceAll("\\", "/").replace(/^\/?(public\/)?/, "")}`);
