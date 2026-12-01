#!/usr/bin/env node
// E9 (P-D8): moves the in-code content and its images into the owner's Firebase project.
//   1. Backup first, always (also in dry-run): site/*, content/*, content-history/* -> <backup-dir>/<iso>.json.
//   2. Images: every content ImageRef under /images/ (PNG/WebP only; SVG and data: stay in code) -> Storage
//      content-images/<sha256:12>.<ext>, immutable cache; an existing object is not uploaded again.
//   3. Content: content/<key> = { published: our defaults with Storage srcs, draft: null, version: old + 1 }.
//      Every doc is validated before anything is written; one transaction per key.
//   --remove-old is a separate mode: backup, then delete site/* (only that), no content write.
// Dry-run by default; --write applies. Loads .env.local like Next does (@next/env; the shell's env wins).
// Never prints an env value: only names, counts and sizes.
// Usage: npm run migrate:firebase [-- --write | -- --remove-old] [-- --backup-dir <dir>]
import { createHash } from "node:crypto";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import process from "node:process";
import { fileURLToPath, pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FOLDER = "content-images";
const CACHE_CONTROL = "public, max-age=31536000, immutable"; // the name is the content hash
const LOCAL_IMAGE = /^\/images\/[a-z0-9/_-]+\.(webp|png)$/;
const NO_ERRORS = "אין שגיאות (no errors)";
const DEFAULT_BACKUP_DIR = path.join(root, "firebase-backup"); // git-ignored
const ADMIN_ENV = "FIREBASE_PROJECT_ID, FIREBASE_WEB_API_KEY, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY";

class MigrationError extends Error {
  constructor(he, en) {
    super(`${he} ${en.startsWith("(") ? en : `(${en})`}`);
  }
}

function loadProject() {
  process.chdir(root); // the loader resolves `src/...` and `@/` from the cwd
  const createLoader = require("../tests/load-source.cjs");
  const env = createLoader()("src/lib/admin/env.ts");
  // The app's own Admin init and readiness check (src/lib/firebase/admin.ts), without the Next-only auth module.
  const admin = createLoader({ "server-only": {}, "@/lib/admin/auth": env })("src/lib/firebase/admin.ts");
  const load = createLoader();
  return {
    admin,
    defaults: load("src/lib/content/defaults.ts").defaults,
    keys: load("src/lib/content/types.ts").CONTENT_KEYS,
    schema: load("src/lib/content/schema.ts"),
  };
}

/** Every distinct local PNG/WebP src the data references (an object with a string `src`). */
function localImages(data, found = new Set()) {
  if (Array.isArray(data)) data.forEach((item) => localImages(item, found));
  else if (data && typeof data === "object") {
    if (typeof data.src === "string" && LOCAL_IMAGE.test(data.src) && !data.src.includes("..")) found.add(data.src);
    Object.values(data).forEach((value) => localImages(value, found));
  }
  return found;
}

/** A copy of the data with every mapped src replaced; width, height and alt are untouched. */
function rewriteSrcs(data, urls) {
  if (Array.isArray(data)) return data.map((item) => rewriteSrcs(item, urls));
  if (!data || typeof data !== "object") return data;
  const copy = Object.fromEntries(Object.entries(data).map(([key, value]) => [key, rewriteSrcs(value, urls)]));
  return typeof data.src === "string" && urls.has(data.src) ? { ...copy, src: urls.get(data.src) } : copy;
}

function readImage(src) {
  const file = path.join(root, "public", ...src.split("/").filter(Boolean));
  if (!fs.existsSync(file)) throw new MigrationError(`תמונה חסרה ב-public: ${src}`, `Missing image in public/: ${src}`);
  const bytes = fs.readFileSync(file);
  const ext = src.endsWith(".png") ? "png" : "webp";
  return { bytes, ext, name: `${createHash("sha256").update(bytes).digest("hex").slice(0, 12)}.${ext}` };
}

/** One document with its data and every subcollection, recursively (so --remove-old never deletes what was not saved). */
async function exportDoc(ref) {
  const snapshot = await ref.get();
  const collections = {};
  for (const sub of await ref.listCollections()) collections[sub.id] = await exportCollection(sub);
  return { data: snapshot.exists ? snapshot.data() : null, ...(Object.keys(collections).length ? { collections } : {}) };
}

async function exportCollection(col) {
  const docs = {};
  for (const ref of await col.listDocuments()) docs[ref.id] = await exportDoc(ref);
  return docs;
}

async function backup(db, dir, log) {
  const collections = {};
  for (const name of ["site", "content", "content-history"]) collections[name] = await exportCollection(db.collection(name));
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${new Date().toISOString().replace(/:/g, "-")}.json`);
  fs.writeFileSync(file, JSON.stringify({ createdAt: new Date().toISOString(), collections }, null, 2), { flag: "wx" });
  const counts = Object.entries(collections).map(([name, docs]) => `${name}: ${Object.keys(docs).length}`).join(", ");
  log(`גיבוי נשמר (backup saved): ${file}`);
  log(`  מסמכים (docs): ${counts}`);
  return Object.keys(collections.site).length;
}

function parseArgs(args) {
  const dirAt = args.indexOf("--backup-dir");
  const backupDir = dirAt === -1 ? DEFAULT_BACKUP_DIR : args[dirAt + 1];
  const unknown = args.filter((arg, i) => !["--write", "--remove-old", "--backup-dir"].includes(arg) && i !== dirAt + 1);
  if (unknown.length || !backupDir || backupDir.startsWith("--")) throw new MigrationError("ארגומנט לא מוכר", "(usage: migrate:firebase [-- --write | -- --remove-old] [-- --backup-dir <dir>])");
  // PR2-p2-appsec-2 F6: a backup holds real content - inside the repo it may only go to the git-ignored firebase-backup/.
  const resolved = path.resolve(backupDir);
  const inRepo = !path.relative(root, resolved).startsWith("..") && !path.isAbsolute(path.relative(root, resolved));
  const inIgnored = !path.relative(DEFAULT_BACKUP_DIR, resolved).startsWith("..") && !path.isAbsolute(path.relative(DEFAULT_BACKUP_DIR, resolved));
  if (inRepo && !inIgnored) throw new MigrationError("תיקיית הגיבוי בתוך הפרויקט חייבת להיות firebase-backup/", "(--backup-dir inside the repo must be under firebase-backup/)");
  return { write: args.includes("--write"), removeOld: args.includes("--remove-old"), backupDir: resolved };
}

function preflight(admin, env) {
  if (Boolean(env.FIRESTORE_EMULATOR_HOST) !== Boolean(env.FIREBASE_STORAGE_EMULATOR_HOST)) {
    throw new MigrationError(
      "מוגדר רק emulator אחד: צריך גם FIRESTORE_EMULATOR_HOST וגם FIREBASE_STORAGE_EMULATOR_HOST, או אף אחד",
      "Only one emulator host is set: set both FIRESTORE_EMULATOR_HOST and FIREBASE_STORAGE_EMULATOR_HOST, or neither",
    );
  }
  if (!admin.firebaseAdminReady()) {
    throw new MigrationError(`Firebase Admin לא מוגדר. נדרשים: ${ADMIN_ENV}`, `Firebase Admin is not configured. Needed: ${ADMIN_ENV}`);
  }
  if (!env.FIREBASE_STORAGE_BUCKET) throw new MigrationError("חסר FIREBASE_STORAGE_BUCKET", "FIREBASE_STORAGE_BUCKET is missing");
}

/** Builds and validates every doc; throws before any write when one fails. */
function buildDocs({ keys, schema, content, urls, bucket, existing, now }) {
  const docs = new Map();
  const failures = [];
  for (const key of keys) {
    const doc = {
      schemaVersion: schema.SCHEMA_VERSION[key],
      key,
      version: (existing.get(key) ?? 0) + 1,
      published: { data: rewriteSrcs(content[key], urls), updatedAt: now },
      draft: null,
    };
    const result = schema.validateDoc(key, doc, { provider: "firebase", storageBucket: bucket });
    if (result.ok) docs.set(key, { doc: result.doc, bytes: Buffer.byteLength(JSON.stringify(doc)) });
    else failures.push(...result.issues.slice(0, 5).map((issue) => `  ${key}: ${issue.path} - ${issue.message}`));
  }
  if (failures.length) throw new MigrationError(`האימות נכשל, לא נכתב דבר:\n${failures.join("\n")}`, "Validation failed, nothing was written");
  return docs;
}

/** Runs only after this run's backup: deletes site/* (with subcollections) and nothing else. */
async function removeOld(db, siteCount, log) {
  await db.recursiveDelete(db.collection("site"));
  log(`נמחקו ${siteCount} מסמכי site/* (deleted ${siteCount} site/* docs)`);
}

function loadEnvFiles() {
  const quiet = { info() {}, error: () => console.error("לא ניתן לקרוא קובץ env (could not read an env file)") };
  require("@next/env").loadEnvConfig(root, false, quiet);
}

/** One short line per key: images new / present, size against the limit, created or replaced. */
function summaryLine(key, data, images, bytes, existing, write, maxBytes) {
  const own = new Map([...localImages(data)].map((src) => [images.get(src).name, images.get(src)]));
  const fresh = [...own.values()].filter((image) => !image.present).length;
  const kb = `${(bytes / 1024).toFixed(1)}KB/${maxBytes / 1024}KB`;
  const from = existing.get(key);
  const state = from === undefined ? `${write ? "נוצר" : "ייווצר"} v1 (new)` : `${write ? "הוחלף" : "יוחלף"} v${from}->v${from + 1} (replaced)`;
  return `  ${key}: תמונות ${fresh} חדשות / ${own.size - fresh} קיימות (images new/present), ${kb}, ${state}`;
}

/** Runs the migration; returns the exit code. `content` replaces the in-code defaults (tests only). */
export async function migrate({ args = process.argv.slice(2), env = process.env, log = console.log, content } = {}) {
  const options = parseArgs(args);
  if (env === process.env) loadEnvFiles();
  const project = loadProject();
  preflight(project.admin, env);
  const app = await project.admin.getFirebaseAdminApp();
  const db = require("firebase-admin/firestore").getFirestore(app);
  const bucket = require("firebase-admin/storage").getStorage(app).bucket(env.FIREBASE_STORAGE_BUCKET);
  const data = content ?? project.defaults;

  const mode = options.removeOld ? "מחיקת site/* (remove-old)" : options.write ? "כתיבה (write)" : "הרצת ניסיון (dry-run)";
  log(`יעד: ${env.FIRESTORE_EMULATOR_HOST ? "emulator" : "פרויקט Firebase אמיתי (production)"} | ${mode}`);
  const siteCount = await backup(db, options.backupDir, log);
  if (options.removeOld) {
    await removeOld(db, siteCount, log);
    log(NO_ERRORS);
    return 0;
  }

  // Images: one upload per distinct file across all keys.
  const urlPrefix = `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${FOLDER}%2F`;
  const images = new Map();
  for (const src of localImages(Object.fromEntries(project.keys.map((key) => [key, data[key]])))) {
    const image = readImage(src);
    images.set(src, { ...image, present: (await bucket.file(`${FOLDER}/${image.name}`).exists())[0] });
  }
  const urls = new Map([...images].map(([src, image]) => [src, `${urlPrefix}${image.name}?alt=media`]));

  const existing = new Map();
  for (const key of project.keys) {
    const snapshot = await db.collection("content").doc(key).get();
    if (snapshot.exists) existing.set(key, Number(snapshot.get("version")) || 0);
  }
  const now = new Date().toISOString();
  const docs = buildDocs({ ...project, content: data, urls, bucket: bucket.name, existing, now });

  const pending = new Map([...images.values()].filter((image) => !image.present).map((image) => [image.name, image]));
  if (!options.write) {
    log(`הרצת ניסיון: לא נכתב דבר, ${pending.size} תמונות להעלאה. להחלה: -- --write (dry-run: nothing written)`);
  } else {
    for (const image of pending.values()) {
      await bucket.file(`${FOLDER}/${image.name}`).save(image.bytes, {
        resumable: false,
        contentType: `image/${image.ext}`,
        metadata: { cacheControl: CACHE_CONTROL },
      });
    }
    log(`הועלו ${pending.size} תמונות (uploaded ${pending.size} images)`);
    for (const [key, { doc }] of docs) {
      const ref = db.collection("content").doc(key);
      await db.runTransaction(async (tx) => {
        const current = await tx.get(ref);
        const base = current.exists ? Number(current.get("version")) || 0 : 0;
        if (base !== (existing.get(key) ?? 0)) throw new MigrationError(`content/${key} השתנה בזמן ההרצה`, `content/${key} changed during the run`);
        tx.set(ref, JSON.parse(JSON.stringify(doc)));
      });
    }
    log(`נכתבו ${docs.size} מסמכי content (wrote ${docs.size} content docs)`);
  }
  log("סיכום לפי מפתח (summary per key):");
  for (const key of project.keys) log(summaryLine(key, data[key], images, docs.get(key).bytes, existing, options.write, project.schema.DOC_MAX_BYTES));
  if (siteCount) log(`תזכורת: ${siteCount} מסמכי site/* עדיין קיימים, למחיקה: -- --remove-old (reminder: site/* still exists)`);
  log(NO_ERRORS);
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  migrate().then(
    (code) => process.exit(code),
    (error) => {
      // Our own messages only; an SDK error is reduced to its code or name (it may carry project details).
      const raw = String(error?.code ?? error?.name ?? "");
      const code = /^[\w/.-]{1,64}$/.test(raw) ? raw : "unexpected";
      console.error(error instanceof MigrationError ? error.message : `ההעברה נכשלה (migration failed: ${code})`);
      process.exit(1);
    },
  );
}
