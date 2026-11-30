"use client";

import { useEffect, useState } from "react";
import { Phone, RefreshCw, Trash2 } from "lucide-react";
import { deleteLeadAction, loadLeads, setLeadStatusAction } from "@/app/admin/actions";
import { BrandIcon } from "@/components/ui/Icon";
import type { Lead, LeadStatus } from "@/lib/store";

const statuses: { value: LeadStatus; label: string; tone: string }[] = [
  { value: "new", label: "חדשה", tone: "bg-teal-100 text-teal-700" },
  { value: "active", label: "בטיפול", tone: "bg-amber-100 text-amber-800" },
  { value: "done", label: "נסגרה", tone: "bg-slate-200 text-slate-700" },
];

const internationalNumber = (phone: string) => { const digits = phone.replace(/[^0-9]/g, ""); return digits.startsWith("0") ? `972${digits.slice(1)}` : digits; };
const when = (iso: string) => { try { return new Intl.DateTimeFormat("he-IL", { dateStyle: "short", timeStyle: "short" }).format(new Date(iso)); } catch { return iso; } };

/** Inquiries that visitors sent from the contact form. */
export function Leads() {
  const [leads, setLeads] = useState<Lead[] | null>(null);
  const [failed, setFailed] = useState(false);

  async function refresh() {
    setFailed(false);
    try { setLeads(await loadLeads()); } catch { setFailed(true); }
  }
  // eslint-disable-next-line react-hooks/set-state-in-effect -- initial load from the server
  useEffect(() => { void refresh(); }, []);

  async function setStatus(id: string, status: LeadStatus) {
    setLeads((current) => current?.map((lead) => (lead.id === id ? { ...lead, status } : lead)) ?? null);
    try { await setLeadStatusAction(id, status); } catch { void refresh(); }
  }
  async function remove(lead: Lead) {
    if (!window.confirm(`למחוק לצמיתות את הפנייה של ${lead.name}? אי אפשר לשחזר אותה.`)) return;
    setLeads((current) => current?.filter((item) => item.id !== lead.id) ?? null);
    try { await deleteLeadAction(lead.id); } catch { void refresh(); }
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-sans text-2xl font-extrabold text-navy-800">פניות מהאתר{leads ? ` (${leads.length})` : ""}</h2>
        <button type="button" onClick={refresh} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-navy-800/20 bg-white px-4 font-semibold text-navy-800 hover:bg-foam"><RefreshCw className="size-4" aria-hidden="true" />רענון</button>
      </div>
      {failed ? <p role="alert" className="mt-6 rounded-2xl bg-red-50 p-4 font-semibold text-red-800">טעינת הפניות נכשלה. נסו לרענן.</p> : null}
      {leads === null && !failed ? <p className="mt-6 text-slate">טוען…</p> : null}
      {leads?.length === 0 ? <p className="mt-6 rounded-2xl bg-white p-6 text-lg text-slate">עדיין אין פניות. כשגולש ימלא את השאלון באתר, הפנייה תופיע כאן.</p> : null}
      <ul className="mt-6 grid gap-4">
        {leads?.map((lead) => {
          const status = statuses.find((item) => item.value === lead.status) ?? statuses[0];
          const origin = lead.source?.startsWith("landing:") ? `עמוד נחיתה: ${decodeURIComponent(lead.source.slice(8)).replace(/-/g, " ")}` : "";
          const rows = [["הגיעה מ", origin], ["מה מתכננים", lead.tripType], ["יעד או סגנון", lead.destination], ["נוסעים", [lead.travelers, lead.party].filter(Boolean).join(" · ")], ["מועד", [lead.dates, lead.flexible ? `גמישות: ${lead.flexible}` : ""].filter(Boolean).join(" · ")], ["בקשות", lead.notes], ["אימייל", lead.email]].filter(([, value]) => value);
          return (
            <li key={lead.id} className="rounded-2xl border border-navy-800/10 bg-white p-5">
              <div className="flex flex-wrap items-center gap-3">
                <h3 className="font-sans text-xl font-extrabold text-navy-800">{lead.name}</h3>
                <span className={`rounded-full px-3 py-1 text-sm font-bold ${status.tone}`}>{status.label}</span>
                <span className="ms-auto text-sm text-slate">{when(lead.createdAt)}</span>
              </div>
              <dl className="mt-3 grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
                {rows.map(([term, value]) => <div key={term} className="flex gap-2"><dt className="shrink-0 font-semibold text-navy-800">{term}:</dt><dd className="whitespace-pre-line break-words text-ink">{value}</dd></div>)}
              </dl>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <a href={`https://wa.me/${internationalNumber(lead.phone)}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#128c4b] px-4 font-bold text-white"><BrandIcon name="whatsapp" className="size-5" />וואטסאפ</a>
                <a href={`tel:${lead.phone.replace(/[^0-9+]/g, "")}`} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-navy-800/20 px-4 font-bold text-navy-800 hover:bg-foam"><Phone className="size-4" aria-hidden="true" /><span dir="ltr">{lead.phone}</span></a>
                <label className="ms-auto flex items-center gap-2 text-sm font-semibold text-navy-800">סטטוס
                  <select value={lead.status} onChange={(event) => setStatus(lead.id, event.target.value as LeadStatus)} className="min-h-10 rounded-xl border border-navy-800/20 bg-white px-3">
                    {statuses.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                  </select>
                </label>
                <button type="button" onClick={() => remove(lead)} aria-label={`מחיקת הפנייה של ${lead.name}`} className="grid size-10 place-items-center rounded-xl border border-navy-800/20 text-red-700 hover:bg-red-50"><Trash2 className="size-4" aria-hidden="true" /></button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
