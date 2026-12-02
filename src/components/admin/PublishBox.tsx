"use client";
// "פרסום" (2026-12-02): the state of the content and the two steps, save and publish. One element at every width:
// under 80rem its bar is fixed at the bottom of the screen (the bar the admin always had: a status line and the two
// buttons side by side); from 80rem it is a box in the side column of the work area. On the dashboard (mode "site")
// the box is always shown, titled "מצב האתר". The switch is CSS only (admin.module.css).
import { type ReactNode, useId } from "react";
import { Globe, Save, Send } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { cn } from "@/lib/styles";
import type { SaveState } from "./AdminHeader";
import { WIDGET, WIDGET_HEAD } from "./Dashboard";
import { when } from "./plain";
import styles from "./admin.module.css";

export type Notice = { tone: "ok" | "error"; text: string; issues?: { where: string; message: string }[] } | null;
const STATE_LABEL: Record<SaveState, string> = { dirty: "טיוטה שעוד לא נשמרה", draft: "טיוטה שמורה, עוד לא פורסמה", saved: "מפורסם" };

type Props = {
  /** "site": the dashboard's "מצב האתר" box. "area": the "פרסום" box next to the fields. */
  mode: "site" | "area";
  state: SaveState;
  /** The full status sentence (the live region). */
  status: string;
  publishedAt: string | null;
  notice: Notice;
  busy: "" | "save" | "publish" | "other";
  canSave: boolean;
  onSave: () => void;
  onPublish: () => void;
  /** More actions under the buttons, shown in the box only ("ביטול השינויים", the page link). */
  children?: ReactNode;
};

export function PublishBox({ mode, state, status, publishedAt, notice, busy, canSave, onSave, onPublish, children }: Props) {
  const id = useId();
  const area = mode === "area";
  return (
    <section aria-labelledby={`${id}-title`} className={cn(area && styles.publishArea)}>
      <div className={cn(WIDGET, area && styles.skinWide)}>
        <h2 id={`${id}-title`} className={cn(WIDGET_HEAD, area && "hidden xl:flex")}>
          {area ? <Send aria-hidden="true" className="size-5 shrink-0 -scale-x-100 text-teal" /> : <Globe aria-hidden="true" className="size-5 shrink-0 text-teal" />}
          {area ? "פרסום" : "מצב האתר"}
        </h2>
        <div className={cn("flex-col gap-xs p-s", area ? styles.skinWideCol : "flex")}>
          <dl className={cn("flex-col gap-3xs text-body text-mist", area ? "hidden xl:flex" : "flex")}>
            <div className="flex flex-wrap gap-x-xs"><dt className="font-bold">מצב:</dt><dd>{STATE_LABEL[state]}</dd></div>
            <div className="flex flex-wrap gap-x-xs"><dt className="font-bold">פורסם לאחרונה:</dt><dd>{publishedAt ? when(publishedAt) : "עוד לא פורסם מהניהול"}</dd></div>
          </dl>
          {/* Always in view, so the next step is never a search. */}
          <div className={styles.bar}>
          <div className={styles.barSkin}>
            <div className={styles.barInner}>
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
                <p data-save-status aria-live="polite" className={cn(styles.barStatus, "text-body font-bold", state === "dirty" ? "text-danger" : state === "draft" ? "text-mist" : "text-teal")}>{status}</p>
                <button type="button" disabled={Boolean(busy) || !canSave} className={buttonClass("outline", "gap-xs", "compact")} onClick={onSave}>
                  <Save aria-hidden="true" className="size-5" />{busy === "save" ? "שומרים…" : "שמירה בלי לפרסם"}
                </button>
                <button type="button" disabled={Boolean(busy) || state === "saved"} className={buttonClass("primary", "gap-xs", "compact")} onClick={onPublish}>
                  <Send aria-hidden="true" className="size-5 -scale-x-100" />{busy === "publish" ? "מפרסמים…" : "פרסום באתר"}
                </button>
              </div>
            </div>
          </div>
          </div>
        </div>
        {children && <div className="hidden flex-col gap-xs border-t border-edge/40 p-s xl:flex">{children}</div>}
      </div>
    </section>
  );
}
