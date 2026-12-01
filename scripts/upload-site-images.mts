/**
 * Moves the site's own photographs and logos into Firebase Storage, where the admin keeps the images it uploads,
 * and points the content at them, so every image is managed from the admin.
 * Run it from a computer whose .env.local holds the Firebase server settings:
 *
 *   npm run images:upload              shows what would change; uploads and saves nothing
 *   npm run images:upload -- --write   uploads the files, then saves the draft and the published content
 *
 * Each file is stored once, under a name made from its path and its contents, so running it again uploads nothing new.
 * SVG files stay on the site: the admin does not take SVG, and they are a few kilobytes each.
 * The files under public/ stay as well: the built-in content still uses them if Firestore cannot be read.
 */
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import nextEnv from "@next/env";

const write = process.argv.includes("--write");
const root = process.cwd();
nextEnv.loadEnvConfig(root, false, { info: () => {}, error: console.error });

// Read after the settings are loaded: the store decides at import whether Firebase is configured.
const { storeMode } = await import("@/lib/store/mode");
if (storeMode !== "firestore") {
  console.error("Firebase is not configured: .env.local needs FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY.");
  process.exit(1);
}
const { readDoc, writeDraft, writePublished } = await import("@/lib/store");
const { adminApp } = await import("@/lib/store/firebase-admin");
const { normalize, validate } = await import("@/lib/content/fields");
const { siteModel } = await import("@/lib/content/model");
const { defaultContent } = await import("@/lib/content/defaults");
const { getStorage } = await import("firebase-admin/storage");

const UPDATED_BY = "העלאת תמונות האתר";
const MAX_BYTES = 800_000; // as in the admin: Firestore limits a document to 1 MB
const publicDir = path.join(root, "public");
const contentTypes: Record<string, string> = { ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg" };

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const isImage = (value: unknown): value is { src: string; alt: string } => isRecord(value) && typeof value.src === "string" && typeof value.alt === "string";
/** A file of this site (not an address elsewhere), other than SVG. */
const isLocalFile = (src: string) => src.startsWith("/") && !src.startsWith("//") && !/\.svg$/i.test(src.split(/[?#]/)[0]);

function collect(value: unknown, found: Set<string>) {
  if (isImage(value)) { if (isLocalFile(value.src)) found.add(value.src); return; }
  if (Array.isArray(value)) value.forEach((item) => collect(item, found));
  else if (isRecord(value)) Object.values(value).forEach((item) => collect(item, found));
}

function replaced(value: unknown, urls: Map<string, string>): unknown {
  if (isImage(value)) return { ...value, src: urls.get(value.src) ?? value.src };
  if (Array.isArray(value)) return value.map((item) => replaced(item, urls));
  if (isRecord(value)) return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, replaced(item, urls)]));
  return value;
}

const toContent = (stored: unknown) => normalize(siteModel, stored, defaultContent);
const [draft, published] = await Promise.all([readDoc("draft"), readDoc("published")]);
const publishedContent = published ? toContent(published.content) : defaultContent;
const draftContent = draft ? toContent(draft.content) : publishedContent;

const sources = new Set<string>();
collect(publishedContent, sources);
collect(draftContent, sources);

if (!sources.size) {
  console.log("Every image in the content is already in Firebase (or is an SVG file of the site). Nothing to do.");
  process.exit(0);
}

const bucket = getStorage(adminApp()).bucket();
const urls = new Map<string, string>();
const missing: string[] = [];
let uploaded = 0, present = 0, bytesTotal = 0;

async function upload(src: string) {
  const file = path.join(publicDir, decodeURIComponent(src.split(/[?#]/)[0]));
  const extension = path.extname(file).toLowerCase();
  if (!file.startsWith(publicDir + path.sep) || !contentTypes[extension]) { missing.push(`${src} (not an image file of the site)`); return; }
  let bytes: Buffer;
  try { bytes = await readFile(file); } catch { missing.push(`${src} (no such file under public/)`); return; }
  const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 10);
  const slug = src.replace(/^\/(images\/)?/, "").replace(/\.[^./]+$/, "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-+|-+$/g, "").toLowerCase() || "image";
  // Directly under images/: the Storage rules let anyone read images/{file}, one level deep.
  const objectPath = `images/site-${slug}-${hash}${extension === ".jpeg" ? ".jpg" : extension}`;
  urls.set(src, `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(objectPath)}?alt=media`);
  bytesTotal += bytes.length;
  if (!write) return;
  const target = bucket.file(objectPath);
  const [exists] = await target.exists();
  if (exists) { present++; return; }
  await target.save(bytes, { contentType: contentTypes[extension], resumable: false, metadata: { cacheControl: "public, max-age=31536000, immutable" } });
  uploaded++;
}

// A few at a time, so a slow connection does not open eighty uploads at once.
const queue = [...sources];
await Promise.all(Array.from({ length: 6 }, async () => { for (let src = queue.shift(); src; src = queue.shift()) await upload(src); }));

const nextPublished = normalize(siteModel, replaced(publishedContent, urls));
const nextDraft = normalize(siteModel, replaced(draftContent, urls));
const issues = validate(siteModel, nextPublished);
const size = Buffer.byteLength(JSON.stringify(nextDraft));

console.log(`Images in the content: ${sources.size} files of the site (SVG files stay on the site).`);
console.log(`To store in Firebase: ${urls.size} files, ${(bytesTotal / 1e6).toFixed(1)} MB.`);
if (missing.length) console.log(`Left as they are:\n  ${missing.join("\n  ")}`);
if (issues.length) {
  console.error("The content does not pass the admin's checks, so nothing was saved:");
  for (const issue of issues.slice(0, 20)) console.error(`  ${issue.path}: ${issue.message}`);
  process.exit(1);
}
if (size > MAX_BYTES) { console.error(`The content is too large to save (${size} bytes).`); process.exit(1); }

if (!write) {
  console.log(`Nothing uploaded or saved. Starting from: ${published ? "the published content" : "the built-in content"}${draft ? " and the saved draft" : ""}.`);
  console.log("Run again with --write to upload and save.");
  process.exit(0);
}

// A draft with changes not yet published stays a draft: the published copy is saved first, the draft after it.
// Otherwise the draft is saved first, so the admin does not report changes waiting to be published.
const draftDiffers = Boolean(draft) && JSON.stringify(nextDraft) !== JSON.stringify(nextPublished);
if (draftDiffers) {
  await writePublished(nextPublished, UPDATED_BY);
  await writeDraft(nextDraft, draft!.revision, UPDATED_BY);
} else {
  await writeDraft(nextDraft, draft?.revision ?? 0, UPDATED_BY);
  await writePublished(nextPublished, UPDATED_BY);
}
console.log(`Uploaded ${uploaded} files (${present} were already there). The draft and the published content now use them.`);
console.log("The site shows them within about a minute.");
process.exit(0);
