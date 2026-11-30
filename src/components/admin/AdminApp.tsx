"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { Anchor, ArrowRight, Compass, ExternalLink, FileText, Home, Inbox, LogOut, Megaphone, MessageCircle, Plane, Save, Search, Send, Settings, Sparkles, Type, Users, type LucideIcon } from "lucide-react";
import { publishAction, saveDraftAction, type EditorState, type SaveResult } from "@/app/admin/actions";
import { FieldEditor } from "@/components/admin/FieldEditor";
import { Leads } from "@/components/admin/Leads";
import { findText, type Hit } from "@/components/admin/search";
import type { Field, Issue } from "@/lib/content/fields";
import { siteModel, type SectionKey, type SiteContent } from "@/lib/content/model";
import { routes, slugify } from "@/lib/links";

const sections = Object.entries(siteModel.fields) as [SectionKey, Field][];
type Tab = "start" | SectionKey | "leads";
type Notice = { tone: "ok" | "error"; text: string; issues?: Issue[] } | null;

/** Plain-language guide to each area: what it is and where it shows on the site. */
const guide: Record<SectionKey, { icon: LucideIcon; about: string; page?: string }> = {
  home: { icon: Home, about: "הכותרת הראשית, התמונות, היעדים, השאלות הנפוצות וכל מה שרואים בעמוד הראשון.", page: "/" },
  vacations: { icon: Plane, about: "סוגי החופשות והיעדים, כולל עמוד הפירוט של כל אחד מהם.", page: "/vacations" },
  cruises: { icon: Anchor, about: "סוגי הקרוזים, אזורי ההפלגה וחברות השייט, כולל עמודי הפירוט.", page: "/cruises" },
  destinations: { icon: Compass, about: "אזורים ורעיונות לחופשה, בעמוד ״יעדים והשראה״.", page: "/destinations" },
  about: { icon: Users, about: "הסיפור של העסק והערכים שלו.", page: "/about" },
  contact: { icon: MessageCircle, about: "הטקסטים שמסביב לשאלון ההתאמה.", page: "/contact" },
  services: { icon: Sparkles, about: "טיסות, מלונות, רכב ועוד, כולל עמוד הפירוט של כל שירות.", page: "/services" },
  settings: { icon: Settings, about: "טלפון, וואטסאפ, רשתות חברתיות, לוגו ושמות התפריט." },
  landings: { icon: Megaphone, about: "עמוד קצר לכל קמפיין בפייסבוק ובאינסטגרם, עם קישור מוכן למודעה." },
  ui: { icon: Type, about: "מילים קטנות שחוזרות באתר: כפתורים, שדות הטופס, חלונית העוגיות ועמוד ״לא נמצא״." },
  legal: { icon: FileText, about: "מדיניות הפרטיות והצהרת הנגישות.", page: "/privacy" },
};
const order: SectionKey[] = ["home", "vacations", "cruises", "destinations", "about", "contact", "services", "landings", "settings", "ui", "legal"];

const when = (iso: string) => { try { return new Intl.DateTimeFormat("he-IL", { dateStyle: "short", timeStyle: "short" }).format(new Date(iso)); } catch { return ""; } };

export function AdminApp({ initial, email, local, newLeads }: { initial: EditorState; email: string; local: boolean; newLeads: number }) {
  const [state, setState] = useState(initial);
  const [content, setContent] = useState<SiteContent>(initial.content);
  const [dirty, setDirty] = useState(false);
  const [tab, setTab] = useState<Tab>("start");
  const [busy, setBusy] = useState<"" | "save" | "publish">("");
  const [notice, setNotice] = useState<Notice>(null);
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<Hit | null>(null);
  const hits = useMemo(() => findText(content, query), [content, query]);

  useEffect(() => {
    if (!found) return;
    // Wait for the panels on the way to open, then bring the field into view.
    const timer = window.setTimeout(() => document.querySelector("[data-target]")?.scrollIntoView({ block: "center", behavior: "instant" }), 350);
    return () => window.clearTimeout(timer);
  }, [found]);

  function jump(hit: Hit) {
    setFound(hit);
    setTab(hit.section);
    setNotice(null);
  }

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function open(next: Tab) {
    setFound(null);
    setTab(next);
    setNotice(null);
    window.scrollTo({ top: 0 });
  }

  function report(result: SaveResult, success: string) {
    if (result.ok) {
      setState(result.state); setContent(result.state.content); setDirty(false);
      setNotice({ tone: "ok", text: success });
    } else {
      const messages: Record<typeof result.reason, string> = {
        conflict: "מישהו אחר שמר שינויים בזמן שערכתם. צריך לרענן את העמוד כדי לראות את הגרסה העדכנית, ואז לערוך שוב.",
        "too-large": "יש יותר מדי תוכן לשמירה. נסו לקצר טקסטים ארוכים.",
        invalid: "עוד לא פורסם. צריך קודם לתקן את הדברים הבאים:",
        error: "השמירה לא הצליחה. בדקו שיש חיבור לאינטרנט ונסו שוב.",
      };
      setNotice({ tone: "error", text: messages[result.reason], issues: result.issues });
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function run(kind: "save" | "publish") {
    if (kind === "publish" && !window.confirm("לפרסם את השינויים? הגולשים באתר יראו אותם מיד.")) return;
    setBusy(kind); setNotice(null);
    try {
      const result = kind === "save" ? await saveDraftAction(content, state.revision) : await publishAction(content, state.revision);
      report(result, kind === "save" ? "נשמר. האתר עצמו עדיין לא השתנה, עד שתלחצו על ״פרסום באתר״." : "פורסם! השינויים כבר מופיעים באתר.");
    } catch {
      setNotice({ tone: "error", text: "הפעולה לא הצליחה. ייתכן שצריך להתחבר מחדש: רעננו את העמוד ונסו שוב." });
    }
    setBusy("");
  }

  async function signOut() {
    if (dirty && !window.confirm("יש שינויים שעוד לא נשמרו. לצאת בכל זאת?")) return;
    await fetch("/api/admin/session", { method: "DELETE" }).catch(() => undefined);
    setDirty(false);
    window.location.reload();
  }

  const current = tab === "start" || tab === "leads" ? null : sections.find(([key]) => key === tab);
  const pending = dirty || state.unpublished;
  const status = dirty ? "יש שינויים שעוד לא נשמרו" : state.unpublished ? "יש שינויים שמורים שעוד לא פורסמו באתר" : state.publishedAt ? `האתר מעודכן. פורסם לאחרונה ב־${when(state.publishedAt)}` : "האתר מציג את התוכן ההתחלתי";
  const tile = "flex h-full w-full items-start gap-4 rounded-2xl border border-navy-800/10 bg-white p-5 text-right shadow-card transition-colors hover:border-teal-500 hover:bg-teal-100/40";

  return (
    <div className="min-h-dvh bg-ice pb-28 font-sans text-ink">
      <header className="sticky top-0 z-30 border-b border-navy-800/10 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
          <div className="relative h-9 w-32 shrink-0"><Image src="/brand/logo-vacay.png" alt="VACAY" fill sizes="128px" className="object-contain object-right" /></div>
          <p className="min-w-0 flex-1 text-lg font-extrabold text-navy-800">ניהול האתר</p>
          <a href="/" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 font-semibold text-navy-800 hover:bg-foam"><ExternalLink className="size-5" aria-hidden="true" />צפייה באתר</a>
          <button type="button" onClick={signOut} title={email} className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 font-semibold text-navy-800 hover:bg-foam"><LogOut className="size-5" aria-hidden="true" />יציאה</button>
        </div>
      </header>

      {local ? <p className="bg-amber-100 px-4 py-2 text-center text-sm font-semibold text-amber-900">מצב פיתוח מקומי: התוכן נשמר בקבצים על המחשב הזה, לא ב־Firebase.</p> : null}

      <div className="mx-auto max-w-5xl px-4 py-6">
        {notice ? (
          <div role={notice.tone === "error" ? "alert" : "status"} className={`mb-5 rounded-2xl p-5 text-lg font-semibold ${notice.tone === "ok" ? "bg-teal-100 text-teal-700" : "bg-red-50 text-red-800"}`}>
            <p>{notice.text}</p>
            {notice.issues?.length ? <ul className="mt-2 list-inside list-disc text-base font-normal">{notice.issues.map((issue, index) => <li key={index}><b>{issue.path}</b>: {issue.message}</li>)}</ul> : null}
          </div>
        ) : null}

        {tab === "start" ? (
          <section aria-label="מסך הפתיחה">
            <h1 className="font-sans text-3xl font-extrabold text-navy-800">שלום! מה תרצו לעשות?</h1>
            <p className="mt-2 text-lg text-slate">בוחרים אזור, משנים מה שרוצים, ולוחצים למטה על ״פרסום באתר״. עד אז שום דבר לא משתנה באתר.</p>

            <div className="mt-6 rounded-2xl border border-navy-800/10 bg-white p-5 shadow-card">
              <label htmlFor="admin-search" className="flex items-center gap-2 text-xl font-extrabold text-navy-800"><Search className="size-6 text-teal-600" aria-hidden="true" />רוצים לשנות משפט שראיתם באתר?</label>
              <p className="mt-1 text-slate">כותבים כמה מילים מתוכו, ולוחצים על התוצאה. הניהול יפתח בדיוק את המקום שבו עורכים אותו.</p>
              <input id="admin-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="למשל: מתכננים יחד" className="mt-3 block w-full rounded-xl border border-navy-800/25 bg-ice px-4 py-3 text-lg focus:border-teal-500 focus:outline-none focus:ring-4 focus:ring-teal-400/25" />
              {query.trim().length >= 2 ? (
                hits.length ? (
                  <ul className="mt-3 grid gap-2">
                    {hits.map((hit, index) => (
                      <li key={index}>
                        <button type="button" onClick={() => jump(hit)} className="block w-full rounded-xl border border-navy-800/10 bg-white px-4 py-3 text-right hover:border-teal-500 hover:bg-teal-100/40">
                          <span className="block truncate text-lg font-bold text-navy-800">{hit.text}</span>
                          <span className="block truncate text-sm text-slate">{hit.where}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : <p className="mt-3 text-slate">לא נמצא טקסט כזה. נסו מילה אחרת מתוך המשפט.</p>
              ) : null}
            </div>

            <button type="button" onClick={() => open("leads")} className={`${tile} mt-6 !border-teal-600/40`}>
              <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-teal-600 text-white"><Inbox className="size-6" aria-hidden="true" /></span>
              <span className="flex-1">
                <span className="block text-xl font-extrabold text-navy-800">פניות מלקוחות</span>
                <span className="mt-1 block text-slate">כל מי שמילא את השאלון באתר, עם טלפון ווואטסאפ בלחיצה.</span>
              </span>
              {newLeads ? <span className="rounded-full bg-red-600 px-3 py-1 text-sm font-bold text-white">{newLeads} חדשות</span> : null}
            </button>

            <h2 className="mt-8 font-sans text-xl font-extrabold text-navy-800">עריכת האתר</h2>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2">
              {order.map((key) => {
                const field = siteModel.fields[key];
                const Glyph = guide[key].icon;
                return (
                  <li key={key}>
                    <button type="button" onClick={() => open(key)} className={tile}>
                      <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-navy-800 text-white"><Glyph className="size-6" aria-hidden="true" /></span>
                      <span><span className="block text-xl font-extrabold text-navy-800">{field.label}</span><span className="mt-1 block text-slate">{guide[key].about}</span></span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : (
          <button type="button" onClick={() => open("start")} className="mb-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-4 font-bold text-navy-800 shadow-card hover:bg-foam"><ArrowRight className="size-5" aria-hidden="true" />חזרה למסך הראשי</button>
        )}

        {current ? (
          <section key={current[0] + (found ? found.keys.join("/") : "")} aria-label={current[1].label}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="font-sans text-3xl font-extrabold text-navy-800">{current[1].label}</h1>
              {guide[current[0]].page ? <a href={guide[current[0]].page} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-navy-800/20 bg-white px-4 font-semibold text-navy-800 hover:bg-foam"><ExternalLink className="size-4" aria-hidden="true" />לראות את העמוד באתר</a> : null}
            </div>
            <p className="mt-1 text-lg text-slate">{found && found.section === current[0] ? "השדה שחיפשתם מסומן בצהוב." : "לוחצים על שורה כדי לפתוח אותה ולערוך."}</p>
            {current[0] === "landings" ? <LandingLinks content={state.content} /> : null}
            <div className="mt-5">
              <FieldEditor field={current[1]} value={content[current[0]]} reveal={found && found.section === current[0] ? found.keys : undefined} onChange={(next) => { setContent((previous) => ({ ...previous, [current[0]]: next }) as SiteContent); setDirty(true); }} />
            </div>
          </section>
        ) : null}
        {tab === "leads" ? <Leads /> : null}
      </div>

      {/* Always in view, so the next step is never a search. */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-navy-800/15 bg-white shadow-[0_-8px_30px_rgb(2_50_81/0.12)]">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <p aria-live="polite" className={`min-w-0 flex-1 basis-48 font-bold ${pending ? "text-amber-700" : "text-teal-700"}`}>{status}</p>
          <button type="button" disabled={Boolean(busy) || !dirty} onClick={() => run("save")} className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-navy-800/25 bg-white px-4 font-bold text-navy-800 hover:bg-foam disabled:opacity-40">
            <Save className="size-5" aria-hidden="true" />{busy === "save" ? "שומר…" : "שמירה בלי לפרסם"}
          </button>
          <button type="button" disabled={Boolean(busy) || !pending} onClick={() => run("publish")} className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-teal-600 px-6 text-lg font-extrabold text-white hover:bg-teal-700 disabled:opacity-40">
            <Send className="size-5 -scale-x-100" aria-hidden="true" />{busy === "publish" ? "מפרסם…" : "פרסום באתר"}
          </button>
        </div>
      </div>
    </div>
  );
}

/** The published address of each campaign page, ready to paste into an ad. */
function LandingLinks({ content }: { content: SiteContent }) {
  const [copied, setCopied] = useState("");
  const items = content.landings.items.filter((item) => slugify(item.title));
  if (!items.length) return null;
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  return (
    <div className="mt-5 rounded-2xl border border-teal-600/30 bg-teal-100/40 p-5">
      <p className="text-lg font-extrabold text-navy-800">הקישורים להדבקה במודעות</p>
      <p className="text-slate">אלה הכתובות של העמודים כפי שהם מפורסמים עכשיו. עמוד חדש מקבל כתובת אחרי ״פרסום באתר״.</p>
      <ul className="mt-3 grid gap-2">
        {items.map((item) => {
          const url = `${origin}${routes.landing}/${encodeURIComponent(slugify(item.title))}`;
          return (
            <li key={url} className="flex flex-wrap items-center gap-2 rounded-xl bg-white p-3">
              <span className="font-bold text-navy-800">{item.title}</span>
              <a href={url} target="_blank" rel="noopener noreferrer" dir="ltr" className="min-w-0 flex-1 truncate text-left text-sm text-teal-700 underline">{decodeURIComponent(url)}</a>
              <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(decodeURIComponent(url)); setCopied(url); } catch { /* Copying is a convenience. */ } }}
                className="min-h-10 rounded-xl border border-navy-800/20 px-4 font-semibold text-navy-800 hover:bg-foam">{copied === url ? "הועתק" : "העתקה"}</button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
