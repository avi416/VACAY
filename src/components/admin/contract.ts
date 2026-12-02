// The admin actions the screen calls (architecture-E4 §5). LOCAL STUB until E4-09 `src/app/admin/actions.ts` lands:
// integration swaps the stubs below for the Server Actions with the same names and result shapes.
// shortcut: the stub keeps nothing on a server and never fails; integration adds `baseVersion` and the real errors.
import type { ContentIssue } from "@/lib/content/schema";
import type { ContentKey, ContentMap } from "@/lib/content/types";

export type ActionError =
  | "unauthorized" | "invalid" | "conflict" | "read_only" | "unavailable" | "rate_limited" | "forbidden_origin" | "no_draft"
  | "type" | "size" | "dimensions" | "duration" | "not_available" | "network" | "not_found"
  | "heic"; // client-only: a HEIC photo this browser cannot open (UPL-01 amendment 2026-11-30)

export type Failure = { ok: false; error: ActionError; issues?: ContentIssue[] };
export type Result<T extends object = object> = ({ ok: true } & T) | Failure;
export type UploadedImage = { src: string; width: number; height: number };
/** A stored hero video (cruises hero, 2026-12): its public address and what the server read from the file. */
export type UploadedVideo = { file: string; type: "mp4" | "webm"; width: number; height: number };
/** U-M: one earlier published copy of a key (repository listHistoryFrom); `date` is ISO. */
export type HistoryItem = { version: number; date: string };

export type AdminActions = {
  /** `baseVersion`: DraftView.version from getDraft, then the `version` of the last successful write; a mismatch is `conflict`. */
  saveDraft: <K extends ContentKey>(key: K, value: ContentMap[K], baseVersion: number) => Promise<Result<{ version: number }>>;
  publish: (key: ContentKey, baseVersion: number) => Promise<Result<{ version: number }>>;
  /** Drops the unpublished draft ("ביטול השינויים"). */
  discardDraft: (key: ContentKey, baseVersion: number) => Promise<Result<{ version: number }>>;
  uploadImage: (file: File) => Promise<Result<{ image: UploadedImage }>>;
  deleteImage: (path: string) => Promise<Result>;
  /** A hero video goes up in pieces (VIDEO_CHUNK_BYTES each), then `finishVideoUpload` checks and stores the whole. */
  uploadVideoPiece: (uploadId: string, index: number, piece: Blob) => Promise<Result>;
  finishVideoUpload: (uploadId: string, count: number) => Promise<Result<{ video: UploadedVideo }>>;
  deleteVideo: (path: string) => Promise<Result>;
  logout: () => Promise<void>;
  /** Refreshes the 30-minute idle stamp and nothing else (E4-R4); called only while the owner edits. */
  keepAlive: () => Promise<Result>;
  /** U-M: the key's earlier published copies, newest first (no data). */
  listVersions: (key: ContentKey) => Promise<Result<{ versions: HistoryItem[] }>>;
  /** U-M: one earlier copy -> the draft (never published); `baseVersion` as in saveDraft. */
  restoreVersion: (key: ContentKey, version: number, baseVersion: number) => Promise<Result<{ version: number }>>;
};

/** `unavailable`: a temporary infrastructure failure on the server. */
export type LoginError = "invalid" | "rate_limited" | "not_configured" | "forbidden_origin" | "unavailable";
/** E4-09 `login` redirects to /admin on success; the stub resolves `null` and the form navigates itself. */
// The form always passes `null` as state, so the server's own (possibly narrower) LoginError still fits.
export type LoginAction = (state: null, form: FormData) => Promise<{ error: LoginError } | null>;
export const stubLogin: LoginAction = async () => null;

const hex12 = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (byte) => byte.toString(16).padStart(2, "0")).join("");
const imageSize = (file: File) =>
  createImageBitmap(file).then(({ width, height }) => ({ width, height }), () => ({ width: 1600, height: 1000 }));

export const stubActions: AdminActions = {
  saveDraft: async (_key, _value, baseVersion) => ({ ok: true, version: baseVersion + 1 }),
  publish: async (_key, baseVersion) => ({ ok: true, version: baseVersion + 1 }),
  discardDraft: async (_key, baseVersion) => ({ ok: true, version: baseVersion + 1 }),
  // The dev-local path shape (DEV_UPLOAD_SRC) so the validator accepts it with provider "local".
  uploadImage: async (file) => ({ ok: true, image: { src: `/uploads-dev/${hex12()}.${file.type === "image/png" ? "png" : "webp"}`, ...(await imageSize(file)) } }),
  deleteImage: async () => ({ ok: true }),
  uploadVideoPiece: async () => ({ ok: true }),
  finishVideoUpload: async () => ({ ok: true, video: { file: `/uploads-dev/${hex12()}.mp4`, type: "mp4", width: 1280, height: 720 } }),
  deleteVideo: async () => ({ ok: true }),
  logout: async () => {},
  keepAlive: async () => ({ ok: true }),
  listVersions: async () => ({ ok: true, versions: [] }),
  restoreVersion: async (_key, _version, baseVersion) => ({ ok: true, version: baseVersion + 1 }),
};

/** Hebrew text for every failure code; no technical terms (owner rule E4-10). */
export const ERROR_TEXT: Record<ActionError, string> = {
  unauthorized: "פג הזמן של הכניסה. צריך להיכנס שוב.",
  invalid: "יש שדות שצריך לתקן. הם מסומנים ליד כל שדה.",
  // 2026-12-01 P-D7: the parallel admin's wording.
  conflict: "מישהו אחר שמר שינויים בזמן שערכתם. צריך לרענן את העמוד כדי לראות את הגרסה העדכנית, ואז לערוך שוב.",
  read_only: "הניהול עדיין לא הופעל, ולכן אי אפשר לשמור.",
  unavailable: "הפעולה לא הצליחה כרגע. נסו שוב בעוד כמה דקות.",
  rate_limited: "הגעתם למספר השמירות המרבי לשעה. נסו שוב מאוחר יותר.",
  forbidden_origin: "הפעולה לא בוצעה. רעננו את העמוד ונסו שוב (שינויים שלא נשמרו יימחקו).",
  no_draft: "אין שינויים שמורים לפרסום.",
  type: "אי אפשר להשתמש בקובץ הזה. בחרו תמונה מהטלפון או מהמחשב.",
  heic: "לא הצלחנו לפתוח את התמונה הזאת במחשב הזה. אפשר להעלות אותה ישירות מהטלפון, מתוך ״תמונות״, או לבחור תמונה אחרת.",
  size: "התמונה גדולה מדי גם אחרי הקטנה. נסו תמונה קטנה יותר.",
  dimensions: "מידות התמונה גדולות מדי. נסו תמונה קטנה יותר.",
  duration: "הסרטון ארוך מדי. אפשר להעלות סרטון של עד 30 שניות.",
  not_available: "העלאת תמונות עדיין לא זמינה.",
  not_found: "הגרסה הזאת כבר לא שמורה. רעננו את העמוד כדי לראות את הגרסאות שנשארו.",
  network: "אין חיבור. בדקו את החיבור לאינטרנט ונסו שוב.",
};
