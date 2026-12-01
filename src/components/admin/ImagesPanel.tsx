"use client";
// The photo library: every photo the content uses, grouped by page part, with replace and the Hebrew description in place.
import type { ContentKey } from "@/lib/content/types";
import { ImageField } from "./ImageField";
import { useEditor } from "./Fields";
import { issuePath, type Path } from "./model";
import { Row } from "./Row";

const GROUPS: [ContentKey, string][] = [
  ["home", "עמוד הבית"],
  ["vacationCategories", "סוגי חופשות"],
  ["israelVacations", "חופשות בארץ"],
  ["places", "יעדים, אזורים והשראה"],
  ["cruiseCategories", "סגנונות קרוז"],
  ["cruiseExtras", "קרוזים: מסלולים וחברות"],
  ["homePage", "עמוד הבית: חלקים נוספים"],
  ["vacationsPage", "עמוד החופשות: חלקים נוספים"],
  ["cruisesPage", "עמוד הקרוזים: חלקים נוספים"],
  ["contactPage", "צור קשר"],
];
export const NAME_KEYS =["titleHe", "title", "label", "name", "question"];

const isImage = (value: unknown): value is { src: string } =>
  !!value && typeof value === "object" && typeof (value as { src?: unknown }).src === "string" && typeof (value as { width?: unknown }).width === "number";

/** Every image path under `value`, with the nearest readable name on the way down. */
export function findImages(value: unknown, path: Path, name = ""): { path: Path; name: string }[] {
  if (isImage(value)) return (value as { src: string }).src ? [{ path, name }] : [];
  if (Array.isArray(value)) return value.flatMap((item, index) => findImages(item, [...path, index], name));
  if (!value || typeof value !== "object") return [];
  const record = value as Record<string, unknown>;
  const own = NAME_KEYS.map((key) => record[key]).find((v): v is string => typeof v === "string" && v.length > 0);
  return Object.entries(record).flatMap(([key, child]) => findImages(child, [...path, key], own ?? name));
}

export function ImagesPanel() {
  const { data } = useEditor();
  return (
    <>
      <p className="text-body text-muted">כל התמונות שמופיעות באתר. אפשר להחליף תמונה או לעדכן את התיאור שלה. הוספת תמונה חדשה נעשית ליד הפריט עצמו.</p>
      {GROUPS.map(([key, title]) => {
        const found = findImages(data[key], [key]);
        return (
          <Row key={key} title={`${title} (${found.length})`}>
            <ul className="grid gap-s md:grid-cols-2">
              {found.map(({ path, name }, index) => (
                <li key={issuePath(path)}><ImageField path={path} label={name || `תמונה ${index + 1}`} /></li>
              ))}
            </ul>
          </Row>
        );
      })}
    </>
  );
}
