#!/usr/bin/env node
// One-time: applies the client's update of 2026-12-02 (docs: update.md parts 2-6) to the content in Firebase, AS A DRAFT.
//   1. Backup first, always (also in dry-run): site/*, content/*, content-history/* -> firebase-backup/<iso>.json.
//   2. For each key it touches: reads the PUBLISHED copy from Firestore, applies only the changes below, validates the
//      result, and saves it as the key's draft (saveDraftTo: the same write and version check as the admin).
//   It never publishes, never replaces a whole document with the in-code content, and keeps what the owner edited:
//   an item is matched by its id, only the listed fields are set, and an item the owner added is kept.
//   A key that already has an unpublished draft is skipped and reported (the owner's work in progress is not overwritten).
//   3. The one new photo (Paris) is uploaded to Storage content-images/<sha256:12>.webp, immutable cache.
// Dry-run by default; --write applies. Loads .env.local like Next does. Never prints an env value.
// Usage: node scripts/apply-client-update-2026-12.mjs [--write]
import { createHash } from "node:crypto";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const write = process.argv.includes("--write");
const unknown = process.argv.slice(2).filter((arg) => arg !== "--write");
if (unknown.length) { console.error("usage: node scripts/apply-client-update-2026-12.mjs [--write]"); process.exit(2); }

process.chdir(root);
require("@next/env").loadEnvConfig(root, false, { info() {}, error: () => console.error("could not read an env file") });
const createLoader = require("../tests/load-source.cjs");
const env = createLoader()("src/lib/admin/env.ts");
const load = createLoader({ "server-only": {}, "@/lib/admin/auth": env });
const admin = load("src/lib/firebase/admin.ts");
const { defaults } = load("src/lib/content/defaults.ts");
const { validateDoc } = load("src/lib/content/schema.ts");
const { readDoc, saveDraftTo } = load("src/lib/content/repository.ts");
const { createFirebaseProvider } = load("src/lib/content/firebase-provider.ts");

const bucketName = process.env.FIREBASE_STORAGE_BUCKET;
if (!admin.firebaseAdminReady() || !bucketName) { console.error("Firebase is not configured (.env.local: the FIREBASE_* settings and FIREBASE_STORAGE_BUCKET)."); process.exit(1); }

const clone = (value) => JSON.parse(JSON.stringify(value));
const byId = (list) => new Map(list.map((item) => [item.id, item]));
const renumber = (list) => list.map((item, order) => ({ ...item, order }));
const short = (text) => { const flat = String(text).replace(/\s+/g, " "); return flat.length > 70 ? `${flat.slice(0, 69)}…` : flat; };

/** Collects the lines of the report for one key. */
function reporter() {
  const lines = [];
  return {
    lines,
    set(target, field, value, label) {
      if (JSON.stringify(target[field]) === JSON.stringify(value)) return;
      lines.push(`  ~ ${label}: ${target[field] === undefined ? "(חדש)" : short(target[field])} -> ${short(value)}`);
      target[field] = value;
    },
    note(line) { lines.push(`  ${line}`); },
  };
}

/** A window's entries (its first group) follow the in-code window: its order, and `fields` per entry. `removed` ids go;
 *  an entry the owner added (not in code, not in `removed`) is kept at the end. */
function syncEntries(report, storedTile, codeTile, fields, removed, name) {
  const group = storedTile.dialog.groups[0];
  const wanted = codeTile.dialog.groups[0].entries;
  const stored = byId(group.entries);
  const next = [];
  for (const entry of wanted) {
    const mine = stored.get(entry.id);
    if (!mine) { report.note(`+ ${name}: ${entry.titleHe} (נוסף)`); next.push(clone(entry)); continue; }
    for (const field of fields) {
      if (field === "more.text") { if (mine.more && entry.more) report.set(mine.more, "text", entry.more.text, `${name} / ${entry.titleHe} / פירוט`); }
      else if (entry[field] !== undefined) report.set(mine, field, entry[field], `${name} / ${entry.titleHe} / ${field}`);
    }
    if (mine.image && mine.image.alt && mine.image.alt !== entry.image?.alt && fields.includes("titleHe")) report.set(mine.image, "alt", entry.image.alt, `${name} / ${entry.titleHe} / alt`);
    next.push(mine);
  }
  for (const entry of group.entries) {
    if (wanted.some((item) => item.id === entry.id)) continue;
    if (removed.includes(entry.id)) report.note(`- ${name}: ${entry.titleHe} (הוסר)`);
    else { report.note(`= ${name}: ${entry.titleHe} (פריט שהבעלים הוסיף, נשאר)`); next.push(entry); }
  }
  const before = group.entries.map((entry) => entry.id).join(",");
  group.entries = renumber(next);
  if (before !== group.entries.map((entry) => entry.id).join(",") && next.length === wanted.length) report.note(`~ ${name}: הסדר עודכן (${next.length} יעדים)`);
}

const CHANGES = {
  vacationCategories(data, code, report, paris) {
    const tile = (id) => [data.find((item) => item.id === id), code.find((item) => item.id === id)];
    const [city, cityCode] = tile("city");
    if (city) {
      syncEntries(report, city, cityCode, ["titleHe", "titleEn", "summary", "more.text"], ["uk", "japan"], "עירוניות");
      const france = city.dialog.groups[0].entries.find((entry) => entry.id === "france");
      if (france && paris) report.set(france, "image", { ...cityCode.dialog.groups[0].entries.find((entry) => entry.id === "france").image, src: paris }, "עירוניות / צרפת · פריז / תמונה");
    }
    const [beach, beachCode] = tile("beach");
    if (beach) syncEntries(report, beach, beachCode, ["summary"], ["beach-maldives", "beach-indonesia"], "חופים ואיים");
    const [family, familyCode] = tile("family");
    if (family) syncEntries(report, family, familyCode, ["summary"], [], "משפחתיות");
    const [couple, coupleCode] = tile("couple");
    if (couple) syncEntries(report, couple, coupleCode, [], ["romance-08", "romance-10"], "זוגיות");
  },
  homePage(data, code, report) {
    const islands = data.explore.tiles.find((item) => item.id === "islands");
    const islandsCode = code.explore.tiles.find((item) => item.id === "islands");
    if (islands && islandsCode) report.set(islands, "text", islandsCode.text, "אריחי ההשראה / חופים ואיים / שורת הסבר");
    if (data.features.vacay.image.alt.includes("המלדיביים")) report.set(data.features.vacay.image, "alt", code.features.vacay.image.alt, "כרטיס החופשות / alt");
    if (!data.tripServices) { data.tripServices = clone(code.tripServices); report.note('+ "כל מה שצריך לחופשה": הסקשן נוסף לניהול (6 אריחים, חלון ל-4 שירותים, משפט הפתיחה החדש)'); return; }
    report.set(data.tripServices, "intro", code.tripServices.intro, "כל מה שצריך לחופשה / שורת פתיחה");
    for (const item of code.tripServices.tiles) {
      const mine = data.tripServices.tiles.find((tile) => tile.id === item.id);
      if (!mine || !item.dialogTitle) continue;
      report.set(mine, "dialogTitle", item.dialogTitle, `כל מה שצריך לחופשה / ${item.title} / כותרת בחלון`);
      report.set(mine, "dialogText", item.dialogText, `כל מה שצריך לחופשה / ${item.title} / טקסט בחלון`);
    }
  },
  vacationsPage(data, code, report) {
    const before = data.hero.cards.length;
    data.hero.cards = renumber(data.hero.cards.filter((card) => card.id !== "beach-indonesia"));
    if (data.hero.cards.length !== before) report.note("- הכרטיסים המתחלפים בפתיחה: אינדונזיה (הוסר)");
  },
  cruiseCategories(data, code, report) {
    for (const item of code) {
      const mine = data.find((tile) => tile.id === item.id);
      if (mine) report.set(mine.dialog, "intro", item.dialog.intro, `${item.title} / פתיחה בחלון`);
    }
  },
  cruiseExtras(data, code, report) {
    const routes = byId(data.routes);
    if (routes.has("hawaii")) { report.note(`- מסלולים: ${routes.get("hawaii").title} (הוסר)`); data.routes = renumber(data.routes.filter((item) => item.id !== "hawaii")); }
    for (const item of code.routes) { const mine = data.routes.find((route) => route.id === item.id); if (mine) report.set(mine, "text", item.text, `מסלולים / ${item.title} / טקסט`); }
    report.set(data.alreadyAbroad, "text", code.alreadyAbroad.text, "כבר מתכננים טיול / טקסט");
    const cities = byId(data.alreadyAbroad.cities);
    const next = code.alreadyAbroad.cities.map((item) => { if (cities.has(item.id)) return cities.get(item.id); report.note(`+ ערי יציאה: ${item.name} (נוסף)`); return clone(item); });
    for (const item of data.alreadyAbroad.cities) if (!next.some((city) => city.id === item.id)) next.push(item);
    data.alreadyAbroad.cities = renumber(next);
    for (const item of code.companies) { const mine = data.companies.find((line) => line.id === item.id); if (mine && item.description) report.set(mine, "description", item.description, `חברות שייט / ${item.name} / תיאור`); }
  },
  cruisesPage(data, code, report) {
    report.set(data.headings.alreadyAbroad, "title", code.headings.alreadyAbroad.title, "כותרות / כבר מתכננים טיול");
    report.set(data.headings.future, "intro", code.headings.future.intro, "כותרות / הפלגות עתידיות / שורת פתיחה");
    report.set(data.headings.companies, "intro", code.headings.companies.intro, "כותרות / חברות שייט / שורת פתיחה");
  },
};

async function backup(db) {
  const exportDoc = async (ref) => {
    const snapshot = await ref.get();
    const collections = {};
    for (const sub of await ref.listCollections()) collections[sub.id] = await exportCollection(sub);
    return { data: snapshot.exists ? snapshot.data() : null, ...(Object.keys(collections).length ? { collections } : {}) };
  };
  const exportCollection = async (col) => { const docs = {}; for (const ref of await col.listDocuments()) docs[ref.id] = await exportDoc(ref); return docs; };
  const collections = {};
  for (const name of ["site", "content", "content-history"]) collections[name] = await exportCollection(db.collection(name));
  const dir = path.join(root, "firebase-backup");
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${new Date().toISOString().replace(/:/g, "-")}.json`);
  fs.writeFileSync(file, JSON.stringify({ createdAt: new Date().toISOString(), collections }, null, 2), { flag: "wx" });
  console.log(`גיבוי נשמר (backup saved): ${file}`);
  console.log(`  מסמכים (docs): ${Object.entries(collections).map(([name, docs]) => `${name}: ${Object.keys(docs).length}`).join(", ")}`);
}

async function main() {
  const app = await admin.getFirebaseAdminApp();
  const db = require("firebase-admin/firestore").getFirestore(app);
  const bucket = require("firebase-admin/storage").getStorage(app).bucket(bucketName);
  console.log(`יעד: פרויקט Firebase אמיתי (production) | ${write ? "כתיבה כטיוטה (write, drafts only)" : "הרצת ניסיון (dry-run)"}`);
  await backup(db);

  // The one new photo. In dry-run it is only named.
  const parisFile = path.join(root, "public/images/vacation/city/paris-sunset.webp");
  const bytes = fs.readFileSync(parisFile);
  const object = `content-images/${createHash("sha256").update(bytes).digest("hex").slice(0, 12)}.webp`;
  const paris = `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(object)}?alt=media`;
  const [present] = await bucket.file(object).exists();
  console.log(`תמונה חדשה (פריז): ${object} ${present ? "כבר ב-Storage" : write ? "מועלית" : "תועלה ב---write"}`);
  if (write && !present) await bucket.file(object).save(bytes, { resumable: false, contentType: "image/webp", metadata: { cacheControl: "public, max-age=31536000, immutable" } });

  const repo = createFirebaseProvider();
  const options = { provider: "firebase", storageBucket: bucket.name };
  const plans = [];
  let failed = false;
  for (const key of Object.keys(CHANGES)) {
    const doc = await readDoc(repo, key);
    console.log(`\n${key}:`);
    if (!doc?.published) { console.log("  אין גרסה מפורסמת ב-Firebase. דולג."); failed = true; continue; }
    if (doc.draft) { console.log("  יש כבר טיוטה שלא פורסמה במסך הניהול. דולג, כדי לא לדרוס אותה. פרסמו או בטלו אותה והריצו שוב."); failed = true; continue; }
    const data = clone(doc.published.data);
    const report = reporter();
    CHANGES[key](data, defaults[key], report, paris);
    if (!report.lines.length) { console.log("  אין שינוי (כבר מעודכן)."); continue; }
    for (const line of report.lines) console.log(line);
    const candidate = { ...doc, version: doc.version + 1, draft: { data, updatedAt: new Date().toISOString() } };
    const result = validateDoc(key, candidate, options);
    if (!result.ok) { failed = true; console.log(`  האימות נכשל (validation failed):`); for (const issue of result.issues.slice(0, 8)) console.log(`    ${issue.path}: ${issue.message}`); continue; }
    console.log(`  ${report.lines.length} שינויים, ${(Buffer.byteLength(JSON.stringify(candidate)) / 1024).toFixed(1)}KB, תקין. v${doc.version} -> טיוטה`);
    plans.push({ key, data, version: doc.version });
  }
  if (failed) { console.log("\nיש מפתחות שדולגו או נכשלו. לא נכתב דבר (nothing written)."); return 1; }
  if (!write) { console.log(`\nהרצת ניסיון: לא נכתב דבר. ${plans.length} מפתחות יישמרו כטיוטה עם --write (dry-run: nothing written)`); return 0; }
  for (const { key, data, version } of plans) { const next = await saveDraftTo(repo, key, data, version); console.log(`נשמרה טיוטה: ${key} v${next}`); }
  console.log("\nהטיוטות נשמרו. דבר לא פורסם: נכנסים למסך הניהול, בודקים כל אזור ולוחצים 'פרסום באתר'.");
  return 0;
}

main().then((code) => process.exit(code), (error) => {
  const raw = String(error?.code ?? error?.name ?? "");
  console.error(`העדכון נכשל (failed: ${/^[\w/.-]{1,64}$/.test(raw) ? raw : "unexpected"})`);
  process.exit(1);
});
