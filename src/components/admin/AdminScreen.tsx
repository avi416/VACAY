"use client";
// The one admin screen (architecture-E4 §5, owner brief E4-10): the save state (shown in AdminHeader), six categories (a row of
// tabs on wide screens, an accordion on phones: one markup, the grid places the buttons), and a sticky save/publish bar.
// State: `data` (being edited), `saved` (last draft saved), `published` (live on the site). Leaving with unsaved changes
// asks first (beforeunload, and a confirmation before another category opens).
import { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { buttonClass } from "@/components/ui/Button";
import type { ContentIssue, ValidateOptions } from "@/lib/content/schema";
import { CONTENT_KEYS, type ContentKey, type ContentMap } from "@/lib/content/types";
import { cn } from "@/lib/styles";
import { adminActions } from "./actions";
import { useReportStatus } from "./AdminHeader";
import { type AdminActions, ERROR_TEXT } from "./contract";
import { type Editor, EditorContext } from "./Fields";
import { prepareImage } from "./image";
import { ImagesPanel } from "./ImagesPanel";
import { checkKey, type Path, same, savedUploads, setAt, sortManaged } from "./model";
import { BusinessPanel, CruisesPanel, HomePanel, VacationsPanel } from "./Panels";
import { ContactPagePanel, CruisesPagePanel, HomePagePanel, VacationsPagePanel } from "./PagePanels";
import { useConfirm } from "./useConfirm";
import { clearStash, readStash, stashEdits, useKeepAlive } from "./useKeepAlive";
import styles from "./admin.module.css";

// `keys`: what "ביטול השינויים" resets. The photos category has none: its photos belong to the other categories, and
// resetting six collections from there would also drop text edits the owner did not see.
// E6 U-H (§3.5): `Pages` = the page content editor mounted after the category's panel; "צור קשר" has only its page key.
const CATEGORIES = [
  { id: "home", label: "עמוד הבית", Panel: HomePanel, Pages: HomePagePanel, keys: ["home", "homePage"] },
  { id: "vacations", label: "חופשות בארץ ובעולם", Panel: VacationsPanel, Pages: VacationsPagePanel, keys: ["vacationCategories", "israelVacations", "places", "testimonials", "vacationsPage"] },
  { id: "cruises", label: "קרוזים", Panel: CruisesPanel, Pages: CruisesPagePanel, keys: ["cruiseCategories", "cruiseExtras", "cruisesPage"] },
  { id: "contact", label: "צור קשר", Panel: ContactPagePanel, Pages: null, keys: ["contactPage"] },
  { id: "images", label: "תמונות", Panel: ImagesPanel, Pages: null, keys: [] },
  { id: "business", label: "פרטי העסק", Panel: BusinessPanel, Pages: null, keys: ["settings"] },
] as const;
type CategoryId = (typeof CATEGORIES)[number]["id"];

type Notice = { tone: "status" | "alert"; text: string } | null;
const noSubscribe = () => () => {};
const EXPIRED_TEXT = `${ERROR_TEXT.unauthorized} השינויים שלא נשמרו שמורים בדפדפן הזה ויחזרו אחרי הכניסה.`;
type SummaryRow = { path: string; label: string; message: string; field: boolean };

const fullPath = (key: ContentKey, issue: ContentIssue) =>
  !issue.path || issue.path === "(שורש)" ? key : issue.path.startsWith("[") ? `${key}${issue.path}` : `${key}.${issue.path}`;

// The summary names each field by its on-screen label, so it is read from the DOM after the fields with errors render.
function summarize(issues: Map<string, string[]>): SummaryRow[] {
  return [...issues].flatMap(([path, messages]) => {
    const field = document.getElementsByName(path)[0] as HTMLInputElement | undefined;
    const label = field?.labels?.[0]?.textContent ?? "";
    return messages.map((message) => ({ path, label, message, field: !!field }));
  });
}

/** `unpublished`: keys whose saved draft is not on the site yet (DraftView.hasUnpublishedChanges). */
/** `versions`: DraftView.version per key (the base of the next write; missing = 0, never managed). */
/** `validate`: the server's validate options (provider name, FIREBASE_STORAGE_BUCKET; public values), so both checks agree. */
/** `recovered`: keys whose stored copy was corrupt and was replaced on load by the published copy or the defaults. */
type Props = {
  initial: ContentMap; unpublished?: readonly ContentKey[]; versions?: Partial<Record<ContentKey, number>>; actions?: AdminActions;
  validate?: ValidateOptions; recovered?: readonly ContentKey[];
};

export function AdminScreen({ initial, unpublished = [], versions: initialVersions = {}, actions = adminActions, validate, recovered = [] }: Props) {
  const uid = useId();
  const router = useRouter();
  const start = useMemo(() => sortManaged(initial), [initial]);
  const [data, setData] = useState(start);
  const [saved, setSaved] = useState(start);
  // The published copy itself is not loaded; `null` only marks a key as "differs from what is saved".
  const [published, setPublished] = useState(() => ({ ...start, ...Object.fromEntries(unpublished.map((key) => [key, null])) }) as ContentMap);
  const [versions, setVersions] = useState(initialVersions);
  const [active, setActive] = useState<CategoryId>("home");
  const [issues, setIssues] = useState<Map<string, string[]>>(new Map());
  const [summary, setSummary] = useState<SummaryRow[]>([]);
  const [notice, setNotice] = useState<Notice>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDialog, confirm] = useConfirm();
  const [previews] = useState(() => new Map<string, string>()); // stable mutable stores, never rendered from directly
  const [uploads] = useState(() => new Set<string>());
  const summaryRef = useRef<HTMLDivElement>(null);
  const editRef = useRef<HTMLDivElement>(null);
  const reportStatus = useReportStatus();
  // Keys whose draft was discarded on the server; their data is taken from the next server render (router.refresh).
  const [reload, setReload] = useState<{ keys: readonly ContentKey[]; from: ContentMap } | null>(null);
  if (reload && start !== reload.from) {
    const pick = (into: ContentMap) => ({ ...into, ...Object.fromEntries(reload.keys.map((key) => [key, start[key]])) }) as ContentMap;
    setData(pick(data));
    setSaved(pick(saved));
    setPublished(pick(published));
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
      setNotice({ tone: "status", text: "השינויים שלא נשמרו לפני שהכניסה הסתיימה הוחזרו. צריך לשמור אותם." });
    }
  }

  const idle = useKeepAlive(editRef, actions.keepAlive, () => {
    stashEdits(data, dirtyKeys);
    setNotice({ tone: "alert", text: EXPIRED_TEXT });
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

  // Only a photo uploaded in this visit and never saved is deleted (save() drops saved ones from `uploads`):
  // a saved draft or the published version may still show any other photo.
  const discardUpload = useCallback((src: string) => {
    if (!uploads.delete(src)) return;
    previews.delete(src);
    void actions.deleteImage(src);
  }, [actions, previews, uploads]);

  type Versions = typeof versions;
  /** The versions after saving (the base of the next write), or `false` when nothing could be saved. */
  async function save(): Promise<Versions | false> {
    if (!dirtyKeys.length) return versions;
    const found = new Map<string, string[]>();
    for (const key of dirtyKeys) {
      for (const issue of checkKey(key, data[key], validate)) {
        const path = fullPath(key, issue);
        found.set(path, [...(found.get(path) ?? []), issue.message]);
      }
    }
    setIssues(found);
    requestAnimationFrame(() => setSummary(summarize(found)));
    if (found.size) {
      setNotice(null);
      requestAnimationFrame(() => requestAnimationFrame(() => summaryRef.current?.focus()));
      return false;
    }
    setBusy(true);
    setNotice({ tone: "status", text: "שומרים…" });
    let next = saved;
    let nextVersions = versions;
    for (const key of dirtyKeys) {
      const result = await actions.saveDraft(key, data[key], nextVersions[key] ?? 0).catch(() => ({ ok: false as const, error: "network" as const }));
      if (!result.ok) {
        setSaved(next);
        setVersions(nextVersions);
        setBusy(false);
        const expired = result.error === "unauthorized";
        if (expired) stashEdits(data, dirtyKeys.slice(dirtyKeys.indexOf(key))); // the keys from here on were not saved
        setNotice({ tone: "alert", text: expired ? EXPIRED_TEXT : ERROR_TEXT[result.error] });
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
    setBusy(false);
    setNotice({ tone: "status", text: "השינויים נשמרו. הם יופיעו באתר אחרי \"פרסום באתר\"." });
    return nextVersions;
  }

  async function publish() {
    const afterSave = await save();
    if (!afterSave) return;
    let nextVersions: Versions = afterSave;
    // `save` updated `saved` through state; read the keys to publish from what is now saved (= data).
    const keys = CONTENT_KEYS.filter((key) => !same(data[key], published[key]));
    if (!keys.length) { setNotice({ tone: "status", text: "אין שינויים חדשים לפרסום." }); return; }
    setBusy(true);
    let next = published;
    for (const key of keys) {
      const result = await actions.publish(key, nextVersions[key] ?? 0).catch(() => ({ ok: false as const, error: "network" as const }));
      if (!result.ok) {
        setPublished(next);
        setVersions(nextVersions);
        setBusy(false);
        setNotice({ tone: "alert", text: ERROR_TEXT[result.error] });
        return;
      }
      next = { ...next, [key]: data[key] };
      nextVersions = { ...nextVersions, [key]: result.version };
    }
    setPublished(next);
    setVersions(nextVersions);
    setBusy(false);
    setNotice({ tone: "status", text: "פורסם באתר." });
  }

  async function open(id: CategoryId) {
    if (id === active) return;
    if (dirtyKeys.length) {
      const choice = await confirm({
        title: "יש שינויים שלא נשמרו",
        text: "לשמור אותם לפני המעבר?",
        confirm: "שמירת שינויים",
        other: "מעבר בלי לשמור",
        cancel: "חזרה לעריכה",
      });
      if (choice === false) return;
      if (choice === true && !(await save())) return;
      if (choice === "other") {
        clearStash(dirtyKeys);
        setData(saved);
        setIssues(new Map());
        setSummary([]);
      }
    }
    setActive(id);
  }

  /** "ביטול השינויים": back to what the site shows now, for the keys of one category. */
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
    if (!stored.length) { setNotice({ tone: "status", text: "השינויים בוטלו." }); return; }
    setBusy(true);
    let nextVersions = versions;
    for (const key of stored) {
      const result = await actions.discardDraft(key, nextVersions[key] ?? 0).catch(() => ({ ok: false as const, error: "network" as const }));
      if (!result.ok) {
        setVersions(nextVersions);
        setBusy(false);
        setNotice({ tone: "alert", text: ERROR_TEXT[result.error] });
        return;
      }
      nextVersions = { ...nextVersions, [key]: result.version };
    }
    setVersions(nextVersions);
    setReload({ keys: stored, from: start });
    router.refresh();
    setBusy(false);
    setNotice({ tone: "status", text: "השינויים בוטלו. התוכן חוזר למה שמופיע באתר." });
  }

  const editor: Editor = { data, set, issues, confirm, upload, discardUpload, previews };

  return (
    <EditorContext value={editor}>
      <div className="flex flex-col gap-m">
        <div ref={summaryRef} tabIndex={-1} role="alert" className={cn(summary.length > 0 && "rounded-media border-2 border-danger bg-white p-m")}>
          {summary.length > 0 && (
            <>
              <p className="text-body font-bold text-danger">אי אפשר לשמור עדיין: {summary.length === 1 ? "שדה אחד צריך תיקון" : `${summary.length} שדות צריכים תיקון`}.</p>
              <ul className="mt-xs flex flex-col gap-3xs ps-l text-body text-danger [list-style:disc]">
                {summary.map((row) => (
                  <li key={row.path + row.message}>
                    {row.label ? `${row.label}: ` : ""}{row.message}{" "}
                    {row.field && (
                      <button type="button" className="font-bold underline" onClick={() => (document.getElementsByName(row.path)[0] as HTMLElement | undefined)?.focus()}>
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
            <div className="flex flex-wrap items-center gap-s rounded-media border-2 border-mist bg-white p-s">
              <p className="text-body font-bold text-mist">הכניסה תסתיים בעוד כמה דקות בגלל חוסר פעילות. שמרו את השינויים או המשיכו לערוך.</p>
              <button type="button" className={buttonClass("outline", undefined, "compact")} onClick={idle.stay}>המשך עבודה</button>
            </div>
          )}
        </div>

        <div ref={editRef} className="grid grid-cols-1 gap-xs md:grid-cols-6">
          {CATEGORIES.map(({ id, label, Panel, Pages, keys }) => {
            const expanded = id === active;
            return (
              <div key={id} className="contents">
                <h2>
                  <button
                    type="button" id={`${uid}-${id}`} aria-expanded={expanded} aria-controls={`${uid}-${id}-panel`} onClick={() => void open(id)}
                    className={cn(
                      "flex min-h-12 w-full items-center justify-between gap-xs rounded-media border-2 px-s text-start text-body font-bold transition-colors motion-reduce:transition-none",
                      expanded ? "border-mist bg-mist text-white" : "border-edge bg-white text-mist hover:border-teal",
                    )}
                  >
                    {label}
                    <span aria-hidden="true" className="md:hidden">{expanded ? "−" : "+"}</span>
                  </button>
                </h2>
                {expanded && (
                  <section id={`${uid}-${id}-panel`} aria-labelledby={`${uid}-${id}`} className={cn("col-span-full flex flex-col gap-m pt-s", styles.panel)}>
                    {keys.length > 0 && (
                      <div className="flex flex-wrap items-center gap-s">
                        <button
                          type="button" className={buttonClass("outline", undefined, "compact")} onClick={() => void discard(label, keys)}
                          disabled={busy || keys.every((key) => same(data[key], saved[key]) && same(saved[key], published[key]))}
                        >
                          ביטול השינויים<span className="sr-only">: {label}</span>
                        </button>
                        <p className="text-small text-muted">מחזיר את {label} למה שמופיע עכשיו באתר.</p>
                      </div>
                    )}
                    {keys.some((key) => recovered.includes(key)) && (
                      <p className="rounded-media border-2 border-danger bg-white p-s text-body font-bold text-danger">
                        התוכן השמור בקטגוריה הזו היה פגום, ולכן נטען מה שמופיע עכשיו באתר. שמירה תחליף אותו.
                      </p>
                    )}
                    <Panel />
                    {Pages && <Pages />}
                  </section>
                )}
              </div>
            );
          })}
        </div>

        <div className={cn("fixed inset-x-0 bottom-0 z-40 border-t border-edge/40 bg-white/95 px-(--page-gutter) shadow-(--cube-shadow)", styles.saveBar)}>
          <div className="mx-auto flex max-w-[72rem] flex-wrap items-center gap-s">
            <button type="button" disabled={busy || !dirtyKeys.length} className={buttonClass("primary", undefined, "compact")} onClick={() => void save()}>שמירת שינויים</button>
            <button type="button" disabled={busy || state === "saved"} className={buttonClass("outline", undefined, "compact")} onClick={() => void publish()}>פרסום באתר</button>
            <p role="status" className={cn("text-small font-bold", notice?.tone === "alert" ? "text-danger" : "text-mist")}>{notice?.text ?? ""}</p>
          </div>
        </div>
      </div>
      {confirmDialog}
    </EditorContext>
  );
}
