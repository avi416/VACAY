"use client";
// The admin screen (architecture-E4 §5; 2026-12-02: the layout of a WordPress admin on our content layer). Three kinds
// of view inside the shell (AdminHeader.tsx): the dashboard (boxes), an area (rows that open on click, with the
// "פרסום" box and "גרסאות קודמות" in a side column on desktop) and the earlier versions of every area. Under 80rem the
// "פרסום" box is the fixed bottom bar: the status line, "שמירה בלי לפרסם" and "פרסום באתר". State: `data` (being edited),
// `saved` (last draft saved), `published` (live on the site); per-key save/publish with versions, as before. Edits
// survive moving between views. The view itself lives in the URL hash (useViewState).
import { type ComponentType, type ReactNode, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { site } from "@/content/site";
import type { ContentIssue, ValidateOptions } from "@/lib/content/schema";
import { MAX_VIDEO_BYTES, VIDEO_CHUNK_BYTES } from "@/lib/video/inspect";
import { CONTENT_KEYS, type ContentKey, type ContentMap } from "@/lib/content/types";
import { cn } from "@/lib/styles";
import { adminActions } from "./actions";
import { headerLink, useReportStatus, useShell, useViewState } from "./AdminHeader";
import { AdminSearch } from "./AdminSearch";
import { type AreaId, AREAS, type View } from "./areas";
import { type ActionError, type AdminActions, ERROR_TEXT, type HistoryItem } from "./contract";
import { Dashboard } from "./Dashboard";
import { type Editor, EditorContext } from "./Fields";
import { HistoryRow } from "./HistoryRow";
import { prepareImage } from "./image";
import { ImagesPanel } from "./ImagesPanel";
import { checkKey, type Path, same, savedUploads, setAt, sortManaged } from "./model";
import { BusinessPanel, CruisesPanel, HomePanel, VacationsPanel } from "./Panels";
import { ContactPagePanel, CruisesPagePanel, HomePagePanel, VacationsPagePanel } from "./PagePanels";
import { KEY_LABEL, plainPath, when } from "./plain";
import { type Notice, PublishBox } from "./PublishBox";
import { useConfirm } from "./useConfirm";
import { clearStash, readStash, stashEdits, useKeepAlive } from "./useKeepAlive";
import styles from "./admin.module.css";

export type { AreaId } from "./areas";

// The fields of each area (areas.ts holds the rest: label, icon, public page, content keys).
const PANELS: Record<AreaId, { Panel: ComponentType; Pages: ComponentType | null }> = {
  home: { Panel: HomePanel, Pages: HomePagePanel },
  vacations: { Panel: VacationsPanel, Pages: VacationsPagePanel },
  cruises: { Panel: CruisesPanel, Pages: CruisesPagePanel },
  contact: { Panel: ContactPagePanel, Pages: null },
  images: { Panel: ImagesPanel, Pages: null },
  business: { Panel: BusinessPanel, Pages: null },
};

const noSubscribe = () => () => {};
const EXPIRED_TEXT = `${ERROR_TEXT.unauthorized} השינויים שלא נשמרו שמורים בדפדפן הזה ויחזרו אחרי הכניסה.`;
type SummaryRow = { path: string; label: string; message: string; field: boolean };
const RECENT_MAX = 5;

const fullPath = (key: ContentKey, issue: ContentIssue) =>
  !issue.path || issue.path === "(שורש)" ? key : issue.path.startsWith("[") ? `${key}${issue.path}` : `${key}.${issue.path}`;

/** The parallel admin's wording for a failed save or publish, on our action codes. */
function failureText(kind: "save" | "publish", error: ActionError): string {
  if (error === "invalid") return kind === "publish" ? "עוד לא פורסם. צריך קודם לתקן את הדברים הבאים:" : "עוד לא נשמר. צריך קודם לתקן את הדברים הבאים:";
  if (error === "network") return kind === "publish" ? "הפרסום לא הצליח. בדקו שיש חיבור לאינטרנט ונסו שוב." : "השמירה לא הצליחה. בדקו שיש חיבור לאינטרנט ונסו שוב.";
  if (error === "unauthorized") return EXPIRED_TEXT;
  return ERROR_TEXT[error];
}

// The summary names each field by its on-screen label when it is rendered; otherwise by its plain-Hebrew path.
function summarize(issues: Map<string, string[]>, data: ContentMap): SummaryRow[] {
  return [...issues].flatMap(([path, messages]) => {
    const field = document.getElementsByName(path)[0] as HTMLInputElement | undefined;
    const label = field?.labels?.[0]?.textContent || plainPath(path, data);
    return messages.map((message) => ({ path, label, message, field: !!field }));
  });
}

/** `unpublished`: keys whose saved draft is not on the site yet (DraftView.hasUnpublishedChanges). */
/** `versions`: DraftView.version per key (the base of the next write; missing = 0, never managed). */
/** `validate`: the server's validate options (provider name, FIREBASE_STORAGE_BUCKET; public values), so both checks agree. */
/** `recovered`: keys whose stored copy was corrupt and was replaced on load by the published copy or the defaults. */
/** `publishedAt`: ISO time of the latest publish of any key, or null when the site still shows the starting content. */
/** `publishTimes`: ISO time of the latest publish of each key that has one (the dashboard's "פעילות אחרונה"). */
/** `initialView`: the view on load without the shell (the UI tests open an area directly; on the site the shell's hash decides). */
/** The video wording of the upload failures; any other code keeps ERROR_TEXT. */
const VIDEO_ERROR_TEXT: Partial<Record<ActionError, string>> = {
  type: "אי אפשר להשתמש בקובץ הזה. צריך סרטון מסוג MP4 או WebM.",
  size: "הסרטון גדול מדי. אפשר להעלות סרטון של עד 15MB.",
  dimensions: "הסרטון רחב מדי. אפשר להעלות סרטון של עד 1920 על 1080 פיקסלים.",
  not_available: "העלאת וידאו עדיין לא זמינה.",
};
const IS_VIDEO = /\.(mp4|webm)(\?|$)/;

type Props = {
  initial: ContentMap; unpublished?: readonly ContentKey[]; versions?: Partial<Record<ContentKey, number>>; actions?: AdminActions;
  validate?: ValidateOptions; recovered?: readonly ContentKey[]; publishedAt?: string | null; initialView?: View;
  publishTimes?: Partial<Record<ContentKey, string>>;
};

export function AdminScreen({
  initial, unpublished = [], versions: initialVersions = {}, actions = adminActions, validate, recovered = [], publishedAt: initialPublishedAt = null,
  initialView = "dashboard", publishTimes: initialPublishTimes,
}: Props) {
  const router = useRouter();
  const start = useMemo(() => sortManaged(initial), [initial]);
  const [data, setData] = useState(start);
  const [saved, setSaved] = useState(start);
  // The published copy itself is not loaded; `null` only marks a key as "differs from what is saved".
  const [published, setPublished] = useState(() => ({ ...start, ...Object.fromEntries(unpublished.map((key) => [key, null])) }) as ContentMap);
  const [versions, setVersions] = useState(initialVersions);
  const [publishedAt, setPublishedAt] = useState(initialPublishedAt);
  const [publishTimes, setPublishTimes] = useState(initialPublishTimes ?? {});
  // Inside the shell the view is the shell's (the side menu changes it); alone (the UI tests) it is local.
  const localView = useViewState(initialView);
  const shell = useShell();
  const { view, open: go } = shell ?? localView;
  /** The view a search result was opened in: its hint says the field is marked. */
  const [found, setFound] = useState<View | null>(null);
  const [shown, setShown] = useState(view);
  const [issues, setIssues] = useState<Map<string, string[]>>(new Map());
  const [summary, setSummary] = useState<SummaryRow[]>([]);
  const [notice, setNotice] = useState<Notice>(null);
  // A new view (from the menu, a link or the browser's back button) starts clean: no old message, no search hint.
  if (shown !== view) {
    setShown(view);
    setNotice(null);
    if (found !== view) setFound(null);
  }
  const [busy, setBusy] = useState<"" | "save" | "publish" | "other">("");
  const [confirmDialog, confirm] = useConfirm();
  const [previews] = useState(() => new Map<string, string>()); // stable mutable stores, never rendered from directly
  const [uploads] = useState(() => new Set<string>());
  const summaryRef = useRef<HTMLDivElement>(null);
  const editRef = useRef<HTMLDivElement>(null);
  const reportStatus = useReportStatus();
  // Keys rewritten on the server (discard, restore); their data is taken from the next server render (router.refresh).
  // `draft`: the key now holds an unpublished draft (restore), so it must not count as published.
  const [reload, setReload] = useState<{ keys: readonly ContentKey[]; from: ContentMap; draft: boolean } | null>(null);
  if (reload && start !== reload.from) {
    const pick = (into: ContentMap, value: (key: ContentKey) => unknown = (key) => start[key]) =>
      ({ ...into, ...Object.fromEntries(reload.keys.map((key) => [key, value(key)])) }) as ContentMap;
    setData(pick(data));
    setSaved(pick(saved));
    setPublished(pick(published, (key) => (reload.draft ? null : start[key])));
    setVersions({ ...versions, ...Object.fromEntries(reload.keys.map((key) => [key, initialVersions[key] ?? 0])) });
    setReload(null);
  }

  const dirtyKeys = CONTENT_KEYS.filter((key) => !same(data[key], saved[key]));
  const draftKeys = CONTENT_KEYS.filter((key) => !same(saved[key], published[key]));
  const state = dirtyKeys.length ? "dirty" : draftKeys.length ? "draft" : "saved";

  useEffect(() => {
    reportStatus({ state, dirty: dirtyKeys.length > 0 });
  }, [reportStatus, state, dirtyKeys.length]);
  useEffect(() => () => reportStatus(null), [reportStatus]);

  useEffect(() => {
    if (!dirtyKeys.length) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirtyKeys.length]);

  // E4-R4: edits kept when the session ended come back after the next login (the stash stays until a save or a discard).
  // Read after hydration only (the server has no sessionStorage), once, as a render-time update like `reload` above.
  const isHydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  const [isRestoreChecked, setRestoreChecked] = useState(false);
  if (isHydrated && !isRestoreChecked) {
    setRestoreChecked(true);
    const restored = readStash();
    if (Object.keys(restored).length) {
      setData({ ...data, ...restored });
      setNotice({ tone: "ok", text: "השינויים שלא נשמרו לפני שהכניסה הסתיימה הוחזרו. צריך לשמור אותם." });
    }
  }

  const idle = useKeepAlive(editRef, actions.keepAlive, () => {
    stashEdits(data, dirtyKeys);
    setNotice({ tone: "error", text: EXPIRED_TEXT });
  });

  const set = useCallback((path: Path, value: unknown) => setData((previous) => setAt(previous, path, value) as ContentMap), []);

  const upload = useCallback<Editor["upload"]>(async (file) => {
    const prepared = await prepareImage(file);
    if (!prepared.ok) return { error: ERROR_TEXT[prepared.error] };
    const ready = new File([prepared.blob], prepared.blob.type === "image/webp" ? "image.webp" : "image.png", { type: prepared.blob.type });
    try {
      const result = await actions.uploadImage(ready);
      if (!result.ok) return { error: ERROR_TEXT[result.error] };
      previews.set(result.image.src, prepared.dataUrl);
      uploads.add(result.image.src);
      return { image: result.image, preview: prepared.dataUrl };
    } catch {
      return { error: ERROR_TEXT.network };
    }
  }, [actions, previews, uploads]);

  // A hero video goes up in pieces (the host limits one request); the server joins, checks and stores it.
  const uploadVideo = useCallback<Editor["uploadVideo"]>(async (file, onProgress) => {
    const text = (code: ActionError) => VIDEO_ERROR_TEXT[code] ?? ERROR_TEXT[code];
    if (file.size > MAX_VIDEO_BYTES) return { error: text("size") };
    const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("");
    const count = Math.max(1, Math.ceil(file.size / VIDEO_CHUNK_BYTES));
    try {
      for (let index = 0; index < count; index += 1) {
        const sent = await actions.uploadVideoPiece(id, index, file.slice(index * VIDEO_CHUNK_BYTES, (index + 1) * VIDEO_CHUNK_BYTES));
        if (!sent.ok) return { error: text(sent.error) };
        onProgress?.((index + 1) / (count + 1));
      }
      const result = await actions.finishVideoUpload(id, count);
      if (!result.ok) return { error: text(result.error) };
      uploads.add(result.video.file);
      return { video: result.video };
    } catch {
      return { error: ERROR_TEXT.network };
    }
  }, [actions, uploads]);

  // Only a photo uploaded in this visit and never saved is deleted (save() drops saved ones from `uploads`):
  // a saved draft or the published version may still show any other photo.
  const discardUpload = useCallback((src: string) => {
    if (!uploads.delete(src)) return;
    previews.delete(src);
    void (IS_VIDEO.test(src) ? actions.deleteVideo(src) : actions.deleteImage(src));
  }, [actions, previews, uploads]);

  const issueRows = (key: ContentKey, list: ContentIssue[] = []) =>
    list.map((issue) => ({ where: plainPath(fullPath(key, issue), data), message: issue.message }));

  type Versions = typeof versions;
  /** The versions after saving (the base of the next write), or `false` when nothing could be saved. */
  async function save(kind: "save" | "publish" = "save"): Promise<Versions | false> {
    if (!dirtyKeys.length) return versions;
    const found = new Map<string, string[]>();
    for (const key of dirtyKeys) {
      for (const issue of checkKey(key, data[key], validate)) {
        const path = fullPath(key, issue);
        found.set(path, [...(found.get(path) ?? []), issue.message]);
      }
    }
    setIssues(found);
    requestAnimationFrame(() => setSummary(summarize(found, data)));
    if (found.size) {
      setNotice(null);
      requestAnimationFrame(() => requestAnimationFrame(() => summaryRef.current?.focus()));
      return false;
    }
    setBusy(kind);
    setNotice(null);
    let next = saved;
    let nextVersions = versions;
    for (const key of dirtyKeys) {
      const result = await actions.saveDraft(key, data[key], nextVersions[key] ?? 0).catch(() => ({ ok: false as const, error: "network" as const }));
      if (!result.ok) {
        setSaved(next);
        setVersions(nextVersions);
        setBusy("");
        if (result.error === "unauthorized") stashEdits(data, dirtyKeys.slice(dirtyKeys.indexOf(key))); // the keys from here on were not saved
        setNotice({ tone: "error", text: failureText("save", result.error), issues: issueRows(key, "issues" in result ? result.issues : undefined) });
        return false;
      }
      clearStash([key]);
      next = { ...next, [key]: data[key] };
      nextVersions = { ...nextVersions, [key]: result.version };
      // A saved draft now refers to these uploads: "ביטול השינויים" must be able to bring them back, so never delete them.
      for (const src of savedUploads(uploads, data[key])) uploads.delete(src);
    }
    setSaved(next);
    setVersions(nextVersions);
    setBusy("");
    setNotice({ tone: "ok", text: "נשמר. האתר עצמו עדיין לא השתנה, עד שתלחצו על ״פרסום באתר״." });
    return nextVersions;
  }

  async function publish() {
    const ok = await confirm({ title: "לפרסם את השינויים?", text: "הגולשים באתר יראו אותם מיד.", confirm: "פרסום באתר" });
    if (!ok) return;
    const afterSave = await save("publish");
    if (!afterSave) return;
    let nextVersions: Versions = afterSave;
    // `save` updated `saved` through state; read the keys to publish from what is now saved (= data).
    const keys = CONTENT_KEYS.filter((key) => !same(data[key], published[key]));
    if (!keys.length) { setNotice({ tone: "ok", text: "אין שינויים חדשים לפרסום." }); return; }
    setBusy("publish");
    let next = published;
    for (const key of keys) {
      const result = await actions.publish(key, nextVersions[key] ?? 0).catch(() => ({ ok: false as const, error: "network" as const }));
      if (!result.ok) {
        setPublished(next);
        setVersions(nextVersions);
        setBusy("");
        setNotice({ tone: "error", text: failureText("publish", result.error), issues: issueRows(key, "issues" in result ? result.issues : undefined) });
        return;
      }
      next = { ...next, [key]: data[key] };
      nextVersions = { ...nextVersions, [key]: result.version };
    }
    setPublished(next);
    setVersions(nextVersions);
    const now = new Date().toISOString();
    setPublishedAt(now);
    setPublishTimes({ ...publishTimes, ...Object.fromEntries(keys.map((key) => [key, now])) });
    setBusy("");
    setNotice({ tone: "ok", text: "פורסם! השינויים כבר מופיעים באתר." });
  }

  function open(next: View, fromSearch = false) {
    go(next, fromSearch);
    setFound(fromSearch ? next : null);
    setNotice(null);
  }

  /** "ביטול השינויים": back to what the site shows now, for the keys of one area. */
  async function discard(label: string, keys: readonly ContentKey[]) {
    const ok = await confirm({
      title: `לבטל את השינויים ב${label}?`,
      text: "השינויים שלא פורסמו יימחקו, והתוכן יחזור למה שמופיע עכשיו באתר.",
      confirm: "ביטול השינויים",
      cancel: "השארת השינויים",
      danger: true,
    });
    if (!ok) return;
    clearStash(keys);
    setIssues(new Map());
    setSummary([]);
    // Edits that were never saved only live here: drop them locally.
    setData((previous) => ({ ...previous, ...Object.fromEntries(keys.map((key) => [key, saved[key]])) }) as ContentMap);
    const stored = keys.filter((key) => !same(saved[key], published[key]));
    if (!stored.length) { setNotice({ tone: "ok", text: "השינויים בוטלו." }); return; }
    setBusy("other");
    let nextVersions = versions;
    for (const key of stored) {
      const result = await actions.discardDraft(key, nextVersions[key] ?? 0).catch(() => ({ ok: false as const, error: "network" as const }));
      if (!result.ok) {
        setVersions(nextVersions);
        setBusy("");
        setNotice({ tone: "error", text: ERROR_TEXT[result.error] });
        return;
      }
      nextVersions = { ...nextVersions, [key]: result.version };
    }
    setVersions(nextVersions);
    setReload({ keys: stored, from: start, draft: false });
    router.refresh();
    setBusy("");
    setNotice({ tone: "ok", text: "השינויים בוטלו. התוכן חוזר למה שמופיע באתר." });
  }

  /** U-M: one earlier copy -> the draft of `key`, after a danger confirmation. */
  async function restore(key: ContentKey, item: HistoryItem): Promise<{ tone: "ok" | "error"; text: string } | null> {
    const ok = await confirm({
      title: `לשחזר את הגרסה מ־${when(item.date)}?`,
      text: `"${KEY_LABEL[key]}" יחזור לגרסה הזאת כטיוטה. שינויים שעוד לא פורסמו בחלק הזה יימחקו.`,
      confirm: "שחזור לטיוטה",
      danger: true,
    });
    if (!ok) return null;
    setBusy("other");
    const result = await actions.restoreVersion(key, item.version, versions[key] ?? 0).catch(() => ({ ok: false as const, error: "network" as const }));
    setBusy("");
    if (!result.ok) return { tone: "error", text: ERROR_TEXT[result.error] };
    clearStash([key]);
    setVersions((previous) => ({ ...previous, [key]: result.version }));
    setReload({ keys: [key], from: start, draft: true });
    router.refresh();
    return { tone: "ok", text: "שוחזר לטיוטה. כדי שזה יופיע באתר צריך לפרסם" };
  }

  const editor: Editor = { data, set, issues, confirm, upload, uploadVideo, discardUpload, previews };
  const area = AREAS.find((item) => item.id === view);
  const { Panel, Pages } = PANELS[area?.id ?? "home"];
  const recent = (Object.entries(publishTimes) as [ContentKey, string][])
    .map(([key, date]) => ({ key, date })).sort((a, b) => b.date.localeCompare(a.date)).slice(0, RECENT_MAX);
  const status = dirtyKeys.length
    ? "יש שינויים שעוד לא נשמרו"
    : draftKeys.length
      ? "יש שינויים שמורים שעוד לא פורסמו באתר"
      : publishedAt ? `האתר מעודכן. פורסם לאחרונה ב־${when(publishedAt)}` : "האתר מציג את התוכן ההתחלתי";

  type AreaItem = (typeof AREAS)[number];
  const pageLink = (item: AreaItem) => (
    <a href={`${site.url}${item.page === "/" ? "" : item.page}`} target="_blank" rel="noopener noreferrer" className={cn(headerLink, "border border-edge/40 bg-white")}>
      <ExternalLink aria-hidden="true" className="size-5" />לראות את העמוד באתר<span className="sr-only"> (נפתח בלשונית חדשה)</span>
    </a>
  );
  /** "ביטול השינויים" of one area, with its one-line explanation. */
  const discardControls = (item: AreaItem) => (
    <>
      <button
        type="button" className={buttonClass("outline", undefined, "compact")} onClick={() => void discard(item.label, item.keys)}
        disabled={Boolean(busy) || item.keys.every((key) => same(data[key], saved[key]) && same(saved[key], published[key]))}
      >
        ביטול השינויים<span className="sr-only">: {item.label}</span>
      </button>
      <p className="text-small text-muted">מחזיר את {item.label} למה שמופיע עכשיו באתר.</p>
    </>
  );
  const publishBox = (mode: "site" | "area", more?: ReactNode) => (
    <PublishBox
      mode={mode} state={state} status={status} publishedAt={publishedAt} notice={notice} busy={busy} canSave={dirtyKeys.length > 0}
      onSave={() => void save()} onPublish={() => void publish()}
    >
      {more}
    </PublishBox>
  );

  return (
    <EditorContext value={editor}>
      <div ref={editRef} className="flex flex-col">
        <div ref={summaryRef} tabIndex={-1} role="alert" className={cn(summary.length > 0 && "mb-s rounded-media border-2 border-danger bg-white p-m")}>
          {summary.length > 0 && (
            <>
              <p className="text-body font-bold text-danger">אי אפשר לשמור עדיין: {summary.length === 1 ? "שדה אחד צריך תיקון" : `${summary.length} שדות צריכים תיקון`}.</p>
              <ul className="mt-xs flex flex-col gap-3xs ps-l text-body text-danger [list-style:disc]">
                {summary.map((row) => (
                  <li key={row.path + row.message}>
                    {row.label ? `${row.label}: ` : ""}{row.message}{" "}
                    {row.field && (
                      <button type="button" className="min-h-11 font-bold underline" onClick={() => (document.getElementsByName(row.path)[0] as HTMLElement | undefined)?.focus()}>
                        מעבר לשדה
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        <div role="status">
          {idle.isWarning && (
            <div className="mb-s flex flex-wrap items-center gap-s rounded-media border-2 border-mist bg-white p-s">
              <p className="text-body font-bold text-mist">הכניסה תסתיים בעוד כמה דקות בגלל חוסר פעילות. שמרו את השינויים או המשיכו לערוך.</p>
              <button type="button" className={buttonClass("outline", undefined, "compact")} onClick={idle.stay}>המשך עבודה</button>
            </div>
          )}
        </div>

        {view === "dashboard" && (
          <Dashboard status={publishBox("site")} data={data} recent={recent} open={open} onJump={(tab) => open(tab, true)} />
        )}

        {area && (
          <section key={area.id} aria-labelledby="admin-view-title" className="flex flex-col gap-s">
            <div className="flex flex-wrap items-center justify-between gap-s">
              <h1 id="admin-view-title" className="text-h3 font-extrabold text-mist">{area.label}</h1>
              {area.page && <div className="xl:hidden">{pageLink(area)}</div>}
            </div>
            <p className="text-body text-muted">{found === area.id ? "השדה שחיפשתם מסומן." : "לוחצים על שורה כדי לפתוח אותה ולערוך."}</p>
            {area.keys.length > 0 && <div className="flex flex-wrap items-center gap-s xl:hidden">{discardControls(area)}</div>}
            {area.keys.some((key) => (recovered as readonly string[]).includes(key)) && (
              <p className="rounded-media border-2 border-danger bg-white p-s text-body font-bold text-danger">
                התוכן השמור באזור הזה היה פגום, ולכן נטען מה שמופיע עכשיו באתר. שמירה תחליף אותו.
              </p>
            )}
            <div className={styles.work}>
              <div className="flex min-w-0 flex-col gap-s">
                <h2 className="sr-only">החלקים לעריכה</h2>
                <Panel />
                {Pages && <Pages />}
              </div>
              <div className={styles.workAside}>
                {publishBox("area", (area.keys.length > 0 || area.page) && (
                  <>
                    {area.keys.length > 0 && discardControls(area)}
                    {area.page && pageLink(area)}
                  </>
                ))}
                {area.keys.length > 0 && <HistoryRow keys={area.keys} listVersions={actions.listVersions} onRestore={restore} />}
              </div>
            </div>
          </section>
        )}

        {view === "history" && (
          <section aria-labelledby="admin-view-title" className="flex flex-col gap-s">
            <h1 id="admin-view-title" className="text-h3 font-extrabold text-mist">גרסאות קודמות</h1>
            <p className="text-body text-muted">כל פרסום שומר את מה שהיה באתר לפניו. לוחצים על אזור כדי לראות את הגרסאות שלו ולשחזר אחת מהן כטיוטה.</p>
            <div className={styles.work}>
              <div className="flex min-w-0 flex-col gap-s">
                <h2 className="sr-only">הגרסאות לפי אזור</h2>
                {AREAS.filter((item) => item.keys.length > 0).map((item) => (
                  <HistoryRow key={item.id} title={item.label} keys={item.keys} listVersions={actions.listVersions} onRestore={restore} />
                ))}
              </div>
              <div className={styles.workAside}>{publishBox("area")}</div>
            </div>
          </section>
        )}

        {/* Under 80rem the "פרסום" bar is fixed at the bottom: this keeps the end of the page clear of it. */}
        <div aria-hidden="true" className={styles.barSpace} />
      </div>
      {shell?.searchSlot && createPortal(<AdminSearch compact data={data} onJump={(tab) => open(tab, true)} />, shell.searchSlot)}
      {confirmDialog}
    </EditorContext>
  );
}
