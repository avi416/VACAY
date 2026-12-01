"use client";
// An image field (moved from feat/e2-3-admin-ui `ImageField.tsx`): preview, choose a file or drop one, Hebrew alt text,
// replace and remove after confirmation. The upload itself is the injected `upload` (E4-09 `uploadImage`).
import { type DragEvent, useId, useRef, useState } from "react";
import type { ImageRef } from "@/content/shared";
import { cn } from "@/lib/styles";
import { FieldError, smallButton, TextField, useEditor, useFieldIssues } from "./Fields";
import { getAt, type Path } from "./model";

type Props = { path: Path; label: string; optional?: boolean };

export function ImageField({ path, label, optional }: Props) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const { data, set, confirm, upload, discardUpload, previews } = useEditor();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const image = getAt(data, path) as ImageRef | undefined;
  const messages = [...(error ? [error] : []), ...useFieldIssues([...path, "src"]), ...useFieldIssues(path)];

  async function take(file: File) {
    if (image && !(await confirm({ title: "להחליף את התמונה?", text: "התמונה החדשה תחליף את הנוכחית. היא תופיע באתר אחרי \"שמירת שינויים\" ו\"פרסום באתר\".", confirm: "החלפת תמונה" }))) return;
    setBusy(true);
    setError(null);
    const result = await upload(file);
    setBusy(false);
    if ("error" in result) { setError(result.error); return; }
    if (image) discardUpload(image.src);
    // Keeps the list fields of a hero photo (id, order, visible); the credit belongs to the old photo, so it goes.
    const rest: Partial<ImageRef> = { ...(image ?? { alt: "" }) };
    delete rest.credit;
    set(path, { ...rest, src: result.image.src, width: result.image.width, height: result.image.height });
  }

  async function remove() {
    if (!image || !(await confirm({ title: "להסיר את התמונה?", text: "עד הפרסום באתר אפשר להחזיר אותה בכפתור \"ביטול השינויים\" של הקטגוריה.", confirm: "הסרת תמונה", danger: true }))) return;
    discardUpload(image.src);
    set(path, undefined);
  }

  function drop(event: DragEvent) {
    event.preventDefault();
    setOver(false);
    const file = event.dataTransfer.files[0];
    if (file) void take(file);
  }

  return (
    <fieldset className="flex flex-col gap-s rounded-media border border-edge/40 p-s">
      <legend className="px-3xs text-body font-bold text-mist">{label}{optional ? " (לא חובה)" : ""}</legend>
      <div className="flex flex-wrap items-center gap-s">
        {image?.src ? (
          // An uploaded photo previews from a data: URL that next/image cannot take; the admin is not a public page.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={previews.get(image.src) ?? image.src} alt={image.alt ? `תצוגה מקדימה: ${image.alt}` : "תצוגה מקדימה של התמונה"} width={image.width} height={image.height} className="h-24 w-auto max-w-40 rounded-media object-cover" />
        ) : <p className="text-small text-muted">אין תמונה.</p>}
        {/* The drop zone is the button itself: keyboard and screen readers choose a file, dragging is an extra. */}
        <button
          type="button" disabled={busy} aria-describedby={messages.length ? `${id}-error` : undefined} onClick={() => input.current?.click()}
          onDragOver={(event) => { event.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop}
          className={cn(
            "flex min-h-24 min-w-44 flex-col items-center justify-center gap-3xs rounded-media border-2 border-dashed border-edge bg-white px-m py-s text-body font-bold text-mist hover:border-teal disabled:opacity-60",
            over && "border-teal bg-gold-pale",
          )}
        >
          {image ? "החלפת תמונה" : "בחירת תמונה"}<span className="sr-only">: {label}</span>
          <span id={`${id}-hint`} className="text-small font-normal text-muted">אפשר גם לגרור לכאן תמונה. מתאים לתמונות מהטלפון ומהמחשב.</span>
        </button>
        <input
          ref={input} id={id} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} aria-label={`בחירת קובץ: ${label}`}
          onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; if (file) void take(file); }}
        />
      </div>
      <p role="status" className="text-small text-muted">{busy ? "מעלים את התמונה…" : ""}</p>
      <FieldError id={`${id}-error`} messages={messages} />
      {image && (
        <>
          <TextField path={[...path, "alt"]} label="תיאור התמונה בעברית" hint="משפט קצר על מה שרואים בתמונה, למי שלא רואה אותה." />
          {optional && <button type="button" className={cn(smallButton, "self-start")} onClick={() => void remove()}>הסרת תמונה<span className="sr-only">: {label}</span></button>}
        </>
      )}
    </fieldset>
  );
}
