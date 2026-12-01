"use client";
// A list on the screen (moved from feat/e2-3-admin-ui `ListEditor.tsx`, E4 convention): edit, up/down buttons (no drag,
// keyboard first), show on / hide from the site (`visible`), delete after confirmation, add. `where` edits one part of a
// shared array (e.g. the places of one kind); moves stay inside that part.
import { createContext, type ReactNode, useContext, useEffect, useId, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ChevronDown, Copy, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/styles";
import { addClass, IconButton, useEditor } from "./Fields";
import { cloneWithNewIds, getAt, issuePath, moveItem, type Path, renumber } from "./model";

type Item = Record<string, unknown>;
type Props = {
  path: Path;
  heading: string;
  /** The add button's text, e.g. "הוספת יעד". */
  addLabel: string;
  /** Used for an item without a title, e.g. "יעד". */
  noun: string;
  note?: ReactNode;
  title: (item: Item) => string;
  fields: (itemPath: Path, item: Item) => ReactNode;
  where?: (item: Item) => boolean;
  /** At least this many visible items (1 for the grids the site cannot show empty). */
  minVisible?: number;
  /** At least this many items (1 for the cards inside a window). */
  min?: number;
  max?: number;
  make?: () => Item;
  /** Ignored: the heading level follows the nesting (E4-R1b). Kept until Panels.tsx stops passing it. */
  level?: 3 | 4;
};

const keyOf = (item: Item, index: number): string => String(item.id ?? index);
// A list sits in a category group (h3): list h4, items h5. A list inside an item (a window's cards) gets h6 and plain
// item titles, so the outline never skips a level or nests a heading under one of the same level.
const Nested = createContext(false);

export function ListEditor({ path, heading, addLabel, noun, note, title, fields, where, minVisible = 0, min = 0, max = 200, make }: Props) {
  const uid = useId();
  const { data, set, issues, confirm } = useEditor();
  const all = (getAt(data, path) as Item[] | undefined) ?? [];
  const indices = all.flatMap((item, index) => (!where || where(item) ? [index] : []));
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [announce, setAnnounce] = useState("");
  const [blocked, setBlocked] = useState("");
  const focusNext = useRef<string | null>(null);
  const nested = useContext(Nested);
  const Heading = nested ? "h6" : "h4";
  const ItemHeading = nested ? "p" : "h5";
  // A list inside an item repeats its heading for every open item ("הקבוצות בחלון"), so it is no landmark: a labelled
  // <section> is a region, and axe `landmark-unique` rejects several regions with one name.
  const Box = nested ? "div" : "section";

  useEffect(() => {
    if (focusNext.current) document.getElementById(focusNext.current)?.focus();
    focusNext.current = null;
  });

  const managed = all.length > 0 && typeof all[0].visible === "boolean";
  const visibleCount = indices.filter((index) => all[index].visible !== false).length;
  const name = (item: Item, position: number) => title(item) || `${noun} ${position + 1}`;
  const update = (next: Item[]) => set(path, next);

  function move(position: number, to: number) {
    const from = indices[position];
    const item = all[from];
    update(moveItem(all, from, indices[to]));
    const edge = to === 0 ? "down" : to === indices.length - 1 ? "up" : to < position ? "up" : "down";
    focusNext.current = `${uid}-${keyOf(item, from)}-${edge}`;
    setAnnounce(`"${name(item, position)}" עבר למקום ${to + 1} מתוך ${indices.length}.`);
  }

  function toggleVisible(position: number) {
    const index = indices[position];
    const item = all[index];
    if (item.visible && visibleCount <= minVisible) {
      setBlocked(`אי אפשר להסתיר את "${name(item, position)}": צריך להשאיר לפחות פריט אחד שמוצג באתר.`);
      return;
    }
    setBlocked("");
    update(all.map((entry, i) => (i === index ? { ...entry, visible: !entry.visible } : entry)));
    setAnnounce(`"${name(item, position)}" ${item.visible ? "יוסתר מהאתר" : "יוצג באתר"} אחרי שמירה ופרסום.`);
  }

  async function remove(position: number) {
    const index = indices[position];
    const item = all[index];
    if (indices.length <= min || (item.visible !== false && managed && visibleCount <= minVisible)) {
      setBlocked(`אי אפשר למחוק את "${name(item, position)}": צריך להשאיר לפחות פריט אחד.`);
      return;
    }
    setBlocked("");
    const ok = await confirm({ title: `למחוק את "${name(item, position)}"?`, text: "עד הפרסום באתר אפשר להחזיר את מה שנמחק בכפתור \"ביטול השינויים\" של הקטגוריה.", confirm: "מחיקה", danger: true });
    if (!ok) return;
    update(renumber(all.filter((_, i) => i !== index)));
    setAnnounce(`"${name(item, position)}" נמחק.`);
    focusNext.current = `${uid}-heading`;
  }

  // E6-D3: a copy (new ids at every depth) goes right after its source and starts hidden from the site.
  function duplicate(position: number) {
    if (!make || indices.length >= max) return;
    const index = indices[position];
    const source = all[index];
    const copy = { ...cloneWithNewIds(source), ...(managed ? { visible: false } : {}) };
    update(renumber([...all.slice(0, index + 1), copy, ...all.slice(index + 1)]));
    const key = keyOf(copy, index + 1);
    setOpen((previous) => new Set(previous).add(key));
    setAnnounce(`נוסף עותק${managed ? " מוסתר" : ""} של "${name(source, position)}" מיד אחריו.`);
    focusNext.current = `${uid}-${key}-edit`;
  }

  function add() {
    if (!make || indices.length >= max) return;
    const item = make();
    update(renumber([...all, item]));
    setOpen((previous) => new Set(previous).add(keyOf(item, all.length)));
    setAnnounce(`נוסף ${noun} חדש בסוף הרשימה. מלאו את הפרטים.`);
  }

  return (
    <Box aria-labelledby={nested ? undefined : `${uid}-heading`} className="flex flex-col gap-s">
      <Heading id={`${uid}-heading`} tabIndex={-1} className={cn("font-bold text-mist", nested ? "text-body" : "text-h4")}>{heading}</Heading>
      {note}
      <p aria-live="polite" className="sr-only">{announce}</p>
      {blocked && <p role="alert" className="text-body font-bold text-danger">{blocked}</p>}
      {indices.length === 0 && <p className="text-body text-muted">אין עדיין פריטים ברשימה.</p>}
      <ol className="flex flex-col gap-s">
        {indices.map((index, position) => {
          const item = all[index];
          const key = keyOf(item, index);
          const prefix = issuePath([...path, index]);
          const hasIssues = [...issues.keys()].some((p) => p === prefix || p.startsWith(`${prefix}.`) || p.startsWith(`${prefix}[`));
          const expanded = open.has(key) || hasIssues;
          const label = name(item, position);
          const hidden = item.visible === false;
          return (
            <li key={key} className={cn("flex flex-col rounded-media border border-edge/40 bg-white", hidden && "border-dashed")}>
              {/* P-D7: the parallel admin's row. The title opens the row; up/down/copy/delete sit beside it. */}
              <div className="flex flex-wrap items-center gap-3xs p-3xs">
                <ItemHeading className="min-w-0 flex-1 basis-48 text-body font-bold text-mist">
                  <button
                    id={`${uid}-${key}-edit`} data-path={prefix} type="button" aria-expanded={expanded} aria-controls={`${uid}-${key}-fields`}
                    className="flex min-h-11 w-full items-center gap-xs rounded-media px-xs text-start hover:bg-(--cube-surface)"
                    onClick={() => setOpen((previous) => { const next = new Set(previous); if (next.has(key)) next.delete(key); else next.add(key); return next; })}
                  >
                    <ChevronDown aria-hidden="true" className={cn("size-5 shrink-0 text-teal transition-transform duration-200 ease-out motion-reduce:transition-none", expanded && "rotate-180")} />
                    <span className="min-w-0">
                      {position + 1}. {label}
                      {hidden && <span className="ms-xs rounded-full bg-sky px-xs text-small font-bold">מוסתר מהאתר</span>}
                      {hasIssues && <span className="ms-xs text-small font-bold text-danger">(יש שדות לתיקון)</span>}
                    </span>
                  </button>
                </ItemHeading>
                <div className="flex flex-wrap gap-3xs">
                  <IconButton id={`${uid}-${key}-up`} icon={ArrowUp} label={`למעלה: ${label}`} disabled={position === 0} onClick={() => move(position, position - 1)} />
                  <IconButton id={`${uid}-${key}-down`} icon={ArrowDown} label={`למטה: ${label}`} disabled={position === indices.length - 1} onClick={() => move(position, position + 1)} />
                  {make && <IconButton icon={Copy} label={`שכפול: ${label}`} disabled={indices.length >= max} onClick={() => duplicate(position)} />}
                  <IconButton icon={Trash2} danger label={`מחיקה: ${label}`} onClick={() => void remove(position)} />
                </div>
              </div>
              {expanded && (
                <fieldset id={`${uid}-${key}-fields`} className="flex flex-col gap-s border-t border-edge/40 p-s">
                  <legend className="sr-only">הפרטים של {label}</legend>
                  {managed && (
                    <div className="flex min-h-11 items-center gap-xs">
                      <input
                        id={`${uid}-${key}-hide`} type="checkbox" checked={hidden} onChange={() => toggleVisible(position)}
                        className="size-5 accent-teal"
                      />
                      <label htmlFor={`${uid}-${key}-hide`} className="text-body font-bold text-mist">הסתרה מהאתר<span className="sr-only">: {label}</span></label>
                    </div>
                  )}
                  <Nested value>{fields([...path, index], item)}</Nested>
                </fieldset>
              )}
            </li>
          );
        })}
      </ol>
      {make && (
        <div className="flex flex-col gap-3xs">
          <button type="button" className={addClass} disabled={indices.length >= max} onClick={add}><Plus aria-hidden="true" className="size-5" />{addLabel}</button>
          {indices.length >= max && <p className="text-small text-muted">הגעתם למספר המרבי ({max}).</p>}
        </div>
      )}
    </Box>
  );
}
