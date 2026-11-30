/**
 * Field definitions for all editable site content.
 * One definition drives three things: the TypeScript type, validation, and the admin editor.
 */

export type TextFormat = "plain" | "href" | "phone" | "email" | "digits" | "slug";

export type TextField = { kind: "text"; label: string; max: number; multiline: boolean; format: TextFormat; help?: string };
export type ImageField = { kind: "image"; label: string; help?: string };
export type SelectField<V extends string = string> = { kind: "select"; label: string; options: readonly { value: V; label: string }[]; help?: string };
export type ToggleField = { kind: "toggle"; label: string; help?: string };
export type GroupField<S extends Record<string, Field> = Record<string, Field>> = { kind: "group"; label: string; fields: S; help?: string };
export type ListField<I extends Field = Field> = { kind: "list"; label: string; item: I; itemName: string; max: number; help?: string };
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- recursive field tree
export type Field = TextField | ImageField | SelectField<any> | ToggleField | GroupField<any> | ListField<any>;

export type ImageValue = { src: string; alt: string };

export type Infer<F> =
  F extends TextField ? string
  : F extends ImageField ? ImageValue
  : F extends SelectField<infer V> ? V
  : F extends ToggleField ? boolean
  : F extends GroupField<infer S> ? { [K in keyof S]: Infer<S[K]> }
  : F extends ListField<infer I> ? Infer<I>[]
  : never;

type TextOptions = { max?: number; help?: string; format?: TextFormat };

export const text = (label: string, options: TextOptions = {}): TextField =>
  ({ kind: "text", label, max: options.max ?? 160, multiline: false, format: options.format ?? "plain", help: options.help });
export const longText = (label: string, options: TextOptions = {}): TextField =>
  ({ kind: "text", label, max: options.max ?? 1200, multiline: true, format: "plain", help: options.help });
export const link = (label: string, help?: string): TextField =>
  ({ kind: "text", label, max: 500, multiline: false, format: "href", help });
export const image = (label: string, help?: string): ImageField => ({ kind: "image", label, help });
export const toggle = (label: string, help?: string): ToggleField => ({ kind: "toggle", label, help });
export const select = <const V extends string>(label: string, options: readonly { value: V; label: string }[], help?: string): SelectField<V> =>
  ({ kind: "select", label, options, help });
export const group = <S extends Record<string, Field>>(label: string, fields: S, help?: string): GroupField<S> =>
  ({ kind: "group", label, fields, help });
export const list = <I extends Field>(label: string, itemName: string, item: I, options: { max?: number; help?: string } = {}): ListField<I> =>
  ({ kind: "list", label, item, itemName, max: options.max ?? 24, help: options.help });

/** An empty value of the right shape, used for new list items and missing fields. */
export function emptyValue(field: Field): unknown {
  switch (field.kind) {
    case "text": return "";
    case "image": return { src: "", alt: "" };
    case "select": return field.options[0]?.value ?? "";
    case "toggle": return false;
    case "list": return [];
    case "group": return Object.fromEntries(Object.entries(field.fields as Record<string, Field>).map(([key, child]) => [key, emptyValue(child)]));
  }
}

/**
 * Coerce stored data into the current shape. Unknown keys are dropped and wrong types replaced,
 * so content saved by an older version of the site can never break a page.
 * A group key missing from storage takes its value from `fallback` (the built-in content).
 */
export function normalize(field: Field, value: unknown, fallback?: unknown): unknown {
  switch (field.kind) {
    case "text":
      return typeof value === "string" ? value : typeof fallback === "string" ? fallback : "";
    case "toggle":
      return typeof value === "boolean" ? value : typeof fallback === "boolean" ? fallback : false;
    case "select": {
      const allowed = field.options.map((option) => option.value as string);
      if (typeof value === "string" && allowed.includes(value)) return value;
      return typeof fallback === "string" && allowed.includes(fallback) ? fallback : allowed[0] ?? "";
    }
    case "image": {
      const source = isRecord(value) ? value : isRecord(fallback) ? fallback : {};
      return { src: typeof source.src === "string" ? source.src : "", alt: typeof source.alt === "string" ? source.alt : "" };
    }
    case "list": {
      const source = Array.isArray(value) ? value : Array.isArray(fallback) ? fallback : [];
      return source.slice(0, field.max).map((item) => normalize(field.item, item));
    }
    case "group": {
      const source = isRecord(value) ? value : undefined;
      const base = isRecord(fallback) ? fallback : undefined;
      return Object.fromEntries(Object.entries(field.fields as Record<string, Field>).map(([key, child]) =>
        [key, normalize(child, source?.[key], source && key in source ? undefined : base?.[key])]));
    }
  }
}

export type Issue = { path: string; message: string };

const SAFE_IMAGE = /^(?:\/(?!\/)|https:\/\/)[^\s"'<>\\]+$/;
const PHONE = /^[0-9+\-\s()]{6,25}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isSafeHref(value: string): boolean {
  if (/[\s"'<>\\]/.test(value.replace(/ /g, ""))) return false;
  if (/^\/(?!\/)/.test(value) || /^#[\w-]*$/.test(value)) return true;
  if (/^tel:\+?[0-9-]{6,20}$/.test(value) || /^mailto:[^\s@]+@[^\s@]+$/.test(value)) return true;
  try { const url = new URL(value); return url.protocol === "https:" && !url.username && !url.password; } catch { return false; }
}

/** Publication checks. Returns human-readable problems in Hebrew, with the path of labels to the field. */
export function validate(field: Field, value: unknown, path: string[] = []): Issue[] {
  const where = () => path.join(" › ");
  switch (field.kind) {
    case "text": {
      const textValue = value as string;
      const issues: Issue[] = [];
      if (textValue.length > field.max) issues.push({ path: where(), message: `הטקסט ארוך מדי (${textValue.length} תווים, מותר עד ${field.max})` });
      if (textValue) {
        if (field.format === "href" && !isSafeHref(textValue)) issues.push({ path: where(), message: "נדרש קישור שמתחיל ב־https:// או נתיב פנימי שמתחיל ב־/" });
        if (field.format === "phone" && !PHONE.test(textValue)) issues.push({ path: where(), message: "מספר הטלפון אינו תקין" });
        if (field.format === "digits" && !/^[0-9]{1,32}$/.test(textValue)) issues.push({ path: where(), message: "נדרשות ספרות בלבד" });
        if (field.format === "slug" && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(textValue)) issues.push({ path: where(), message: "מותרות רק אותיות קטנות באנגלית, ספרות ומקף. למשל: greek-islands" });
        if (field.format === "email" && !EMAIL.test(textValue)) issues.push({ path: where(), message: "כתובת האימייל אינה תקינה" });
      }
      return issues;
    }
    case "image": {
      const img = value as ImageValue;
      const issues: Issue[] = [];
      if (img.src && !SAFE_IMAGE.test(img.src)) issues.push({ path: where(), message: "כתובת התמונה אינה תקינה" });
      if (img.src && !img.alt.trim()) issues.push({ path: where(), message: "חסר תיאור תמונה (נדרש לנגישות)" });
      if (img.alt.length > 200) issues.push({ path: where(), message: "תיאור התמונה ארוך מדי" });
      return issues;
    }
    case "select": case "toggle": return [];
    case "list": {
      const items = value as unknown[];
      const issues = items.flatMap((item, index) => validate(field.item, item, [...path, `${field.itemName} ${index + 1}`]));
      if (items.length > field.max) issues.push({ path: where(), message: `מותר עד ${field.max} פריטים` });
      return issues;
    }
    case "group":
      return Object.entries(field.fields as Record<string, Field>).flatMap(([key, child]) =>
        validate(child, (value as Record<string, unknown>)[key], [...path, child.label]));
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
