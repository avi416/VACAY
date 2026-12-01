#!/usr/bin/env node
// E9-B (docs/firebase-sync.md step 7b): once every content key lives in Firebase, removes what only the in-code
// content needed: the seed script with its npm script and tests, and the local copies of images that only the in-code
// defaults reference and that are already in Storage. Writes src/content/firebase-only.json.
//   1. Preflight, always: content/<key> exists with a valid published copy for every key, every content image src is a
//      content-images/ object that exists. Otherwise: exit 1, "run migrate:firebase --write first".
//   2. Dry-run by default: prints what --write would remove. --write applies.
// Images used by the site code itself (any file in src/ outside src/content/ and the defaults module: a path, a path
// prefix, or an @/content import) stay, and so do SVGs, logos, icons and brand files.
// Loads .env.local like the migration (@next/env; the shell's env wins). Never prints an env value.
// Usage: npm run cleanup:local-content [-- --write] [-- --root <dir>]   (--root: a copy of the repo, tests only)
import { createHash } from "node:crypto";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import process from "node:process";
import { fileURLToPath, pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FOLDER = "content-images";
const LOCAL_IMAGE = /^\/images\/[a-z0-9/_-]+\.(webp|png)$/; // as scripts/migrate-to-firebase.mjs
const PROTECTED = /(^|[/_-])(logos?|icons?|brand|favicon[a-z-]*)([/_.-]|$)|\/cruise-lines\//;
const SEED = "scripts/firebase-seed.mjs";
const SEED_TESTS = ["tests/firebase-seed.test.mjs"];
const MANIFEST = "src/content/firebase-only.json";
const DEFAULTS_MODULE = "src/lib/content/defaults.ts"; // the in-code defaults themselves, not site code
// Not image uses: pages-model.ts is the page defaults (defaults.ts imports pageDefaults); photo-credits.ts uses a src
// only as the /legal credit row's key, the file is never shown.
const NOT_IMAGE_USES = [DEFAULTS_MODULE, "src/lib/content/pages-model.ts", "src/lib/photo-credits.ts"];
const ADMIN_ENV = "FIREBASE_PROJECT_ID, FIREBASE_WEB_API_KEY, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY";
const RUN_MIGRATE = "הריצו קודם migrate:firebase -- --write (run migrate:firebase --write first)";
const NEXT_COMMANDS = [
  "npm run lint -- --max-warnings=0",
  "npx tsc --noEmit",
  "npm run build",
  "npm test",
  "git status --short",
  "git add -u",
  "git add src/content/firebase-only.json",
  'git commit -m "chore: read content only from Firebase; remove migrated local images, seed and demo content"',
  "git push -u origin firebase-only-cleanup",
];

export class CleanupError extends Error {
  constructor(he, en) {
    super(`${he} (${en})`);
  }
}

function parseArgs(args) {
  const rootAt = args.indexOf("--root");
  const root = rootAt === -1 ? REPO : args[rootAt + 1];
  const unknown = args.filter((arg, i) => !["--write", "--root"].includes(arg) && (rootAt === -1 || i !== rootAt + 1));
  if (unknown.length || !root || root.startsWith("--")) throw new CleanupError("ארגומנט לא מוכר", "usage: cleanup:local-content [-- --write] [-- --root <dir>]");
  // PR2-p2-appsec-2 E1: --root (a temp copy for the tests) only against the emulators, never on a real project.
  if (rootAt !== -1 && !process.env.FIRESTORE_EMULATOR_HOST) throw new CleanupError("--root מותר רק בטסטים מול האמולטור", "--root is for emulator tests only");
  return { write: args.includes("--write"), root: path.resolve(root) };
}

/** The project's own modules, from `root` (the loader resolves `src/` and `@/` from the cwd). */
function loadProject(root) {
  process.chdir(root);
  const createLoader = require("../tests/load-source.cjs"); // this repo's loader: its typescript is installed here
  const env = createLoader()("src/lib/admin/env.ts");
  const load = createLoader({ "server-only": {}, "@/lib/admin/auth": env });
  return {
    load,
    admin: load("src/lib/firebase/admin.ts"),
    defaults: load(DEFAULTS_MODULE).defaults,
    keys: load("src/lib/content/types.ts").CONTENT_KEYS,
    schema: load("src/lib/content/schema.ts"),
  };
}

/** Every `src` string in the value (cycle-safe: content modules share objects). */
function srcs(value, found = new Set(), seen = new Set()) {
  if (!value || typeof value !== "object" || seen.has(value)) return found;
  seen.add(value);
  if (typeof value.src === "string") found.add(value.src);
  for (const child of Object.values(value)) srcs(child, found, seen);
  return found;
}

const localImages = (value) => new Set([...srcs(value)].filter((src) => LOCAL_IMAGE.test(src) && !src.includes("..")));

function walkFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(file, out);
    else if (/\.(tsx?|mjs|js|css)$/.test(entry.name)) out.push(file);
  }
  return out;
}

const IMPORT = /import\s+(?!type\s)([^;]*?)\s+from\s+["']@\/content\/([^"']+)["']/g;

/** The names a (non-type) import statement brings in: `x`, `x as y`, `* as ns`, a default import. */
function importedNames(clause) {
  if (/^\*\s+as\s/.test(clause)) return ["*"];
  const named = clause.match(/\{([^}]*)\}/);
  const names = named ? named[1].split(",").map((part) => part.trim()).filter((part) => part && !part.startsWith("type ")).map((part) => part.split(/\s+as\s+/)[0]) : [];
  const head = clause.replace(/\{[^}]*\}/, "").replace(/,/g, " ").trim();
  return head ? [...names, "default"] : names;
}

/**
 * What the site code uses itself, so it stays in public/: every image path or path prefix (a template like
 * `/images/cards/owner/${file}.webp`) written in src/ outside src/content/ and the defaults module, and every image
 * inside the @/content values those files import (hires-media.ts, the headers and heroes).
 * shortcut: relative imports into src/content are not followed; the code base imports content through @/content only.
 */
export function codeImages(root, load) {
  const exact = new Set();
  const prefixes = new Set();
  const contentDir = path.join(root, "src", "content") + path.sep;
  for (const file of walkFiles(path.join(root, "src"))) {
    if (file.startsWith(contentDir) || NOT_IMAGE_USES.some((skip) => file === path.join(root, skip))) continue;
    const text = fs.readFileSync(file, "utf8");
    // A quoted path is kept; a quoted folder is kept only as a template prefix ("/images/cards/owner/${").
    for (const [, ref, template] of text.matchAll(/["'`](\/images\/[A-Za-z0-9/_.-]+)(\$\{)?/g)) {
      if (/\.[a-z0-9]+$/i.test(ref)) exact.add(ref);
      else if (template) prefixes.add(ref);
    }
    for (const [, clause, module] of text.matchAll(IMPORT)) {
      const base = path.join(root, "src", "content", module);
      const exports = load([`${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")].find((candidate) => fs.existsSync(candidate)) ?? `${base}.ts`);
      for (const name of importedNames(clause)) for (const src of localImages(name === "*" ? exports : exports[name])) exact.add(src);
    }
  }
  return (src) => exact.has(src) || [...prefixes].some((prefix) => src.startsWith(prefix));
}

const storageName = (bytes, ext) => `${createHash("sha256").update(bytes).digest("hex").slice(0, 12)}.${ext}`;

function envPreflight(admin, env) {
  if (Boolean(env.FIRESTORE_EMULATOR_HOST) !== Boolean(env.FIREBASE_STORAGE_EMULATOR_HOST)) {
    throw new CleanupError("מוגדר רק emulator אחד", "set both FIRESTORE_EMULATOR_HOST and FIREBASE_STORAGE_EMULATOR_HOST, or neither");
  }
  if (!admin.firebaseAdminReady()) throw new CleanupError(`Firebase Admin לא מוגדר. נדרשים: ${ADMIN_ENV}`, `Firebase Admin is not configured. Needed: ${ADMIN_ENV}`);
  if (!env.FIREBASE_STORAGE_BUCKET) throw new CleanupError("חסר FIREBASE_STORAGE_BUCKET", "FIREBASE_STORAGE_BUCKET is missing");
}

/** Every key has a valid published Firestore copy and every image of it is an existing content-images/ object. */
async function contentPreflight({ db, bucket, keys, schema }) {
  const urlPrefix = `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${FOLDER}%2F`;
  const problems = [];
  const names = new Set();
  for (const key of keys) {
    const snapshot = await db.collection("content").doc(key).get();
    if (!snapshot.exists) {
      problems.push(`  content/${key}: חסר (missing)`);
      continue;
    }
    const doc = snapshot.data();
    const valid = schema.validateDoc(key, doc, { provider: "firebase", storageBucket: bucket.name });
    if (!valid.ok || !doc.published) {
      problems.push(`  content/${key}: ${valid.ok ? "אין גרסה מפורסמת (no published copy)" : "לא תקין (invalid)"}`);
      continue;
    }
    for (const src of srcs(doc)) {
      if (LOCAL_IMAGE.test(src)) problems.push(`  content/${key}: תמונה מקומית (local image) ${src}`);
      else if (src.startsWith(urlPrefix)) names.add(src.slice(urlPrefix.length).replace(/\?.*$/, ""));
    }
  }
  for (const name of [...names].sort()) {
    if (!(await bucket.file(`${FOLDER}/${name}`).exists())[0]) problems.push(`  ${FOLDER}/${name}: חסר ב-Storage (missing in Storage)`);
  }
  if (problems.length) throw new CleanupError(`חסר תוכן ב-Firebase, לא נמחק דבר:\n${problems.join("\n")}\n${RUN_MIGRATE}`, "Firebase is missing content, nothing was removed");
}

/** The removal plan: files, package.json script edits, the manifest. Reads only. */
async function plan({ root, project, bucket }) {
  const seedFiles = [SEED, ...SEED_TESTS].filter((file) => fs.existsSync(path.join(root, file)));
  const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  const scripts = {};
  for (const [name, command] of Object.entries(pkg.scripts ?? {})) {
    if (command.includes("firebase-seed.mjs")) scripts[name] = null; // removed
    else if (SEED_TESTS.some((test) => command.includes(` ${test}`))) scripts[name] = SEED_TESTS.reduce((cmd, test) => cmd.replaceAll(` ${test}`, ""), command);
  }

  const usedByCode = codeImages(root, project.load);
  const removed = [];
  const kept = { code: [], protected: [], notStored: [] };
  for (const src of [...localImages(project.defaults)].sort()) {
    const file = path.join(root, "public", ...src.split("/").filter(Boolean));
    if (PROTECTED.test(src)) kept.protected.push(src);
    else if (usedByCode(src)) kept.code.push(src);
    else if (!fs.existsSync(file)) continue; // already removed
    else if (!(await bucket.file(`${FOLDER}/${storageName(fs.readFileSync(file), path.extname(src).slice(1))}`).exists())[0]) kept.notStored.push(src);
    else removed.push(src);
  }
  return { seedFiles, scripts, pkg, removed, kept };
}

function report(p, write, out) {
  const verb = write ? "נמחק (removed)" : "יימחק (would remove)";
  out(`(א) סקריפט הזריעה (seed) - ${verb}:`);
  for (const file of p.seedFiles) out(`  ${file}`);
  for (const [name, command] of Object.entries(p.scripts)) out(`  package.json "${name}": ${command === null ? "הסקריפט נמחק (script removed)" : "הטסט של ה-seed הוצא (seed test dropped)"}`);
  if (!p.seedFiles.length && !Object.keys(p.scripts).length) out("  אין (none)");
  out(`(ב) תמונות מקומיות ב-public/ שנמצאות ב-Storage - ${verb}: ${p.removed.length}`);
  for (const src of p.removed) out(`  public${src}`);
  out(`  נשארות (kept): ${p.kept.code.length} בשימוש הקוד (used by the site code), ${p.kept.protected.length} לוגו/אייקון (logo/icon), ${p.kept.notStored.length} לא ב-Storage (not in Storage)`);
  for (const src of p.kept.notStored) out(`  לא ב-Storage, נשארת (not in Storage, kept): public${src}`);
  out(`(ג) ${write ? "נכתב (written)" : "ייכתב (would write)"}: ${MANIFEST}`);
}

function apply(root, p) {
  for (const file of p.seedFiles) fs.rmSync(path.join(root, file));
  for (const src of p.removed) fs.rmSync(path.join(root, "public", ...src.split("/").filter(Boolean)));
  if (Object.keys(p.scripts).length) {
    const scripts = Object.fromEntries(Object.entries(p.pkg.scripts).flatMap(([name, command]) =>
      !Object.hasOwn(p.scripts, name) ? [[name, command]] : p.scripts[name] === null ? [] : [[name, p.scripts[name]]]));
    fs.writeFileSync(path.join(root, "package.json"), `${JSON.stringify({ ...p.pkg, scripts }, null, 2)}\n`);
  }
  fs.writeFileSync(path.join(root, MANIFEST), `${JSON.stringify({ firebaseOnly: true, removedImages: p.removed }, null, 2)}\n`);
}

function loadEnvFiles(root) {
  const quiet = { info() {}, error: () => console.error("לא ניתן לקרוא קובץ env (could not read an env file)") };
  require("@next/env").loadEnvConfig(root, false, quiet);
}

/** Runs the cleanup; returns the exit code. */
export async function cleanup({ args = process.argv.slice(2), env = process.env, out = console.log } = {}) {
  const options = parseArgs(args);
  if (env === process.env) loadEnvFiles(options.root);
  const project = loadProject(options.root);
  envPreflight(project.admin, env);
  const app = await project.admin.getFirebaseAdminApp();
  const db = require("firebase-admin/firestore").getFirestore(app);
  const bucket = require("firebase-admin/storage").getStorage(app).bucket(env.FIREBASE_STORAGE_BUCKET);

  out(`יעד: ${env.FIRESTORE_EMULATOR_HOST ? "emulator" : "פרויקט Firebase אמיתי (production)"} | ${options.write ? "כתיבה (write)" : "הרצת ניסיון (dry-run)"}`);
  await contentPreflight({ db, bucket, keys: project.keys, schema: project.schema });
  out(`בדיקה מקדימה עברה: ${project.keys.length} מפתחות ב-Firebase (preflight passed)`);
  const p = await plan({ root: options.root, project, bucket });
  report(p, options.write, out);
  if (!options.write) {
    out("הרצת ניסיון: לא נמחק דבר. להחלה: npm run cleanup:local-content -- --write (dry-run: nothing removed)");
    return 0;
  }
  apply(options.root, p);
  out("הפקודות הבאות (next commands):");
  for (const command of NEXT_COMMANDS) out(`  ${command}`);
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  cleanup().then(
    (code) => process.exit(code),
    (error) => {
      // Our own messages only; an SDK error is reduced to its code or name (it may carry project details).
      const raw = String(error?.code ?? error?.name ?? "");
      const code = /^[\w/.-]{1,64}$/.test(raw) ? raw : "unexpected";
      console.error(error instanceof CleanupError ? error.message : `הניקוי נכשל (cleanup failed: ${code}). ${RUN_MIGRATE}`);
      process.exit(1);
    },
  );
}
