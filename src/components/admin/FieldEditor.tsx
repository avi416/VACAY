"use client";

import { useId, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ChevronDown, ImagePlus, Plus, Trash2 } from "lucide-react";
import { uploadImageAction } from "@/app/admin/actions";
import { emptyValue, type Field, type ImageValue } from "@/lib/content/fields";

/** `reveal` is the path of keys to a field found by the search: panels on the way open, and the field itself is highlighted. */
type Props = { field: Field; value: unknown; onChange: (value: unknown) => void; label?: string; reveal?: string[] };

const input = "mt-1.5 block w-full rounded-xl border border-navy-800/25 bg-white px-4 py-3 text-lg text-ink focus:border-teal-500 focus:outline-none focus:ring-4 focus:ring-teal-400/25";
const help = "mt-1 text-sm leading-snug text-slate";
const iconButton = "grid size-11 place-items-center rounded-lg border border-navy-800/15 bg-white text-navy-800 hover:bg-foam disabled:opacity-35";

/** Draws the right editor for any field of the content model. */
export function FieldEditor({ field, value, onChange, label = field.label, reveal }: Props) {
  const id = useId();
  switch (field.kind) {
    case "text": {
      const textValue = value as string;
      const over = textValue.length > field.max;
      return (
        <div data-target={reveal && reveal.length === 0 ? "" : undefined} className="rounded-xl data-[target]:bg-amber-50 data-[target]:p-3 data-[target]:ring-4 data-[target]:ring-amber-300">
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor={id} className="text-lg font-bold text-navy-800">{label}</label>
            {textValue.length > field.max * 0.85 ? <span className={`shrink-0 text-sm tabular-nums ${over ? "font-bold text-red-700" : "text-slate"}`}>{over ? `ארוך מדי: ${textValue.length} מתוך ${field.max}` : `${textValue.length} מתוך ${field.max} תווים`}</span> : null}
          </div>
          {field.multiline
            ? <textarea id={id} value={textValue} rows={Math.min(10, Math.max(3, Math.ceil(textValue.length / 70)))} onChange={(event) => onChange(event.target.value)} className={input} />
            : <input id={id} type="text" value={textValue} dir={field.format === "plain" ? undefined : "ltr"} onChange={(event) => onChange(event.target.value)} className={`${input} ${field.format === "plain" ? "" : "text-right"}`} />}
          {field.help ? <p className={help}>{field.help}</p> : null}
        </div>
      );
    }
    case "toggle":
      return (
        <label className="flex items-center gap-3 font-semibold text-navy-800">
          <input type="checkbox" checked={value as boolean} onChange={(event) => onChange(event.target.checked)} className="size-5 accent-teal-600" />{label}
        </label>
      );
    case "select":
      return (
        <div>
          <label htmlFor={id} className="font-semibold text-navy-800">{label}</label>
          <select id={id} value={value as string} onChange={(event) => onChange(event.target.value)} className={input}>
            {field.options.map((option: { value: string; label: string }) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </div>
      );
    case "image":
      return <div data-target={reveal && reveal.length === 0 ? "" : undefined} className="rounded-xl data-[target]:bg-amber-50 data-[target]:p-3 data-[target]:ring-4 data-[target]:ring-amber-300"><ImageEditor label={label} help={field.help} value={value as ImageValue} onChange={onChange} /></div>;
    case "group": {
      const record = value as Record<string, unknown>;
      return (
        <div className="grid gap-5">
          {field.help ? <p className={help}>{field.help}</p> : null}
          {Object.entries(field.fields as Record<string, Field>).map(([key, child]) => {
            const onPath = reveal?.[0] === key;
            const editor = <FieldEditor field={child} value={record[key]} onChange={(next) => onChange({ ...record, [key]: next })} reveal={onPath ? reveal!.slice(1) : undefined} />;
            return child.kind === "group" || child.kind === "list"
              ? <Panel key={key} startOpen={onPath} title={child.label} count={child.kind === "list" ? (record[key] as unknown[]).length : undefined}>{editor}</Panel>
              : <div key={key}>{editor}</div>;
          })}
        </div>
      );
    }
    case "list": {
      const items = value as unknown[];
      const move = (from: number, to: number) => { const next = [...items]; next.splice(to, 0, next.splice(from, 1)[0]); onChange(next); };
      return (
        <div className="grid gap-3">
          {field.help ? <p className={help}>{field.help}</p> : null}
          {items.map((item, index) => {
            const simple = field.item.kind === "text";
            const controls = (
              <div className="flex shrink-0 items-center gap-1.5">
                <button type="button" className={iconButton} disabled={index === 0} onClick={() => move(index, index - 1)} aria-label={`העברת ${field.itemName} ${index + 1} למעלה`} title="הזזה למעלה"><ArrowUp className="size-5" aria-hidden="true" /></button>
                <button type="button" className={iconButton} disabled={index === items.length - 1} onClick={() => move(index, index + 1)} aria-label={`העברת ${field.itemName} ${index + 1} למטה`} title="הזזה למטה"><ArrowDown className="size-5" aria-hidden="true" /></button>
                <button type="button" className={`${iconButton} !text-red-700`} aria-label={`מחיקת ${field.itemName} ${index + 1}`} title="מחיקה"
                  onClick={() => { if (window.confirm(`למחוק את ${field.itemName} ${index + 1}?`)) onChange(items.filter((_, at) => at !== index)); }}><Trash2 className="size-5" aria-hidden="true" /></button>
              </div>
            );
            const update = (next: unknown) => onChange(items.map((current, at) => (at === index ? next : current)));
            if (simple) {
              return <div key={index} className="flex items-end gap-2"><div className="flex-1"><FieldEditor field={field.item} value={item} onChange={update} label={`${field.itemName} ${index + 1}`} reveal={reveal?.[0] === String(index) ? reveal.slice(1) : undefined} /></div>{controls}</div>;
            }
            return (
              <details key={index} open={reveal?.[0] === String(index) ? true : undefined} className="group rounded-2xl border border-navy-800/15 bg-white">
                <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
                  <ChevronDown className="size-5 shrink-0 text-teal-700 transition-transform group-open:rotate-180" aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate text-lg font-bold text-navy-800">{itemTitle(item) || `${field.itemName} ${index + 1}`}</span>
                  {controls}
                </summary>
                <div className="border-t border-navy-800/10 p-4"><FieldEditor field={field.item} value={item} onChange={update} reveal={reveal?.[0] === String(index) ? reveal.slice(1) : undefined} /></div>
              </details>
            );
          })}
          <button type="button" disabled={items.length >= field.max} onClick={() => onChange([...items, emptyValue(field.item)])}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border-2 border-dashed border-teal-600/50 px-4 text-lg font-bold text-teal-700 hover:bg-teal-100 disabled:opacity-40">
            <Plus className="size-5" aria-hidden="true" />הוספת {field.itemName}{items.length >= field.max ? ` (מותר עד ${field.max})` : ""}
          </button>
        </div>
      );
    }
  }
}

function itemTitle(item: unknown): string {
  if (!item || typeof item !== "object") return "";
  const record = item as Record<string, unknown>;
  const first = ["title", "name", "question", "heading"].map((key) => record[key]).find((entry) => typeof entry === "string" && entry);
  return typeof first === "string" ? first.slice(0, 60) : "";
}

function Panel({ title, count, startOpen, children }: { title: string; count?: number; startOpen?: boolean; children: React.ReactNode }) {
  return (
    <details open={startOpen ? true : undefined} className="group rounded-2xl border border-navy-800/15 bg-ice">
      <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3.5 [&::-webkit-details-marker]:hidden">
        <ChevronDown className="size-5 shrink-0 text-teal-700 transition-transform group-open:rotate-180" aria-hidden="true" />
        <span className="flex-1 text-lg font-bold text-navy-800">{title}</span>
        {count !== undefined ? <span className="rounded-full bg-navy-800 px-2.5 py-0.5 text-sm font-bold text-white">{count}</span> : null}
      </summary>
      <div className="border-t border-navy-800/10 p-4">{children}</div>
    </details>
  );
}

/** Shrinks a photo in the browser before upload: phones produce files far larger than a web page needs. */
async function compress(file: File): Promise<File> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 2400 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    // PNG is kept for logos, where transparency and sharp edges matter.
    const type = file.type === "image/png" ? "image/png" : "image/webp";
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.86));
    if (!blob || (scale === 1 && blob.size >= file.size)) return file;
    return new File([blob], file.name, { type: blob.type });
  } catch { return file; }
}

function ImageEditor({ label, help: hint, value, onChange }: { label: string; help?: string; value: ImageValue; onChange: (value: ImageValue) => void }) {
  const id = useId();
  const picker = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function upload(file: File | undefined) {
    if (!file) return;
    setBusy(true); setError("");
    try {
      const form = new FormData();
      form.append("file", await compress(file));
      const result = await uploadImageAction(form);
      if (result.ok) onChange({ ...value, src: result.url });
      else setError(result.message);
    } catch { setError("ההעלאה נכשלה. נסו שוב."); }
    setBusy(false);
    if (picker.current) picker.current.value = "";
  }

  return (
    <fieldset className="rounded-2xl border border-navy-800/15 bg-white p-4">
      <legend className="px-1 font-semibold text-navy-800">{label}</legend>
      <div className="flex flex-col gap-4 sm:flex-row">
        <div className="grid h-32 w-full shrink-0 place-items-center overflow-hidden rounded-xl bg-[repeating-conic-gradient(#e4f0f4_0_25%,#fff_0_50%)] bg-[length:16px_16px] sm:w-48">
          {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of any address, before it is published */}
          {value.src ? <img src={value.src} alt="" className="size-full object-contain" /> : <span className="text-sm text-slate">אין תמונה</span>}
        </div>
        <div className="grid flex-1 gap-3">
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={() => picker.current?.click()} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-navy-800 px-4 font-bold text-white hover:bg-navy-700 disabled:opacity-60">
              <ImagePlus className="size-5" aria-hidden="true" />{busy ? "מעלה…" : value.src ? "החלפת תמונה" : "העלאת תמונה"}
            </button>
            {value.src ? <button type="button" onClick={() => onChange({ ...value, src: "" })} className="min-h-10 rounded-xl border border-navy-800/20 px-4 font-semibold text-red-700 hover:bg-red-50">הסרה</button> : null}
            <input ref={picker} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} aria-label={`קובץ עבור ${label}`} onChange={(event) => upload(event.target.files?.[0])} />
          </div>
          {error ? <p role="alert" className="font-semibold text-red-700">{error}</p> : null}
          <div>
            <label htmlFor={id} className="text-sm font-semibold text-navy-800">תיאור התמונה (לנגישות ולגוגל)</label>
            <input id={id} type="text" value={value.alt} onChange={(event) => onChange({ ...value, alt: event.target.value })} placeholder="מה רואים בתמונה?" className={input} />
          </div>
          {hint ? <p className={help}>{hint}</p> : null}
        </div>
      </div>
    </fieldset>
  );
}
