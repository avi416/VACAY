"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { ExternalLink, Inbox, LogOut, Save, Send } from "lucide-react";
import { publishAction, saveDraftAction, type EditorState, type SaveResult } from "@/app/admin/actions";
import { FieldEditor } from "@/components/admin/FieldEditor";
import { Leads } from "@/components/admin/Leads";
import type { Field, Issue } from "@/lib/content/fields";
import { siteModel, type SectionKey, type SiteContent } from "@/lib/content/model";

const sections = Object.entries(siteModel.fields) as [SectionKey, Field][];
type Tab = SectionKey | "leads";
type Notice = { tone: "ok" | "error"; text: string; issues?: Issue[] } | null;

const when = (iso: string) => { try { return new Intl.DateTimeFormat("he-IL", { dateStyle: "short", timeStyle: "short" }).format(new Date(iso)); } catch { return ""; } };

export function AdminApp({ initial, email, local }: { initial: EditorState; email: string; local: boolean }) {
  const [state, setState] = useState(initial);
  const [content, setContent] = useState<SiteContent>(initial.content);
  const [dirty, setDirty] = useState(false);
  const [tab, setTab] = useState<Tab>("home");
  const [busy, setBusy] = useState<"" | "save" | "publish">("");
  const [notice, setNotice] = useState<Notice>(null);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function report(result: SaveResult, success: string) {
    if (result.ok) {
      setState(result.state); setContent(result.state.content); setDirty(false);
      setNotice({ tone: "ok", text: success });
      return;
    }
    const messages: Record<typeof result.reason, string> = {
      conflict: "מישהו אחר שמר שינויים בזמן שערכתם. רעננו את העמוד כדי לראות את הגרסה העדכנית, ואז ערכו שוב.",
      "too-large": "התוכן גדול מדי לשמירה. נסו לקצר טקסטים ארוכים.",
      invalid: "אי אפשר לפרסם עד שיתוקנו הבעיות הבאות. השינויים לא נשמרו:",
      error: "השמירה נכשלה. בדקו את החיבור לאינטרנט ונסו שוב.",
    };
    setNotice({ tone: "error", text: messages[result.reason], issues: result.issues });
  }

  async function run(kind: "save" | "publish") {
    if (kind === "publish" && !window.confirm("לפרסם את כל השינויים באתר? הם יוצגו לגולשים מיד.")) return;
    setBusy(kind); setNotice(null);
    try {
      const result = kind === "save" ? await saveDraftAction(content, state.revision) : await publishAction(content, state.revision);
      report(result, kind === "save" ? "הטיוטה נשמרה. האתר עצמו עדיין לא השתנה." : "השינויים פורסמו ומוצגים באתר.");
    } catch {
      setNotice({ tone: "error", text: "הפעולה נכשלה. ייתכן שפג תוקף ההתחברות: רעננו את העמוד והתחברו שוב." });
    }
    setBusy("");
  }

  async function signOut() {
    if (dirty && !window.confirm("יש שינויים שלא נשמרו. לצאת בכל זאת?")) return;
    await fetch("/api/admin/session", { method: "DELETE" }).catch(() => undefined);
    setDirty(false);
    window.location.reload();
  }

  const current = tab === "leads" ? null : sections.find(([key]) => key === tab);
  const status = dirty ? "יש שינויים שלא נשמרו" : state.unpublished ? "יש טיוטה שמורה שעדיין לא פורסמה" : state.publishedAt ? `פורסם לאחרונה: ${when(state.publishedAt)}` : "האתר מציג את תוכן ברירת המחדל";
  const tabButton = (active: boolean) => `flex min-h-11 w-full items-center gap-2 whitespace-nowrap rounded-xl px-4 text-right font-bold transition-colors ${active ? "bg-navy-800 text-white" : "text-navy-800 hover:bg-foam"}`;

  return (
    <div className="min-h-dvh bg-ice font-sans text-ink">
      <header className="sticky top-0 z-30 border-b border-navy-800/10 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
          <div className="relative h-9 w-32 shrink-0"><Image src="/brand/logo-vacay.png" alt="VACAY" fill sizes="128px" className="object-contain object-right" /></div>
          <div className="min-w-0 flex-1">
            <p className="font-extrabold text-navy-800">ניהול האתר</p>
            <p className={`truncate text-sm ${dirty ? "font-bold text-amber-700" : "text-slate"}`} aria-live="polite">{status}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" disabled={Boolean(busy) || !dirty} onClick={() => run("save")} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-navy-800/25 bg-white px-4 font-bold text-navy-800 hover:bg-foam disabled:opacity-45">
              <Save className="size-5" aria-hidden="true" />{busy === "save" ? "שומר…" : "שמירת טיוטה"}
            </button>
            <button type="button" disabled={Boolean(busy) || (!dirty && !state.unpublished)} onClick={() => run("publish")} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-teal-600 px-5 font-bold text-white hover:bg-teal-700 disabled:opacity-45">
              <Send className="size-5 -scale-x-100" aria-hidden="true" />{busy === "publish" ? "מפרסם…" : "פרסום באתר"}
            </button>
            <a href="/" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 font-semibold text-navy-800 hover:bg-foam"><ExternalLink className="size-5" aria-hidden="true" />לאתר</a>
            <button type="button" onClick={signOut} title={email} className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 font-semibold text-navy-800 hover:bg-foam"><LogOut className="size-5" aria-hidden="true" />יציאה</button>
          </div>
        </div>
      </header>

      {local ? <p className="bg-amber-100 px-4 py-2 text-center text-sm font-semibold text-amber-900">מצב פיתוח מקומי: התוכן נשמר בקבצים על המחשב הזה, לא ב־Firebase.</p> : null}

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 lg:grid-cols-[15rem_1fr]">
        <nav aria-label="אזורי הניהול" className="lg:sticky lg:top-24 lg:self-start">
          <ul className="no-scrollbar flex gap-1 overflow-x-auto rounded-2xl bg-white p-2 shadow-card lg:flex-col">
            {sections.map(([key, field]) => (
              <li key={key}><button type="button" aria-current={tab === key ? "page" : undefined} onClick={() => setTab(key)} className={tabButton(tab === key)}>{field.label}</button></li>
            ))}
            <li className="lg:mt-2 lg:border-t lg:border-navy-800/10 lg:pt-2"><button type="button" aria-current={tab === "leads" ? "page" : undefined} onClick={() => setTab("leads")} className={tabButton(tab === "leads")}><Inbox className="size-5" aria-hidden="true" />פניות</button></li>
          </ul>
        </nav>

        <div className="min-w-0">
          {notice ? (
            <div role={notice.tone === "error" ? "alert" : "status"} className={`mb-5 rounded-2xl p-4 font-semibold ${notice.tone === "ok" ? "bg-teal-100 text-teal-700" : "bg-red-50 text-red-800"}`}>
              <p>{notice.text}</p>
              {notice.issues?.length ? <ul className="mt-2 list-inside list-disc font-normal">{notice.issues.map((issue, index) => <li key={index}><b>{issue.path}</b>: {issue.message}</li>)}</ul> : null}
            </div>
          ) : null}
          {current ? (
            <section key={current[0]} aria-label={current[1].label}>
              <h1 className="font-sans text-3xl font-extrabold text-navy-800">{current[1].label}</h1>
              <p className="mt-1 text-slate">לחצו על אזור כדי לפתוח אותו. שום דבר לא משתנה באתר עד שלוחצים ״פרסום באתר״.</p>
              <div className="mt-5">
                <FieldEditor field={current[1]} value={content[current[0]]} onChange={(next) => { setContent((previous) => ({ ...previous, [current[0]]: next }) as SiteContent); setDirty(true); }} />
              </div>
            </section>
          ) : <Leads />}
        </div>
      </div>
    </div>
  );
}
