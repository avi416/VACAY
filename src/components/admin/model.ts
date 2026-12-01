// Pure helpers of the admin screen (moved from feat/e2-3-admin-ui `model.ts`, E4 list convention added). No React, no DOM.
import { type ContentIssue, type ValidateOptions, validateDoc } from "@/lib/content/schema";
import type { ContentKey, ContentMap } from "@/lib/content/types";

export type Key = string | number;
export type Path = Key[];

/** The validator's path format: `items[2].image.alt`. */
export function issuePath(path: Path): string {
  return path.reduce<string>((out, key) => (typeof key === "number" ? `${out}[${key}]` : out ? `${out}.${key}` : key), "");
}

export function getAt(value: unknown, path: Path): unknown {
  return path.reduce<unknown>((node, key) => (node && typeof node === "object" ? (node as Record<Key, unknown>)[key] : undefined), value);
}

/** A new value with `path` set; `undefined` removes the key. */
export function setAt(value: unknown, path: Path, next: unknown): unknown {
  if (!path.length) return next;
  const [key, ...rest] = path;
  const child = setAt(getAt(value, [key]), rest, next);
  if (Array.isArray(value)) return value.map((item, index) => (index === key ? child : item));
  const copy: Record<string, unknown> = { ...(value as Record<string, unknown> | undefined) };
  if (child === undefined) delete copy[key]; else copy[key] = child;
  return copy;
}

/** Moves one item; a managed list (items with `order`) gets `order` = its new index, so the site shows the same order. */
export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return [...list];
  const copy = [...list];
  const [item] = copy.splice(from, 1);
  copy.splice(to, 0, item);
  return renumber(copy);
}

export function renumber<T>(list: readonly T[]): T[] {
  return list.map((item, order) => (item && typeof item === "object" && "order" in item ? { ...item, order } : item));
}

/** Managed lists sorted by `order` once on load, so the array order is what the site shows. */
export function sortManaged<T>(value: T): T {
  if (Array.isArray(value)) {
    const items = value.map(sortManaged);
    const managed = items.every((item) => item && typeof item === "object" && typeof (item as { order?: unknown }).order === "number");
    return (managed ? [...items].sort((a, b) => a.order - b.order) : items) as T;
  }
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, sortManaged(v)])) as T;
  return value;
}

/** A new item id that matches the validator's `^[a-z0-9-]{1,60}$`. */
export const newId = (prefix: string): string => `${prefix}-${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;

/** Client-side check with the same validator and options (provider, bucket) the server runs; paths are relative to the collection. */
export function checkKey<K extends ContentKey>(key: K, data: ContentMap[K], options: ValidateOptions = { provider: "local" }): ContentIssue[] {
  const doc = { schemaVersion: 1, key, version: 0, published: null, draft: { data, updatedAt: new Date().toISOString() } };
  const result = validateDoc(key, doc, options);
  if (result.ok) return [];
  return result.issues.map((issue) => ({ ...issue, path: issue.path.replace(/^draft\.data\.?/, "") }));
}

/** The uploads of this visit that `saved` (a collection just saved as a draft) refers to: they are no longer safe to delete. */
export const savedUploads = (uploads: Iterable<string>, saved: unknown): string[] => {
  const text = JSON.stringify(saved) ?? "";
  return [...uploads].filter((src) => text.includes(JSON.stringify(src)));
};

/** A deep copy where every object with an `id` (at any depth) gets a new id; the old id is the prefix, kept short.
 *  An owned window (`dialog.id` = `<prefix>-<old id>`) gets `<prefix>-<new id>`. */
export function cloneWithNewIds<T>(value: T, make: (prefix: string) => string = newId): T {
  if (Array.isArray(value)) return value.map((item) => cloneWithNewIds(item, make)) as T;
  if (!value || typeof value !== "object") return value;
  const copy: Record<string, unknown> = Object.fromEntries(Object.entries(value).map(([key, child]) => [key, cloneWithNewIds(child, make)]));
  if (typeof copy.id === "string") copy.id = make(copy.id.slice(0, 40).replace(/-+$/, "") || "item");
  // E6 review H1: a tile's own window is `<prefix>-<tile id>` (schema ownDialog), so it follows the tile's new id.
  const { id, dialog } = value as { id?: unknown; dialog?: { id?: unknown } };
  if (typeof id === "string" && typeof dialog?.id === "string" && dialog.id.endsWith(`-${id}`) && copy.dialog && typeof copy.dialog === "object") {
    copy.dialog = { ...copy.dialog, id: `${dialog.id.slice(0, -id.length)}${copy.id}` };
  }
  return copy as T;
}

/** Moves `groups[from][field][index]` to the end of `groups[to][field]` (E6 §3.2); both lists renumbered, input untouched. */
export function moveBetween<G>(groups: readonly G[], field: keyof G, from: number, index: number, to: number): G[] {
  const source = groups[from]?.[field] as unknown[] | undefined;
  if (from === to || !groups[to] || !Array.isArray(source) || index < 0 || index >= source.length) return [...groups];
  const item = source[index];
  return groups.map((group, i) => {
    if (i === from) return { ...group, [field]: renumber(source.filter((_, j) => j !== index)) };
    if (i === to) return { ...group, [field]: renumber([...((group[field] as unknown[] | undefined) ?? []), item]) };
    return group;
  });
}

export const same =(a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
