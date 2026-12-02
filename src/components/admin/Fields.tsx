"use client";
// The editor context and the text fields (moved from feat/e2-3-admin-ui `Editor.tsx`): label htmlFor, aria-describedby +
// aria-invalid, the message next to the field. Values render as React text only (no dangerouslySetInnerHTML).
import { type ButtonHTMLAttributes, createContext, useContext, useEffect, useId, useRef, useState } from "react";
import { ArrowDown, ArrowUp, type LucideIcon, Plus, Trash2 } from "lucide-react";
import type { ContentMap } from "@/lib/content/types";
import { buttonClass } from "@/components/ui/Button";
import { cn } from "@/lib/styles";
import type { UploadedImage, UploadedVideo } from "./contract";
import { getAt, issuePath, type Path } from "./model";

export const fieldClass =
  "min-h-11 w-full rounded-media border border-edge bg-white px-m py-xs text-body text-mist hover:border-teal focus-visible:border-mist aria-invalid:border-danger aria-invalid:border-2";
export const smallButton = buttonClass("outline", "min-h-11 min-w-11", "compact");

/** The dashed "add" button of a list (P-D7). */
export const addClass =
  "inline-flex min-h-12 items-center justify-center gap-xs self-stretch rounded-media border-2 border-dashed border-teal/50 px-m text-body font-bold text-teal hover:bg-gold-pale disabled:opacity-40";

type IconButtonProps = { icon: LucideIcon; label: string; danger?: boolean } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "type" | "children">;

/** A 44px square icon button (P-D7 row controls); the text is for screen readers, the tooltip for the pointer. */
export function IconButton({ icon: Icon, label, danger, className, ...props }: IconButtonProps) {
  return (
    <button
      type="button" title={label.split(":")[0]} data-hover-grow="false" {...props}
      className={cn("grid size-11 shrink-0 place-items-center rounded-media border border-edge/40 bg-white hover:bg-(--cube-surface) disabled:opacity-40", danger ? "text-danger" : "text-mist", className)}
    >
      <Icon aria-hidden="true" className="size-5" />
      <span className="sr-only">{label}</span>
    </button>
  );
}

/** `other`: an optional third choice; the promise then resolves "other". */
/** `danger`: a destructive confirm (delete, remove, discard, leave): the safe button gets the initial focus. */
export type ConfirmOptions = { title: string; text?: string; confirm: string; other?: string; cancel?: string; danger?: boolean };
export type ConfirmResult = boolean | "other";

export type Editor = {
  data: ContentMap;
  set: (path: Path, value: unknown) => void;
  /** Full path (`home.hero.title`) -> messages. */
  issues: Map<string, string[]>;
  confirm: (options: ConfirmOptions) => Promise<ConfirmResult>;
  upload: (file: File) => Promise<{ image: UploadedImage; preview: string } | { error: string }>;
  /** Sends a hero video in pieces; `onProgress` gets 0..1. The server decides what is accepted. */
  uploadVideo: (file: File, onProgress?: (done: number) => void) => Promise<{ video: UploadedVideo } | { error: string }>;
  /** Drops a photo (or a video) uploaded in this visit (nothing saved points at it yet). */
  discardUpload: (src: string) => void;
  previews: Map<string, string>;
};

export const EditorContext = createContext<Editor | null>(null);
export function useEditor(): Editor {
  const editor = useContext(EditorContext);
  if (!editor) throw new Error("useEditor outside EditorContext");
  return editor;
}

export function useFieldIssues(path: Path): string[] {
  return useEditor().issues.get(issuePath(path)) ?? [];
}

export function FieldError({ id, messages }: { id: string; messages: string[] }) {
  return messages.length ? <p id={id} className="text-small font-bold text-danger">{messages.join(" · ")}</p> : null;
}

type TextFieldProps = { path: Path; label: string; multiline?: boolean; type?: "text" | "tel" | "url"; ltr?: boolean; optional?: boolean; hint?: string };

/** One text field bound to `path`; an optional field left empty is removed. */
export function TextField({ path, label, multiline, type = "text", ltr, optional, hint }: TextFieldProps) {
  const id = useId();
  const { data, set } = useEditor();
  const messages = useFieldIssues(path);
  const value = getAt(data, path);
  const describedBy = [hint && `${id}-hint`, messages.length && `${id}-error`].filter(Boolean).join(" ") || undefined;
  const props = {
    id, name: issuePath(path), value: typeof value === "string" ? value : "", dir: ltr ? "ltr" : undefined,
    className: cn(fieldClass, multiline && "min-h-28"), "aria-invalid": messages.length ? true : undefined, "aria-describedby": describedBy,
    onChange: (event: { target: { value: string } }) => set(path, optional && event.target.value === "" ? undefined : event.target.value),
  };
  return (
    <div className="flex flex-col gap-3xs">
      <label htmlFor={id} className="text-body font-bold text-mist">{label}{optional ? " (לא חובה)" : ""}</label>
      {hint && <p id={`${id}-hint`} className="text-small text-muted">{hint}</p>}
      {multiline ? <textarea {...props} rows={4} /> : <input {...props} type={type} />}
      <FieldError id={`${id}-error`} messages={messages} />
    </div>
  );
}

/** A labelled <select> bound to `path` (E6 §3.2, e.g. "הקבוצה"); same look and error wiring as the text fields. */
export function SelectField({ path, label, options, hint }: { path: Path; label: string; options: { value: string; label: string }[]; hint?: string }) {
  const id = useId();
  const { data, set } = useEditor();
  const messages = useFieldIssues(path);
  const value = getAt(data, path);
  const describedBy = [hint && `${id}-hint`, messages.length && `${id}-error`].filter(Boolean).join(" ") || undefined;
  return (
    <div className="flex flex-col gap-3xs">
      <label htmlFor={id} className="text-body font-bold text-mist">{label}</label>
      {hint && <p id={`${id}-hint`} className="text-small text-muted">{hint}</p>}
      <select
        id={id} name={issuePath(path)} value={typeof value === "string" ? value : ""} className={fieldClass}
        aria-invalid={messages.length ? true : undefined} aria-describedby={describedBy} onChange={(event) => set(path, event.target.value)}
      >
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      <FieldError id={`${id}-error`} messages={messages} />
    </div>
  );
}

/** A list of short texts (paragraphs, points): one field each, add, remove and up/down. Array order is the site order. */
export function TextListField({ path, label, noun, multiline }: { path: Path; label: string; noun: string; multiline?: boolean }) {
  const id = useId();
  const { data, set, confirm } = useEditor();
  const items =(getAt(data, path) as string[] | undefined) ?? [];
  const messages = useFieldIssues(path);
  const [announce, setAnnounce] = useState("");
  const focusNext = useRef<string | null>(null);

  useEffect(() => {
    if (focusNext.current) document.getElementById(focusNext.current)?.focus();
    focusNext.current = null;
  });

  function move(from: number, to: number) {
    const next = [...items];
    const [text] = next.splice(from, 1);
    next.splice(to, 0, text);
    set(path, next);
    const edge = to === 0 ? "down" : to === items.length - 1 ? "up" : to < from ? "up" : "down";
    focusNext.current = `${id}-${to}-${edge}`;
    setAnnounce(`${noun} ${from + 1} עברה למקום ${to + 1} מתוך ${items.length}.`);
  }

  return (
    <fieldset className="flex flex-col gap-s" aria-describedby={messages.length ? `${id}-error` : undefined}>
      <legend className="text-body font-bold text-mist">{label}</legend>
      <FieldError id={`${id}-error`} messages={messages} />
      <p aria-live="polite" className="sr-only">{announce}</p>
      {items.map((_, index) => (
        <div key={index} className="flex flex-col gap-3xs">
          <TextField path={[...path, index]} label={`${noun} ${index + 1}`} multiline={multiline} />
          <div className="flex flex-wrap gap-3xs">
            <IconButton id={`${id}-${index}-up`} icon={ArrowUp} label={`למעלה: ${noun} ${index + 1}`} disabled={index === 0} onClick={() => move(index, index - 1)} />
            <IconButton id={`${id}-${index}-down`} icon={ArrowDown} label={`למטה: ${noun} ${index + 1}`} disabled={index === items.length - 1} onClick={() => move(index, index + 1)} />
            <IconButton icon={Trash2} danger label={`מחיקה: ${noun} ${index + 1}`} onClick={async () => {
              if (await confirm({ title: `למחוק את ${noun} ${index + 1}?`, confirm: "מחיקה", danger: true })) set(path, items.filter((__, i) => i !== index));
            }} />
          </div>
        </div>
      ))}
      <button type="button" className={addClass} onClick={() => set(path, [...items, ""])}><Plus aria-hidden="true" className="size-5" />הוספת {noun}</button>
    </fieldset>
  );
}
