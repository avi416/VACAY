"use server";

import { updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { defaultContent } from "@/lib/content/defaults";
import { normalize, validate, type Issue } from "@/lib/content/fields";
import { CONTENT_TAG, toContent } from "@/lib/content/get";
import { siteModel, type SiteContent } from "@/lib/content/model";
import { ConflictError, deleteLead, listLeads, readDoc, saveImage, updateLeadStatus, writeDraft, writePublished, type Lead, type LeadStatus } from "@/lib/store";

export type EditorState = { content: SiteContent; revision: number; savedAt: string; publishedAt: string; unpublished: boolean };
export type SaveResult =
  | { ok: true; state: EditorState }
  | { ok: false; reason: "conflict" | "too-large" | "invalid" | "error"; issues?: Issue[] };

// Firestore limits a document to 1 MB; stay well under it.
const MAX_BYTES = 800_000;

async function editorState(): Promise<EditorState> {
  const [draft, published] = await Promise.all([readDoc("draft"), readDoc("published")]);
  const source = draft ?? published;
  return {
    content: source ? toContent(source.content) : defaultContent,
    revision: draft?.revision ?? 0,
    savedAt: draft?.updatedAt ?? "",
    publishedAt: published?.updatedAt ?? "",
    unpublished: Boolean(draft && (!published || draft.updatedAt > published.updatedAt)),
  };
}

export async function loadEditor(): Promise<EditorState> {
  await requireAdmin();
  return editorState();
}

async function save(input: unknown, baseRevision: number, publish: boolean): Promise<SaveResult> {
  const admin = await requireAdmin();
  // Never trust the browser's shape: rebuild the content from the model.
  const content = normalize(siteModel, input) as SiteContent;
  if (Buffer.byteLength(JSON.stringify(content)) > MAX_BYTES) return { ok: false, reason: "too-large" };
  if (publish) {
    const issues = validate(siteModel, content);
    if (issues.length) return { ok: false, reason: "invalid", issues: issues.slice(0, 30) };
  }
  try {
    await writeDraft(content, baseRevision, admin.email);
    if (publish) {
      await writePublished(content, admin.email);
      updateTag(CONTENT_TAG);
    }
    return { ok: true, state: await editorState() };
  } catch (error) {
    if (error instanceof ConflictError) return { ok: false, reason: "conflict" };
    console.error("Saving content failed", error);
    return { ok: false, reason: "error" };
  }
}

export async function saveDraftAction(content: unknown, baseRevision: number): Promise<SaveResult> {
  return save(content, baseRevision, false);
}

export async function publishAction(content: unknown, baseRevision: number): Promise<SaveResult> {
  return save(content, baseRevision, true);
}

const imageTypes: Record<string, { extension: "webp" | "jpg" | "png"; matches: (bytes: Buffer) => boolean }> = {
  "image/webp": { extension: "webp", matches: (b) => b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP" },
  "image/jpeg": { extension: "jpg", matches: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  "image/png": { extension: "png", matches: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
};

export async function uploadImageAction(form: FormData): Promise<{ ok: true; url: string } | { ok: false; message: string }> {
  await requireAdmin();
  const file = form.get("file");
  if (!(file instanceof File)) return { ok: false, message: "לא התקבל קובץ." };
  const type = imageTypes[file.type];
  if (!type) return { ok: false, message: "אפשר להעלות תמונות מסוג JPG, PNG או WebP בלבד." };
  if (file.size > 3_500_000) return { ok: false, message: "התמונה גדולה מדי. נסו תמונה קטנה יותר." };
  const bytes = Buffer.from(await file.arrayBuffer());
  // The declared type is the browser's word; the first bytes are the file's.
  if (!type.matches(bytes)) return { ok: false, message: "הקובץ אינו תמונה תקינה." };
  try {
    return { ok: true, url: await saveImage(bytes, type.extension, file.type) };
  } catch (error) {
    console.error("Image upload failed", error);
    return { ok: false, message: "ההעלאה נכשלה. נסו שוב." };
  }
}

export async function loadLeads(): Promise<Lead[]> {
  await requireAdmin();
  return listLeads();
}

export async function setLeadStatusAction(id: string, status: LeadStatus): Promise<void> {
  await requireAdmin();
  if (typeof id !== "string" || !/^[\w-]{1,80}$/.test(id) || !["new", "active", "done"].includes(status)) return;
  await updateLeadStatus(id, status);
}

export async function deleteLeadAction(id: string): Promise<void> {
  await requireAdmin();
  if (typeof id !== "string" || !/^[\w-]{1,80}$/.test(id)) return;
  await deleteLead(id);
}
