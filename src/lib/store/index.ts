import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { adminApp } from "./firebase-admin";
import { storeMode } from "./mode";

export type DocKind = "draft" | "published";
export type StoredDoc = { content: unknown; revision: number; updatedAt: string; updatedBy: string };
export type LeadStatus = "new" | "active" | "done";
export type Lead = {
  id: string; createdAt: string; status: LeadStatus;
  name: string; phone: string; email: string; tripType: string; destination: string;
  travelers: string; party: string; dates: string; flexible: string; notes: string; source: string;
};
export class ConflictError extends Error {}

const DATA_DIR = path.join(process.cwd(), ".data");
const localFile = (name: string) => path.join(DATA_DIR, `${name}.json`);

async function readLocal<T>(name: string): Promise<T | null> {
  try { return JSON.parse(await readFile(localFile(name), "utf8")) as T; } catch { return null; }
}
async function writeLocal(name: string, value: unknown) {
  await mkdir(DATA_DIR, { recursive: true });
  const temp = `${localFile(name)}.${randomUUID()}.tmp`;
  await writeFile(temp, JSON.stringify(value, null, 2), "utf8");
  await rename(temp, localFile(name));
}

async function firestore() {
  const { getFirestore } = await import("firebase-admin/firestore");
  return getFirestore(adminApp());
}

export async function readDoc(kind: DocKind): Promise<StoredDoc | null> {
  if (storeMode === "none") return null;
  if (storeMode === "local") return readLocal<StoredDoc>(kind);
  const snapshot = await (await firestore()).doc(`site/${kind}`).get();
  return snapshot.exists ? (snapshot.data() as StoredDoc) : null;
}

/** Saves the draft. Rejects when someone else saved since `baseRevision` was loaded. */
export async function writeDraft(content: unknown, baseRevision: number, updatedBy: string): Promise<StoredDoc> {
  const next = (current: StoredDoc | null): StoredDoc => {
    if ((current?.revision ?? 0) !== baseRevision) throw new ConflictError();
    return { content, revision: baseRevision + 1, updatedAt: new Date().toISOString(), updatedBy };
  };
  if (storeMode === "local") {
    const doc = next(await readLocal<StoredDoc>("draft"));
    await writeLocal("draft", doc);
    return doc;
  }
  if (storeMode !== "firestore") throw new Error("Storage is not configured");
  const db = await firestore();
  return db.runTransaction(async (transaction) => {
    const ref = db.doc("site/draft");
    const snapshot = await transaction.get(ref);
    const doc = next(snapshot.exists ? (snapshot.data() as StoredDoc) : null);
    transaction.set(ref, doc);
    return doc;
  });
}

/** Copies content to the public document and keeps the previous public version as a backup. */
export async function writePublished(content: unknown, updatedBy: string): Promise<StoredDoc> {
  const previous = await readDoc("published");
  const doc: StoredDoc = { content, revision: (previous?.revision ?? 0) + 1, updatedAt: new Date().toISOString(), updatedBy };
  if (storeMode === "local") {
    if (previous) await writeLocal("published-previous", previous);
    await writeLocal("published", doc);
    return doc;
  }
  if (storeMode !== "firestore") throw new Error("Storage is not configured");
  const db = await firestore();
  const batch = db.batch();
  if (previous) batch.set(db.doc(`site/published/history/${String(previous.revision).padStart(6, "0")}`), previous);
  batch.set(db.doc("site/published"), doc);
  await batch.commit();
  return doc;
}

export async function addLead(lead: Omit<Lead, "id" | "createdAt" | "status">): Promise<void> {
  const record = { ...lead, createdAt: new Date().toISOString(), status: "new" as const };
  if (storeMode === "local") {
    const all = (await readLocal<Lead[]>("leads")) ?? [];
    await writeLocal("leads", [{ id: randomUUID(), ...record }, ...all]);
  } else if (storeMode === "firestore") {
    await (await firestore()).collection("leads").add(record);
  }
}

export async function listLeads(): Promise<Lead[]> {
  if (storeMode === "local") return (await readLocal<Lead[]>("leads")) ?? [];
  if (storeMode !== "firestore") return [];
  const snapshot = await (await firestore()).collection("leads").orderBy("createdAt", "desc").limit(500).get();
  return snapshot.docs.map((doc) => ({ ...(doc.data() as Omit<Lead, "id">), id: doc.id }));
}

export async function updateLeadStatus(id: string, status: LeadStatus): Promise<void> {
  if (storeMode === "local") {
    const all = (await readLocal<Lead[]>("leads")) ?? [];
    await writeLocal("leads", all.map((lead) => (lead.id === id ? { ...lead, status } : lead)));
  } else if (storeMode === "firestore") {
    await (await firestore()).doc(`leads/${id}`).update({ status });
  }
}

export async function deleteLead(id: string): Promise<void> {
  if (storeMode === "local") {
    const all = (await readLocal<Lead[]>("leads")) ?? [];
    await writeLocal("leads", all.filter((lead) => lead.id !== id));
  } else if (storeMode === "firestore") {
    await (await firestore()).doc(`leads/${id}`).delete();
  }
}

/** Stores an uploaded image and returns its public address. */
export async function saveImage(bytes: Buffer, extension: "webp" | "jpg" | "png", contentType: string): Promise<string> {
  const name = `${new Date().toISOString().slice(0, 10)}-${randomUUID()}.${extension}`;
  if (storeMode === "local") {
    const dir = path.join(process.cwd(), "public", "uploads");
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, name), bytes);
    return `/uploads/${name}`;
  }
  if (storeMode !== "firestore") throw new Error("Storage is not configured");
  const { getStorage } = await import("firebase-admin/storage");
  const bucket = getStorage(adminApp()).bucket();
  const objectPath = `images/${name}`;
  await bucket.file(objectPath).save(bytes, { contentType, resumable: false, metadata: { cacheControl: "public, max-age=31536000, immutable" } });
  return `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(objectPath)}?alt=media`;
}
