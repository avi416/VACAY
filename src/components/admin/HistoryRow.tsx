"use client";
// U-M: "גרסאות קודמות" in each section view: the earlier published copies of the section's keys (he-IL dates), each with
// "שחזור לטיוטה". Loaded when the row first opens. A key that keeps no history (testimonials) shows "אין גרסאות קודמות".
import { useState } from "react";
import type { ContentKey } from "@/lib/content/types";
import { buttonClass } from "@/components/ui/Button";
import { type AdminActions, ERROR_TEXT, type HistoryItem } from "./contract";
import { KEY_LABEL, when } from "./plain";
import { Row } from "./Row";

// PR2 EM M2: a failed list keeps its error code, so an expired sign-in reads as such, not as "unavailable".
type ListError = { error: keyof typeof ERROR_TEXT };
type Lists = Partial<Record<ContentKey, HistoryItem[] | ListError>>;
type Message = { tone: "ok" | "error"; text: string } | null;
type Props = {
  keys: readonly ContentKey[];
  listVersions: AdminActions["listVersions"];
  /** Asks, restores; resolves the text to show (or null when the owner cancelled). */
  onRestore: (key: ContentKey, item: HistoryItem) => Promise<Message>;
  /** The row's title; the "גרסאות קודמות" view names each row by its area (2026-12-02). */
  title?: string;
};

export function HistoryRow({ keys, listVersions, onRestore, title = "גרסאות קודמות" }: Props) {
  const [lists, setLists] = useState<Lists>({});
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<Message>(null);

  async function load() {
    setLoading(true);
    const entries = await Promise.all(keys.map(async (key) => {
      const result = await listVersions(key).catch(() => null);
      const value: HistoryItem[] | ListError = result?.ok ? result.versions : { error: result ? result.error : "network" };
      return [key, value] as const;
    }));
    setLists(Object.fromEntries(entries));
    setLoading(false);
  }

  async function restore(key: ContentKey, item: HistoryItem) {
    const next = await onRestore(key, item);
    if (!next) return;
    setMessage(next);
    if (next.tone === "ok") void load();
  }

  return (
    <Row title={title} onOpen={() => void load()}>
      <p className="text-body text-muted">כל פרסום שומר את מה שהיה באתר לפניו. שחזור מחזיר גרסה כטיוטה, והאתר עצמו לא משתנה עד הפרסום.</p>
      <p role={message?.tone === "error" ? "alert" : "status"} className={message?.tone === "error" ? "text-body font-bold text-danger" : "text-body font-bold text-teal"}>{message?.text}</p>
      {loading && <p role="status" className="text-body text-muted">טוענים את הגרסאות…</p>}
      {!loading && keys.map((key) => {
        const list = lists[key];
        if (!list) return null;
        return (
          <div key={key} className="flex flex-col gap-3xs">
            <p className="text-body font-bold text-mist">{KEY_LABEL[key]}</p>
            {!Array.isArray(list) && <p role="alert" className="text-body text-danger">{ERROR_TEXT[list.error]}</p>}
            {Array.isArray(list) && list.length === 0 && <p className="text-body text-muted">אין גרסאות קודמות</p>}
            {Array.isArray(list) && list.length > 0 && (
              <ul className="flex flex-col gap-3xs">
                {list.map((item) => (
                  <li key={item.version} className="flex flex-wrap items-center gap-s">
                    <span className="text-body text-mist">פורסם ב־{when(item.date)}</span>
                    <button type="button" className={buttonClass("outline", "min-h-11", "compact")} data-hover-grow="false" onClick={() => void restore(key, item)}>
                      שחזור לטיוטה<span className="sr-only">: {KEY_LABEL[key]}, {when(item.date)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </Row>
  );
}
