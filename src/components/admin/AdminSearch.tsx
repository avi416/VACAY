"use client";
// "Find a sentence" (E6 PR-2 U-K): type a few words seen on the site, pick a result, and the admin opens that exact field.
// Self-contained (data + onJump in), so it can sit in any card; `compact` is the field in the top bar (2026-12-02), whose
// results open as a panel under it. A result switches the tab (onJump), then opens the list
// items and Drill levels on the way (their openers carry `data-path`), focuses the field and outlines it briefly.
import { useId, useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { ContentMap } from "@/lib/content/types";
import { cn } from "@/lib/styles";
import { fieldClass } from "./Fields";
import { issuePath } from "./model";
import { findText, MIN_QUERY, normalize, SEARCH_TABS, type SearchResult, type SearchTab } from "./search";
import styles from "./admin.module.css";

type Props = { data: ContentMap; onJump: (tab: SearchTab) => unknown; compact?: boolean };

const MAX_STEPS = 8;
const HIGHLIGHT_MS = 2400;
const RESULT =
  "flex min-h-11 w-full flex-col items-start gap-3xs rounded-media border border-edge/40 bg-white px-s py-xs text-start text-body text-mist hover:border-teal";
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
const covers = (prefix: string, name: string) => name === prefix || name.startsWith(`${prefix}.`) || name.startsWith(`${prefix}[`);

/** Back to the root level of the Drill that holds `inside` (its first breadcrumb). Coupled to Drill.tsx markup. */
function drillHome(inside: Element): boolean {
  const button = inside.closest("section[hidden]")?.parentElement?.querySelector<HTMLElement>("nav button");
  button?.click();
  return !!button;
}

/** Shows the closest hidden part around `inside`: a closed Row (its button controls the part) or a Drill level. */
function reveal(inside: Element): boolean {
  const part = inside.closest("[hidden]");
  if (!part) return false;
  const button = part.id ? document.querySelector<HTMLElement>(`[aria-controls="${part.id}"]`) : null;
  if (button) { button.click(); return true; }
  return drillHome(inside);
}

/** Opens what hides the field named `name`, one opener per step; null when nothing left opens it. */
async function reach(name: string): Promise<HTMLElement | null> {
  for (let step = 0; step < MAX_STEPS * 2; step++) {
    await tick();
    const field = document.getElementsByName(name)[0];
    if (field && !field.closest("[hidden]")) return field;
    if (field && reveal(field)) continue;
    const openers = [...document.querySelectorAll<HTMLElement>("[data-path]")]
      .filter((el) => covers(el.dataset.path ?? "", name) && el.getAttribute("aria-expanded") !== "true")
      .sort((a, b) => (b.dataset.path?.length ?? 0) - (a.dataset.path?.length ?? 0));
    const opener = openers[0];
    if (!opener) return null;
    if (opener.closest("[hidden]")) { if (!reveal(opener)) return null; } else opener.click();
  }
  return null;
}

function status(query: string, count: number): string {
  const length = normalize(query).length;
  if (!length) return "";
  if (length < MIN_QUERY) return `כותבים לפחות ${MIN_QUERY} אותיות.`;
  if (!count) return "לא נמצא טקסט כזה. נסו מילה אחרת מתוך המשפט.";
  return count === 1 ? "נמצאה תוצאה אחת." : `נמצאו ${count} תוצאות.`;
}

export function AdminSearch({ data, onJump, compact }: Props) {
  const id = useId();
  const [query, setQuery] = useState("");
  const [failed, setFailed] = useState("");
  const results = useMemo(() => findText(data, query), [data, query]);

  async function jump(result: SearchResult) {
    setFailed("");
    await onJump(result.tab);
    const field = await reach(issuePath(result.path));
    if (!field) {
      setFailed(`אי אפשר לפתוח את השדה הזה מכאן. הוא נמצא באזור "${SEARCH_TABS[result.tab].label}": פתחו שם את הפריט שלו.`);
      return;
    }
    if (compact) setQuery(""); // closes the panel, so it does not cover the field
    field.focus();
    const box = field.parentElement;
    box?.classList.add(styles.found);
    setTimeout(() => box?.classList.remove(styles.found), HIGHLIGHT_MS);
  }

  const found = (
    <>
      {failed && <p role="alert" className="text-body font-bold text-danger">{failed}</p>}
      {results.length > 0 && (
        <ul className="flex flex-col gap-3xs">
          {results.map((result) => (
            <li key={issuePath(result.path)}>
              <button type="button" className={RESULT} onClick={() => void jump(result)}>
                <span>{result.label}</span>
                <span className="text-small text-muted">{SEARCH_TABS[result.tab].label}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );

  if (compact) {
    const message = status(query, results.length);
    return (
      <form role="search" aria-label="חיפוש בפס העליון" className={styles.searchCompact} onSubmit={(event) => event.preventDefault()}>
        <label htmlFor={`${id}-query`} className="sr-only">חיפוש משפט מהאתר</label>
        <Search aria-hidden="true" className={cn("size-5", styles.searchIcon)} />
        <input
          id={`${id}-query`} type="search" value={query} placeholder="חיפוש משפט מהאתר" aria-describedby={`${id}-status`}
          className={cn(fieldClass, styles.searchInput, "placeholder:text-muted")}
          onChange={(event) => { setQuery(event.target.value); setFailed(""); }}
        />
        <div className={styles.searchPanel} hidden={!message && !failed}>
          <p id={`${id}-status`} aria-live="polite" className="text-small font-bold text-mist">{message}</p>
          {found}
        </div>
      </form>
    );
  }

  return (
    <form role="search" aria-label="חיפוש מהיר" className="flex flex-col gap-xs" onSubmit={(event) => event.preventDefault()}>
      <label htmlFor={`${id}-query`} className="flex items-center gap-xs text-h4 font-extrabold text-mist">
        <Search aria-hidden="true" className="size-6 shrink-0 text-teal" />רוצים לשנות משפט שראיתם באתר?
      </label>
      <p id={`${id}-hint`} className="text-body text-muted">כותבים כמה מילים מתוכו, ולוחצים על התוצאה. הניהול יפתח בדיוק את המקום שבו עורכים אותו.</p>
      <input
        id={`${id}-query`} type="search" value={query} aria-describedby={`${id}-hint ${id}-status`} className={fieldClass}
        onChange={(event) => { setQuery(event.target.value); setFailed(""); }}
      />
      <p id={`${id}-status`} aria-live="polite" className="text-small font-bold text-mist">{status(query, results.length)}</p>
      {found}
    </form>
  );
}
