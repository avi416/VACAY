#!/usr/bin/env node
// Seeds Firestore `content/{key}` with the in-code defaults as `published`, `version: 1`, at the key's current
// schemaVersion (E6 §2.4), for every key that has no document yet; an existing document (its published and draft) is
// never overwritten: `create()` fails on an existing id (architecture-E4 §9).
// Emulator:     FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 node scripts/firebase-seed.mjs [--project demo-vacay]
// Real project: node scripts/firebase-seed.mjs --project <id> --confirm   (OWNER-ONLY action, uses the owner's ADC)
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const ALREADY_EXISTS = 6; // gRPC status code returned by `create()` when the document exists

const args = process.argv.slice(2);
const flag = (name) => {
  const index = args.indexOf(name);
  return index === -1 ? undefined : args[index + 1];
};
const emulator = process.env.FIRESTORE_EMULATOR_HOST;
const projectId = flag("--project") ?? (emulator ? process.env.GCLOUD_PROJECT ?? "demo-vacay" : undefined);

if (!emulator) {
  if (!projectId || !args.includes("--confirm")) {
    console.error("Refusing to run: FIRESTORE_EMULATOR_HOST is not set. A real project needs --project <id> --confirm (owner-only).");
    process.exit(1);
  }
  console.warn(`OWNER-ONLY ACTION: seeding the REAL Firebase project "${projectId}" with the application default credentials.`);
}

// The defaults are TypeScript with `@/` imports: load them through the same transpiling loader the tests use.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
process.chdir(root);
const createLoader = createRequire(import.meta.url)("../tests/load-source.cjs");
const { defaults } = createLoader()("src/lib/content/defaults.ts");
const { CONTENT_KEYS } = createLoader()("src/lib/content/types.ts");
const { SCHEMA_VERSION } = createLoader()("src/lib/content/schema.ts");

const db = getFirestore(initializeApp({ projectId }));
const updatedAt = new Date().toISOString();
let created = 0;
for (const key of CONTENT_KEYS) {
  const doc = { schemaVersion: SCHEMA_VERSION[key], key, version: 1, published: { data: defaults[key], updatedAt }, draft: null };
  try {
    await db.collection("content").doc(key).create(doc);
    created += 1;
    console.log(`created content/${key}`);
  } catch (error) {
    if (error?.code !== ALREADY_EXISTS) throw error;
    console.log(`kept    content/${key} (already exists)`);
  }
}
console.log(`seed done: ${created} created, ${CONTENT_KEYS.length - created} kept (${emulator ? `emulator ${emulator}` : projectId})`);
