"use client";
// The admin screen (architecture-E4 §5; P-D7: the parallel admin's look and flow on our content layer). A start screen
// (search card + area tiles), a section view per area (rows that open on click, "גרסאות קודמות"), and a fixed bottom bar
// with the status line, "שמירה בלי לפרסם" and "פרסום באתר". State: `data` (being edited), `saved` (last draft saved),
// `published` (live on the site); per-key save/publish with versions, as before. Edits survive moving between areas.
import { type ComponentType, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Anchor, ArrowRight, ExternalLink, Home, Images, type LucideIcon, MessageCircle, Plane, Save, Send, Settings } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { site } from "@/content/site";
import type { ContentIssue, ValidateOptions } from "@/lib/content/schema";
import { CONTENT_KEYS, type ContentKey, type ContentMap } from "@/lib/content/types";
import { cn } from "@/lib/styles";
import { adminActions } from "./actions";
import { headerLink, useReportStatus } from "./AdminHeader";
import { AdminSearch } from "./AdminSearch";
import { type ActionError, type AdminActions, ERROR_TEXT, type HistoryItem } from "./contract";
import { type Editor, EditorContext } from "./Fields";
import { HistoryRow } from "./HistoryRow";
import { prepareImage } from "./image";
import { ImagesPanel } from "./ImagesPanel";
import { checkKey, type Path, same, savedUploads, setAt, sortManaged } from "./model";
import { BusinessPanel, CruisesPanel, HomePanel, VacationsPanel } from "./Panels";
import { ContactPagePanel, CruisesPagePanel, HomePagePanel, VacationsPagePanel } from "./PagePanels";
import { KEY_LABEL, plainPath, when } from "./plain";
import { useConfirm } from "./useConfirm";
import { clearStash, readStash, stashEdits, useKeepAlive } from "./useKeepAlive";
import styles from "./admin.module.css";

// `keys`: what "ביטול השינויים" resets and what "גרסאות קודמות" lists. The photos area has none: its photos belong to the
// other areas. No leads (P-D6), campaigns, UI strings or legal areas (E8, E6-D1).
const AREAS = [
  { id: "home", label: "עמוד הבית", icon: Home, page: "/", Panel: HomePanel, Pages: HomePagePanel, keys: ["home", "homePage"],
    about: "הכותרת והתמונות בפתיחה, מי אנחנו, למה לבחור בנו, השאלות הנפוצות, פס השירותים ואריחי ההשראה." },
  { id: "vacations", label: "חופשות בארץ ובעולם", icon: Plane, page: "/vacations", Panel: VacationsPanel, Pages: VacationsPagePanel,
    keys: ["vacationCategories", "israelVacations", "places", "testimonials", "vacationsPage"],
    about: "סוגי החופשות וחלון התוכן שנפתח מכל כרטיס, חופשות בארץ, אזורים והשראה, והמלצות של לקוחות." },
  { id: "cruises", label: "קרוזים", icon: Anchor, page: "/cruises", Panel: CruisesPanel, Pages: CruisesPagePanel, keys: ["cruiseCategories", "cruiseExtras", "cruisesPage"],
    about: "סגנונות הקרוז וחלונות התוכן, מסלולים, טיפים, חברות שייט, אוניות והפלגות עתידיות." },
  { id: "contact", label: "צור קשר", icon: MessageCircle, page: "/contact", Panel: ContactPagePanel, Pages: null, keys: ["contactPage"],
    about: "הטקסטים שמסביב לטופס הפנייה, והפנייה המהירה לפי נושא." },
  { id: "images", label: "תמונות", icon: Images, page: null, Panel: ImagesPanel, Pages: null, keys: [],
    about: "כל התמונות שמופיעות באתר במקום אחד: להחליף תמונה או לעדכן את התיאור שלה." },
  { id: "business", label: "פרטי העסק", icon: Settings, page: null, Panel: BusinessPanel, Pages: null, keys: ["settings"],
    about: "טלפון, וואטסאפ, רשתות חברתיות, תחתית העמוד ואיך האתר מופיע בגוגל." },
] as const satisfies readonly {
  id: string; label: string; icon: LucideIcon; about: string; page: string | null; keys: readonly ContentKey[]; Panel: ComponentType; Pages: ComponentType | null;
}[];
export type AreaId = (typeof AREAS)[number]["id"];
type View = "start" | AreaId;

type Notice = { tone: "ok" | "error"; text: string; issues?: { where: string; message: string }[] } | null;
const noSubscribe = () => () => {};
const EXPIRED_TEXT = `${ERROR_TEXT.unauthorized} השינויים שלא נשמרו שמורים בדפדפן הזה ויחזרו אחרי הכניסה.`;
type SummaryRow = { path: string; label: string; message: string; field: boolean };
const TILE =
  "flex h-full w-full items-start gap-s rounded-media border border-edge/40 bg-white p-m text-start shadow-(--cube-shadow) hover:border-teal hover:bg-gold-pale/40";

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
/** `initialView`: the view on load ("start" on the site; the UI tests open an area directly). */
type Props = {
  initial: ContentMap; unpublished?: readonly ContentKey[]; versions?: Partial<Record<ContentKey, number>>; actions?: AdminActions;
  validate?: ValidateOptions; recovered?: readonly ContentKey[]; publishedAt?: string | null; initialView?: View;
};

export function AdminScreen({
  initial, unpublished = [], versions: initialVersions = {}, actions = adminActions, validate, recovered = [], publishedAt: initialPublishedAt = null,
  initialView = "start",
}: Props) {
  const router = useRouter();
  const start = useMemo(() => sortManaged(initial), [initial]);
  const [data, setData] = useState(start);
  const [saved, setSaved] = useState(start);
  // The published copy itself is not loaded; `null` only marks a key as "differs from what is saved".
  const [published, setPublished] = useState(() => ({ ...start, ...Object.fromEntries(unpublished.map((key) => [key, null])) }) as ContentMap);
  const [versions, setVersions] = useState(initialVersions);
  const [publishedAt, setPublishedAt] = useState(initialPublishedAt);
  const [view, setView] = useState<View>(initialView);
  const [found, setFound] = useState(false);
  const [issues, setIssues] = useState<Map<string, string[]>>(new Map());
  const [summary, setSummary] = useState<SummaryRow[]>([]);
  const [notice, setNotice] = useState<Notice>(null);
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

  // Only a photo uploaded in this visit and never saved is deleted (save() drops saved ones from `uploads`):
  // a saved draft or the published version may still show any other photo.
  const discardUpload = useCallback((src: string) => {
    if (!uploads.delete(src)) return;
    previews.delete(src);
    void actions.deleteImage(src);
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
    setPublishedAt(new Date().toISOString());
    setBusy("");
    setNotice({ tone: "ok", text: "פורסם! השינויים כבר מופיעים באתר." });
  }

  function open(next: View, fromSearch = false) {
    setView(next);
    setFound(fromSearch);
    setNotice(null);
    if (!fromSearch && typeof window.scrollTo === "function") window.scrollTo({ top: 0 });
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

  const editor: Editor = { data, set, issues, confirm, upload, discardUpload, previews };
  const area = AREAS.find((item) => item.id === view);
  const status = dirtyKeys.length
    ? "יש שינויים שעוד לא נשמרו"
    : draftKeys.length
      ? "יש שינויים שמורים שעוד לא פורסמו באתר"
      : publishedAt ? `האתר מעודכן. פורסם לאחרונה ב־${when(publishedAt)}` : "האתר מציג את התוכן ההתחלתי";

  return (
    <EditorContext value={editor}>
      <div ref={editRef} className="flex flex-col gap-m">
        <div ref={summaryRef} tabIndex={-1} role="alert" className={cn(summary.length > 0 && "rounded-media border-2 border-danger bg-white p-m")}>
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
            <div className="flex flex-wrap items-center gap-s rounded-media border-2 border-mist bg-white p-s">
              <p className="text-body font-bold text-mist">הכניסה תסתיים בעוד כמה דקות בגלל חוסר פעילות. שמרו את השינויים או המשיכו לערוך.</p>
              <button type="button" className={buttonClass("outline", undefined, "compact")} onClick={idle.stay}>המשך עבודה</button>
            </div>
          )}
        </div>

        {view === "start" && (
        <section aria-labelledby="admin-start-title" className="flex flex-col gap-m">
          <div>
            <h1 id="admin-start-title" className="text-h2 font-extrabold text-mist">שלום! מה תרצו לעשות?</h1>
            <p className="mt-3xs text-lead text-muted">בוחרים אזור, משנים מה שרוצים, ולוחצים למטה על ״פרסום באתר״. עד אז שום דבר לא משתנה באתר.</p>
          </div>
          <AdminSearch data={data} onJump={(tab) => open(tab, true)} />
          <h2 className="mt-s text-h3 font-extrabold text-mist">עריכת האתר</h2>
          <ul className="grid gap-s [grid-template-columns:repeat(auto-fill,minmax(min(100%,20rem),1fr))]">
            {AREAS.map(({ id, label, icon: Icon, about }) => (
              <li key={id}>
                <button type="button" className={TILE} onClick={() => open(id)}>
                  <span className="grid size-12 shrink-0 place-items-center rounded-media bg-mist text-white"><Icon aria-hidden="true" className="size-6" /></span>
                  <span className="flex flex-col gap-3xs">
                    <span className="text-h4 font-extrabold text-mist">{label}</span>
                    <span className="text-body text-muted">{about}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
        )}

        {area && (
          <section key={area.id} aria-labelledby="admin-area-title" className="flex flex-col gap-m">
            <button type="button" className={cn(headerLink, "self-start bg-white shadow-(--cube-shadow)")} onClick={() => open("start")}>
              <ArrowRight aria-hidden="true" className="size-5" />חזרה למסך הראשי
            </button>
            <div className="flex flex-wrap items-center justify-between gap-s">
              <h1 id="admin-area-title" className="text-h2 font-extrabold text-mist">{area.label}</h1>
              {area.page && (
                <a href={`${site.url}${area.page === "/" ? "" : area.page}`} target="_blank" rel="noopener noreferrer" className={cn(headerLink, "border border-edge/40 bg-white")}>
                  <ExternalLink aria-hidden="true" className="size-5" />לראות את העמוד באתר<span className="sr-only"> (נפתח בלשונית חדשה)</span>
                </a>
              )}
            </div>
            <p className="text-lead text-muted">{found ? "השדה שחיפשתם מסומן." : "לוחצים על שורה כדי לפתוח אותה ולערוך."}</p>
            {area.keys.length > 0 && (
              <div className="flex flex-wrap items-center gap-s">
                <button
                  type="button" className={buttonClass("outline", undefined, "compact")} onClick={() => void discard(area.label, area.keys)}
                  disabled={Boolean(busy) || area.keys.every((key) => same(data[key], saved[key]) && same(saved[key], published[key]))}
                >
                  ביטול השינויים<span className="sr-only">: {area.label}</span>
                </button>
                <p className="text-small text-muted">מחזיר את {area.label} למה שמופיע עכשיו באתר.</p>
              </div>
            )}
            {area.keys.some((key) => (recovered as readonly string[]).includes(key)) && (
              <p className="rounded-media border-2 border-danger bg-white p-s text-body font-bold text-danger">
                התוכן השמור באזור הזה היה פגום, ולכן נטען מה שמופיע עכשיו באתר. שמירה תחליף אותו.
              </p>
            )}
            <h2 className="sr-only">החלקים לעריכה</h2>
            <div className="flex flex-col gap-s">
              <area.Panel />
              {area.Pages && <area.Pages />}
              {area.keys.length > 0 && <HistoryRow keys={area.keys} listVersions={actions.listVersions} onRestore={restore} />}
            </div>
          </section>
        )}

        {/* Always in view, so the next step is never a search (the parallel admin's bar). */}
        <div className={cn("fixed inset-x-0 bottom-0 z-40 border-t border-edge/40 bg-white px-(--page-gutter) shadow-(--cube-shadow)", styles.saveBar)}>
          <div className={cn("mx-auto flex w-full max-w-[64rem] flex-col gap-xs", styles.barInner)}>
            <div role={notice?.tone === "error" ? "alert" : "status"} className={cn(styles.barNotice, notice && "max-h-[40vh] overflow-y-auto rounded-media p-s", notice?.tone === "error" ? "bg-white text-danger ring-2 ring-danger" : notice && "bg-gold-pale text-mist")}>
              {notice && (
                <>
                  <p className="text-body font-bold">{notice.text}</p>
                  {notice.issues && notice.issues.length > 0 && (
                    <ul className="mt-3xs flex flex-col gap-3xs ps-l text-body [list-style:disc]">
                      {notice.issues.map((issue, index) => <li key={index}><b>{issue.where}</b>: {issue.message}</li>)}
                    </ul>
                  )}
                </>
              )}
            </div>
            <div className={styles.barRow}>
              <p aria-live="polite" className={cn(styles.barStatus, "text-body font-bold", state === "dirty" ? "text-danger" : state === "draft" ? "text-mist" : "text-teal")}>{status}</p>
              <button type="button" disabled={Boolean(busy) || !dirtyKeys.length} className={buttonClass("outline", "gap-xs", "compact")} onClick={() => void save()}>
                <Save aria-hidden="true" className="size-5" />{busy === "save" ? "שומרים…" : "שמירה בלי לפרסם"}
              </button>
              <button type="button" disabled={Boolean(busy) || state === "saved"} className={buttonClass("primary", "gap-xs", "compact")} onClick={() => void publish()}>
                <Send aria-hidden="true" className="size-5 -scale-x-100" />{busy === "publish" ? "מפרסמים…" : "פרסום באתר"}
              </button>
            </div>
          </div>
        </div>
      </div>
      {confirmDialog}
    </EditorContext>
  );
}
