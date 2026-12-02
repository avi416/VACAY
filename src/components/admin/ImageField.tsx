"use client";
// An image field (moved from feat/e2-3-admin-ui `ImageField.tsx`): preview, choose a file or drop one, Hebrew alt text,
// replace and remove after confirmation. The upload itself is the injected `upload` (E4-09 `uploadImage`).
import { type DragEvent, useId, useRef, useState } from "react";
import type { ManagedImageRef } from "@/lib/content/types";
import { cn } from "@/lib/styles";
import { FieldError, fieldClass, smallButton, useEditor, useFieldIssues } from "./Fields";
import { getAt, issuePath, type Path } from "./model";

/** `decorativeOnly`: the photo never needs its own description (a video poster: the video has one), so it is stored as decorative. */
type Props = { path: Path; label: string; optional?: boolean; hint?: string; decorativeOnly?: boolean };

export function ImageField({ path, label, optional, hint, decorativeOnly }: Props) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const { data, set, confirm, upload, discardUpload, previews } = useEditor();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const image = getAt(data, path) as ManagedImageRef | undefined;
  const messages = [...(error ? [error] : []), ...useFieldIssues([...path, "src"]), ...useFieldIssues(path)];
  const altMessages = useFieldIssues([...path, "alt"]);
  // The rule of missingAlt (schema.ts): alt "" is decorative unless `decorative: false` (a new upload, not described yet).
  const decorative = image?.alt === "" && image.decorative !== false;
  // Ticking clears the text (a decorative image has alt=""); unticking leaves an empty, required description.
  const setDecorative = (on: boolean) => set(path, { ...image, alt: on ? "" : image?.alt ?? "", decorative: on });

  async function take(file: File) {
    if (image && !(await confirm({ title: "להחליף את התמונה?", text: "התמונה החדשה תחליף את הנוכחית. היא תופיע באתר אחרי \"שמירה בלי לפרסם\" ו\"פרסום באתר\".", confirm: "החלפת תמונה" }))) return;
    setBusy(true);
    setError(null);
    const result = await upload(file);
    setBusy(false);
    if ("error" in result) { setError(result.error); return; }
    if (image) discardUpload(image.src);
    // Keeps the list fields of a hero photo (id, order, visible); the credit and the alt text belong to the old photo, so
    // they go. `decorative: false` + alt "" = not described yet: publish is blocked until there is text or the box is ticked.
    const rest: Partial<ManagedImageRef> = { ...image };
    delete rest.credit;
    set(path, { ...rest, alt: "", decorative: decorativeOnly === true, src: result.image.src, width: result.image.width, height: result.image.height });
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
      {hint && <p className="text-small text-muted">{hint}</p>}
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
      {image && decorativeOnly && optional && <button type="button" className={cn(smallButton, "self-start")} onClick={() => void remove()}>הסרת תמונה<span className="sr-only">: {label}</span></button>}
      {image && !decorativeOnly && (
        <>
          <label htmlFor={`${id}-decorative`} className="flex min-h-11 items-center gap-xs text-body font-bold text-mist">
            <input id={`${id}-decorative`} type="checkbox" className="size-5 accent-teal" checked={decorative} aria-describedby={`${id}-decorative-hint`} onChange={(event) => setDecorative(event.target.checked)} />
            תמונה דקורטיבית
          </label>
          <p id={`${id}-decorative-hint`} className="text-small text-muted">רק כשהכותרת או הטקסט ליד התמונה כבר אומרים מה יש בה. קורא מסך ידלג עליה.</p>
          {!decorative && (
            <div className="flex flex-col gap-3xs">
              <label htmlFor={`${id}-alt`} className="text-body font-bold text-mist">תיאור התמונה בעברית (חובה לפרסום)</label>
              <p id={`${id}-alt-hint`} className="text-small text-muted">משפט קצר על מה שרואים בתמונה, למי שלא רואה אותה.</p>
              <input
                id={`${id}-alt`} name={issuePath([...path, "alt"])} type="text" value={image.alt ?? ""} aria-required="true" className={fieldClass}
                aria-invalid={altMessages.length ? true : undefined} aria-describedby={[`${id}-alt-hint`, altMessages.length && `${id}-alt-error`].filter(Boolean).join(" ")}
                onChange={(event) => set([...path, "alt"], event.target.value)}
              />
              <FieldError id={`${id}-alt-error`} messages={altMessages} />
            </div>
          )}
          {optional && <button type="button" className={cn(smallButton, "self-start")} onClick={() => void remove()}>הסרת תמונה<span className="sr-only">: {label}</span></button>}
        </>
      )}
    </fieldset>
  );
}
