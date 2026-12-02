"use client";
// The dashboard (2026-12-02, replaces the start screen): boxes in the WordPress manner, each a labelled <section> with a
// title strip and a white body. The "מצב האתר" box is the publish box itself (PublishBox, mode "site"), passed in.
import { type ReactNode, useId } from "react";
import { Activity, ExternalLink, Link2, type LucideIcon, Pencil, Search } from "lucide-react";
import { site, waMe } from "@/content/site";
import type { ContentKey, ContentMap } from "@/lib/content/types";
import { cn } from "@/lib/styles";
import { AdminSearch } from "./AdminSearch";
import { areaOf, AREAS, type View } from "./areas";
import { KEY_LABEL, when } from "./plain";
import type { SearchTab } from "./search";

export const WIDGET = "rounded-media border border-edge/40 bg-white shadow-(--cube-shadow)";
export const WIDGET_HEAD = "flex items-center gap-xs rounded-t-media border-b border-edge/40 bg-(--admin-widget-head) px-s py-xs text-h4 font-extrabold text-mist";
const LINK = "flex min-h-11 items-center gap-xs rounded-media px-xs text-body font-bold text-teal underline-offset-4 hover:bg-(--cube-surface) hover:underline";

export function Widget({ title, icon: Icon, children, className }: { title: string; icon: LucideIcon; children: ReactNode; className?: string }) {
  const id = useId();
  return (
    <section aria-labelledby={`${id}-title`} className={WIDGET}>
      <h2 id={`${id}-title`} className={WIDGET_HEAD}><Icon aria-hidden="true" className="size-5 shrink-0 text-teal" />{title}</h2>
      <div className={cn("flex flex-col gap-xs p-s", className)}>{children}</div>
    </section>
  );
}

function Outside({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={LINK}>
      <ExternalLink aria-hidden="true" className="size-5 shrink-0" />{children}<span className="sr-only"> (נפתח בלשונית חדשה)</span>
    </a>
  );
}

type Props = {
  /** The "מצב האתר" box. */
  status: ReactNode;
  data: ContentMap;
  /** The latest publish of each part (ISO), newest first. */
  recent: readonly { key: ContentKey; date: string }[];
  open: (view: View) => void;
  onJump: (tab: SearchTab) => unknown;
};

export function Dashboard({ status, data, recent, open, onJump }: Props) {
  /** A real link (`#view`), handled here so the view changes at once. */
  const go = (view: View) => (event: { preventDefault: () => void }) => { event.preventDefault(); open(view); };
  return (
    <section aria-labelledby="admin-view-title" className="flex flex-col gap-s">
      <div>
        <h1 id="admin-view-title" className="text-h3 font-extrabold text-mist">לוח בקרה</h1>
        <p className="mt-3xs text-body text-muted">בוחרים אזור, משנים מה שרוצים, ולוחצים על ״פרסום באתר״. עד אז שום דבר לא משתנה באתר.</p>
      </div>
      <div className="grid items-start gap-s xl:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-s">
          {status}
          <Widget title="עריכה מהירה" icon={Pencil} className="gap-3xs">
            <ul className="flex flex-col gap-3xs">
              {AREAS.map(({ id, label, icon: Icon, about }) => (
                <li key={id}>
                  <a href={`#${id}`} className="flex min-h-11 items-center gap-s rounded-media px-xs py-3xs hover:bg-(--cube-surface)" onClick={go(id)}>
                    <span className="grid size-10 shrink-0 place-items-center rounded-media bg-mist text-white"><Icon aria-hidden="true" className="size-5" /></span>
                    <span className="flex min-w-0 flex-col">
                      <span className="text-body font-extrabold text-mist">{label}</span>
                      <span className="text-small text-muted">{about}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </Widget>
        </div>
        <div className="flex min-w-0 flex-col gap-s">
          <Widget title="חיפוש מהיר" icon={Search}>
            <AdminSearch data={data} onJump={onJump} />
          </Widget>
          <Widget title="פעילות אחרונה" icon={Activity}>
            {recent.length === 0 && <p className="text-body text-muted">עדיין לא פורסם דבר מהניהול.</p>}
            {recent.length > 0 && (
              <ul className="flex flex-col gap-3xs">
                {recent.map(({ key, date }) => (
                  <li key={key} className="flex flex-wrap items-baseline gap-x-xs border-b border-edge/40 py-3xs text-body text-mist last:border-b-0">
                    <span className="font-bold">{areaOf(key)?.label ?? KEY_LABEL[key]}</span>
                    {areaOf(key)?.label !== KEY_LABEL[key] && <span className="text-muted">{KEY_LABEL[key]}</span>}
                    <span className="ms-auto text-small text-muted">פורסם ב־{when(date)}</span>
                  </li>
                ))}
              </ul>
            )}
            <a href="#history" className={LINK} onClick={go("history")}>לכל הגרסאות הקודמות</a>
          </Widget>
          <Widget title="קישורים" icon={Link2} className="gap-3xs">
            <Outside href={site.url}>האתר</Outside>
            <Outside href={`${site.url}/legal`}>תנאים, פרטיות ונגישות</Outside>
            <Outside href={waMe(data.settings.whatsapp)}>WhatsApp של העסק</Outside>
          </Widget>
        </div>
      </div>
    </section>
  );
}
