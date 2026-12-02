// The one content validator (architecture-E4 §3; combinators moved from feat/e2-1-content-json `src/lib/content-schema.ts`).
// Pure functions, no dependencies, no runtime imports: runs in providers, Server Actions and `node --test` alike.
// Every check builds a new object from the allowed keys only; strings lose C0 and bidi controls before they are checked.
import type { ContentDoc, ContentKey } from "./types";

export type ContentIssue = { path: string; message: string };
export type ValidateResult<K extends ContentKey> = { ok: true; doc: ContentDoc<K> } | { ok: false; issues: ContentIssue[] };
/** `provider` gates `/uploads-dev/`; `storageBucket` (FIREBASE_STORAGE_BUCKET) allows that bucket's download URLs. */
export type ValidateOptions = { provider?: "default" | "local" | "firebase"; storageBucket?: string };

export const TITLE_MAX = 120;
export const TEXT_MAX = 1200;
export const URL_MAX = 2048;
export const ARRAY_MAX = 200;
/** The stored version per key (architecture-E6 §2.4): 2 = the windows as groups. A stored 1 is upgraded on read (repository). */
export const SCHEMA_VERSION = {
  settings: 1, home: 1, vacationCategories: 2, israelVacations: 2, cruiseCategories: 2, cruiseExtras: 1, places: 1,
  testimonials: 1, homePage: 1, vacationsPage: 1, cruisesPage: 1, contactPage: 1,
} as const satisfies Record<ContentKey, 1 | 2>;
/** E6 U-B §2.3: measured in tests/content-groups.test.mjs; see there for the numbers. */
export const DOC_MAX_BYTES = 256 * 1024;
/** E6 U-B §2.1: groups per window, entries per group, sources per entry. */
export const GROUPS_MAX = 20;
export const ENTRIES_MAX = 40;
export const SOURCES_MAX = 5;
export const SUMMARY_MAX = 300;
export const HERO_CARDS_MAX = 8;
export const SERVICES_MAX = 12;
export const BENEFITS_MAX = 6;
/** Mirror `ContentIcon` and `contactTypes` (@/content/shared): no runtime imports here; content-groups.test.mjs compares. */
export const ICONS = ["plane", "bed", "car", "bus", "ticket", "snow", "globe", "ship", "gem", "award"] as const;
export const CONTACT_TYPES = ["חופשה בחו״ל", "קרוז", "קרוז מאורגן", "קרוז כשר", "קרוז בשילוב טיול קיים"] as const;
export const ID = /^[a-z0-9-]{1,60}$/;
export const IMAGE_SRC = /^\/images\/[a-z0-9/_-]+\.(webp|png)$/;
export const DEV_UPLOAD_SRC = /^\/uploads-dev\/[a-f0-9]{12}\.(webp|png)$/;
/** A hero video uploaded with the local provider (development only). */
export const DEV_VIDEO_SRC = /^\/uploads-dev\/[a-f0-9]{12}\.(mp4|webm)$/;
export const WHATSAPP = /^972\d{8,9}$/;
export const PHONE_DISPLAY = /^\+?[0-9][0-9 ()-]{6,18}$/;
export const SEO_TITLE_MAX = 70;
export const SEO_DESCRIPTION_MAX = 170;
/** The `content` token of Google's `<meta name="google-site-verification">` (PR-2 U-N). */
export const GOOGLE_VERIFICATION = /^[A-Za-z0-9_-]{20,100}$/;
export const HERO_IMAGES_MAX = 8;
/** Trusted repo logos only (not uploads): the cruise line marks ship as SVG. */
export const LOGO_SVG_SRC = /^\/images\/cruise-lines\/[a-z0-9_-]+\.svg$/;
/** An internal link: one leading `/`, no `//`, no backslash, no spaces. */
const INTERNAL_HREF = /^\/(?![/\\])[^\s\\]*$/;
const BUCKET = /^[a-z0-9][a-z0-9._-]{1,220}[a-z0-9]$/;
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;
// C0 controls, DEL and the bidi embedding/override/isolate controls (WA-03): they could hide or reorder text.
// E4-D7: the LRM/RLM marks (U+200E/U+200F) stay; they fix the order of Latin names inside Hebrew.
const CONTROLS = /[\u0000-\u001F\u007F‪-‮⁦-⁩]/g;

type Issues = ContentIssue[];
type Check = (value: unknown, path: string, issues: Issues) => unknown;
const INVALID = Symbol("invalid");

const fail = (issues: Issues, path: string, message: string) => {
  issues.push({ path: path || "(שורש)", message });
  return INVALID;
};
const join = (path: string, key: string) => (path ? `${path}.${key}` : key);

function str(min: number, max: number, pattern?: RegExp, patternMessage = "התבנית אינה תקינה"): Check {
  return (value, path, issues) => {
    if (typeof value !== "string") return fail(issues, path, "צריך להיות טקסט");
    const clean = value.replace(CONTROLS, "");
    if (clean.trim().length < min) return fail(issues, path, "שדה חובה");
    if (clean.length > max) return fail(issues, path, `ארוך מדי (עד ${max} תווים)`);
    if (pattern && !pattern.test(clean)) return fail(issues, path, patternMessage);
    return clean;
  };
}
const title = str(1, TITLE_MAX);
const text = str(1, TEXT_MAX);
/** The home hero title (design-lead ruling (c)): a title with at most one line break; each line trimmed and non-empty. */
const heroTitle: Check = (value, path, issues) => {
  if (typeof value !== "string") return fail(issues, path, "צריך להיות טקסט");
  const lines = value.replace(/\r\n?/g, "\n").split("\n");
  if (lines.length > 2) return fail(issues, path, "אפשר שבירת שורה אחת בלבד");
  const clean = lines.map((line) => title(line, path, issues));
  if (clean.includes(INVALID)) return INVALID;
  const joined = (clean as string[]).map((line) => line.trim()).join("\n");
  return joined.length > TITLE_MAX ? fail(issues, path, `ארוך מדי (עד ${TITLE_MAX} תווים)`) : joined;
};
const id = str(1, 60, ID, "מזהה: אותיות אנגליות קטנות, ספרות ומקף בלבד (עד 60)");

const url: Check = (value, path, issues) => {
  const clean = str(1, URL_MAX)(value, path, issues);
  if (clean === INVALID) return INVALID;
  let parsed: URL;
  try {
    parsed = new URL(clean as string);
  } catch {
    return fail(issues, path, "כתובת לא תקינה");
  }
  if (parsed.protocol !== "https:") return fail(issues, path, "הכתובת חייבת להתחיל ב-https://");
  if (parsed.username || parsed.password || !parsed.hostname) return fail(issues, path, "כתובת לא תקינה");
  return clean;
};

/** A link target: https (as `url`) or an internal path. */
const href: Check = (value, path, issues) => {
  if (typeof value === "string" && value.startsWith("/")) return str(1, URL_MAX, INTERNAL_HREF, "נתיב פנימי לא תקין")(value, path, issues);
  return url(value, path, issues);
};

// shortcut: the Storage download URL format is not verified for 2026 (architecture-E4 §12); E4-07 confirms it against the emulator.
const storagePrefix = (bucket: string) => `https://firebasestorage.googleapis.com/v0/b/${bucket}/o/`;
const STORAGE_OBJECT = /^[A-Za-z0-9%._-]{1,200}\.(webp|png)(\?alt=media(&token=[a-f0-9-]{36})?)?$/;

const imageSrc = (options: ValidateOptions): Check => (value, path, issues) => {
  const src = str(1, 600)(value, path, issues);
  if (src === INVALID) return INVALID;
  const s = src as string;
  if (IMAGE_SRC.test(s) && !s.includes("//")) return s;
  if (options.provider === "local" && DEV_UPLOAD_SRC.test(s)) return s;
  const bucket = options.storageBucket;
  if (bucket && BUCKET.test(bucket) && s.startsWith(storagePrefix(bucket)) && STORAGE_OBJECT.test(s.slice(storagePrefix(bucket).length))) return s;
  return fail(issues, path, "נתיב תמונה לא מורשה: /images/…, ‏webp או png");
};

/** The hero video file: an upload of the local provider, or an object of this bucket's `content-video/` (lib/video/store.ts). */
const VIDEO_OBJECT = /^content-video%2F[a-f0-9]{12}\.(mp4|webm)\?alt=media$/;
const videoSrc = (options: ValidateOptions): Check => (value, path, issues) => {
  const src = str(1, 600)(value, path, issues);
  if (src === INVALID) return INVALID;
  const s = src as string;
  if (options.provider === "local" && DEV_VIDEO_SRC.test(s)) return s;
  const bucket = options.storageBucket;
  if (bucket && BUCKET.test(bucket) && s.startsWith(storagePrefix(bucket)) && VIDEO_OBJECT.test(s.slice(storagePrefix(bucket).length))) return s;
  return fail(issues, path, "קובץ וידאו לא מורשה");
};

/** architecture-E2 v1.2 §8 (4): drop spaces, `-`, `(`, `)` and `+`; a leading 0 becomes 972. */
export function normalizeWhatsapp(input: string): string {
  const digits = input.replace(/[\s\-()+]/g, "");
  return digits.startsWith("0") ? `972${digits.slice(1)}` : digits;
}

const whatsapp: Check = (value, path, issues) => {
  if (typeof value !== "string") return fail(issues, path, "צריך להיות טקסט");
  return str(1, 20, WHATSAPP, "מספר וואטסאפ: 05X-XXX-XXXX או 972 ואחריו 8–9 ספרות")(normalizeWhatsapp(value), path, issues);
};

const int = (min: number, max: number): Check => (value, path, issues) =>
  Number.isInteger(value) && (value as number) >= min && (value as number) <= max ? value : fail(issues, path, `מספר שלם בין ${min} ל-${max}`);
const bool: Check = (value, path, issues) => (typeof value === "boolean" ? value : fail(issues, path, "צריך להיות כן/לא"));
const oneOf = (allowed: readonly unknown[], message: string): Check => (value, path, issues) => (allowed.includes(value) ? value : fail(issues, path, message));
const nullable = (check: Check): Check => (value, path, issues) => (value === null ? null : check(value, path, issues));
const isoDate: Check = (value, path, issues) =>
  typeof value === "string" && ISO.test(value) && !Number.isNaN(Date.parse(value)) ? value : fail(issues, path, "תאריך ISO בפורמט UTC");

/** A closed object: unknown keys (including `__proto__` and `constructor`) are rejected; the result is a new object. */
function obj(required: Record<string, Check>, optional: Record<string, Check> = {}): Check {
  return (value, path, issues) => {
    if (!value || typeof value !== "object" || Array.isArray(value)) return fail(issues, path, "צריך להיות אובייקט");
    const source = value as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    let ok = true;
    for (const key of Object.keys(source)) {
      if (!Object.hasOwn(required, key) && !Object.hasOwn(optional, key)) ok = fail(issues, join(path, key), "שדה לא מוכר") !== INVALID && ok;
    }
    for (const [key, check] of Object.entries(required)) {
      if (!Object.hasOwn(source, key)) { ok = false; fail(issues, join(path, key), "שדה חובה"); continue; }
      const result = check(source[key], join(path, key), issues);
      if (result === INVALID) ok = false; else out[key] = result;
    }
    for (const [key, check] of Object.entries(optional)) {
      if (!Object.hasOwn(source, key)) continue;
      const result = check(source[key], join(path, key), issues);
      if (result === INVALID) ok = false; else out[key] = result;
    }
    return ok ? out : INVALID;
  };
}

/** An array of `min`..ARRAY_MAX items with unique `id`s. */
function arr(item: Check, min: number, emptyMessage = "צריך לפחות פריט אחד", max = ARRAY_MAX): Check {
  return (value, path, issues) => {
    if (!Array.isArray(value)) return fail(issues, path, "צריך להיות רשימה");
    if (value.length < min) return fail(issues, path, emptyMessage);
    if (value.length > max) return fail(issues, path, `יותר מדי פריטים (עד ${max})`);
    const out: unknown[] = [];
    const seen = new Set<unknown>();
    let ok = true;
    value.forEach((entry, index) => {
      const result = item(entry, `${path}[${index}]`, issues);
      if (result === INVALID) { ok = false; return; }
      const key = (result as { id?: unknown }).id;
      if (key !== undefined && seen.has(key)) { ok = false; fail(issues, `${path}[${index}].id`, `המזהה "${String(key)}" כבר קיים`); }
      seen.add(key);
      out.push(result);
    });
    return ok ? out : INVALID;
  };
}

/** A managed list item: stable `id`, `order` and `visible` (E4-01b). */
const listItem = (required: Record<string, Check>, optional: Record<string, Check> = {}): Check =>
  obj({ id, order: int(0, 9999), visible: bool, ...required }, optional);
const textList = arr(text, 1, "צריך לפחות פסקה אחת");

/** A grid needs at least one visible item (architecture-E4 §3). */
const visibleGrid = (list: Check): Check => (value, path, issues) => {
  const result = list(value, path, issues);
  if (result === INVALID) return INVALID;
  return (result as { visible: boolean }[]).some((entry) => entry.visible) ? result : fail(issues, path, "צריך לפחות פריט גלוי אחד");
};

/** The item's dialog id is `<prefix>-<item id>`: the tile opens its own dialog. */
const ownDialog = (item: Check, prefix: (entry: Record<string, unknown>) => string): Check => (value, path, issues) => {
  const result = item(value, path, issues);
  if (result === INVALID) return INVALID;
  const entry = result as { id: string; dialog: { id: string } } & Record<string, unknown>;
  const expected = `${prefix(entry)}-${entry.id}`;
  return entry.dialog.id === expected ? result : fail(issues, join(path, "dialog.id"), `מזהה החלון צריך להיות ${expected}`);
};

/** E6 U-B §2.1 across the whole window: entry ids unique in the window (DialogItems finds an item by key), at least
 *  one visible entry, and a heading on every group unless only one group is visible. */
const windowGroups = (dialog: Check): Check => (value, path, issues) => {
  const result = dialog(value, path, issues);
  if (result === INVALID) return INVALID;
  const groups = (result as { groups: { title: string; visible: boolean; entries: { id: string; visible: boolean }[] }[] }).groups;
  const at = (g: number) => `${join(path, "groups")}[${g}]`;
  const seen = new Set<string>();
  const before = issues.length;
  groups.forEach((group, g) => group.entries.forEach((entry, e) => {
    if (seen.has(entry.id)) fail(issues, `${at(g)}.entries[${e}].id`, `המזהה "${entry.id}" כבר קיים בחלון`);
    seen.add(entry.id);
  }));
  const shown = groups.filter((group) => group.visible);
  if (!shown.some((group) => group.entries.some((entry) => entry.visible))) fail(issues, join(path, "groups"), "צריך לפחות פריט גלוי אחד בחלון");
  if (shown.length > 1) groups.forEach((group, g) => { if (!group.title.trim()) fail(issues, `${at(g)}.title`, "לכל קבוצה צריך שם"); });
  return issues.length === before ? result : INVALID;
};

function collections(options: ValidateOptions): Record<ContentKey, Check> {
  const credit = obj({ author: title, license: str(0, TITLE_MAX) }, { licenseUrl: url, sourceUrl: url });
  const imageFields = { src: imageSrc(options), alt: str(0, TEXT_MAX), width: int(1, 4000), height: int(1, 4000) };
  // `decorative`: the editor's "תמונה דקורטיבית" choice (see missingAlt); optional, so stored docs stay valid.
  const imageOptional = { credit, decorative: bool };
  const image = obj(imageFields, imageOptional);
  const logoSrc: Check = (value, path, issues) =>
    typeof value === "string" && LOGO_SVG_SRC.test(value) ? value : imageSrc(options)(value, path, issues);
  const logo = obj({ ...imageFields, src: logoSrc }, { decorative: bool });
  const dialogId = str(1, 80, /^(vacation|country|cruise|region)-[a-z0-9-]{1,60}$/, "מזהה חלון לא תקין");
  // E6 U-B §2.1: a window holds groups -> entries; `ctaTopic` per entry replaces the dialog `request` (E6-D5).
  const entryFields = { titleHe: title, summary: str(1, SUMMARY_MAX) };
  const entryOptional = { titleEn: title, more: obj({ text }, { sources: arr(obj({ label: title, href: url }), 0, "", SOURCES_MAX) }), ctaTopic: title };
  const entry = listItem({ ...entryFields, image }, entryOptional);
  // Israel entries may have no photo yet: the site shows its in-code placeholder.
  const israelEntry = listItem(entryFields, { ...entryOptional, image });
  const shipCard = listItem({ name: title, company: title, description: text, image }, { line: title, officialUrl: url });
  const group = (item: Check) => listItem({ title: str(0, TITLE_MAX), entries: arr(item, 0, "", ENTRIES_MAX) });
  const vacationDialogOf = (item: Check) => windowGroups(obj(
    { id: dialogId, title, intro: text, groups: arr(group(item), 1, "צריך לפחות קבוצה אחת בחלון", GROUPS_MAX) },
    { noteTitle: title, note: text, extra: text },
  ));
  const vacationDialog = vacationDialogOf(entry);
  // 2026-12: a window may be text only (organized and kosher cruises name no ship): no ships and an empty `seasons`
  // are valid, and the site then shows the opening text and the contact line alone.
  const cruiseDialog = obj({ id: dialogId, intro: text, seasons: str(0, TEXT_MAX), ships: arr(shipCard, 0) });
  const placeDialog = obj({ id: dialogId, title, text, image });
  const category = (dialog: Check) => listItem({ title, dialog }, { text, image });
  const place = listItem({ kind: oneOf(["chip", "region", "inspiration"], "סוג לא מוכר"), label: title, dialog: placeDialog }, { text, image });
  const seo = obj({ title: str(1, SEO_TITLE_MAX), description: str(1, SEO_DESCRIPTION_MAX) });
  return {
    settings: obj(
      {
        whatsapp,
        phoneDisplay: str(1, 20, PHONE_DISPLAY, "טלפון להצגה: ספרות, רווחים, מקפים וסוגריים בלבד"),
        whatsappGreeting: str(1, 300),
        footerText: title,
        seo: obj(
          { home: seo, vacations: seo, cruises: seo, contact: seo },
          { googleVerification: str(20, 100, GOOGLE_VERIFICATION, "קוד אימות של Google: אותיות באנגלית, ספרות, מקף וקו תחתון (20–100 תווים)") },
        ),
      },
      { social: obj({}, { facebook: url, instagram: url, tiktok: url, youtube: url }) },
    ),
    home: obj({
      hero: obj({
        title: heroTitle,
        subtitle: title,
        images: visibleGrid(arr(listItem(imageFields, imageOptional), 1, "צריך לפחות תמונה אחת", HERO_IMAGES_MAX)),
      }),
      about: obj({ title, paragraphs: textList }),
      why: obj({ title, text, points: arr(title, 0) }),
      faq: arr(listItem({ question: title, answer: text }), 0),
    }),
    vacationCategories: visibleGrid(arr(ownDialog(category(vacationDialog), () => "vacation"), 1)),
    israelVacations: arr(ownDialog(category(vacationDialogOf(israelEntry)), () => "vacation-israel"), 0),
    cruiseCategories: visibleGrid(arr(ownDialog(category(cruiseDialog), () => "cruise"), 1)),
    cruiseExtras: obj({
      routes: arr(listItem({ title, text, image, topic: title }), 0),
      tips: arr(listItem({ title, text }), 0),
      companies: arr(listItem({ name: title, url }, { logo, description: text }), 0),
      alreadyAbroad: obj({ text, cities: arr(listItem({ name: title }), 0) }),
      futureCruises: arr(listItem({ title, text, link: obj({ label: title, href }) }), 0),
    }),
    places: arr(ownDialog(place, (entry) => (entry.kind === "chip" ? "country" : "region")), 0),
    testimonials: arr(listItem({ name: title, destination: title, text }), 0),
    ...pages(image, options),
  };
}

/** E6 U-B §2.2: the four page keys of U-A (pages-model.ts). Links stay in code; text, topics and images are managed. */
function pages(image: Check, options: ValidateOptions): Record<"homePage" | "vacationsPage" | "cruisesPage" | "contactPage", Check> {
  const icon = oneOf(ICONS, "אייקון לא מוכר");
  const type = oneOf(CONTACT_TYPES, "סוג פנייה לא מוכר");
  const heading = obj({ title }, { intro: text });
  const cta = obj({ title, action: title });
  const visibleList = (item: Check, max = ARRAY_MAX) => visibleGrid(arr(item, 1, "צריך לפחות פריט אחד", max));
  const hero = obj({ title, intro: text, image, cards: visibleList(listItem({ name: title, image }), HERO_CARDS_MAX), action: title });
  // Cruises hero video (2026-12). Optional, so a stored document stays valid; `media` absent = the image.
  // A draft may be incomplete: the poster and the description are required on publish only (missingHeroVideo).
  const video = obj(
    { file: videoSrc(options), type: oneOf(["mp4", "webm"], "סוג וידאו לא מוכר"), width: int(1, 4000), height: int(1, 4000) },
    { poster: image, description: str(0, SUMMARY_MAX) },
  );
  const videoHero = obj(
    { title, intro: text, image, cards: visibleList(listItem({ name: title, image }), HERO_CARDS_MAX), action: title },
    { media: oneOf(["image", "video"], "סוג הפתיחה: תמונה או וידאו"), video },
  );
  const feature = obj({ title, action: title, image });
  const headings = (keys: string[]) => obj(Object.fromEntries(keys.map((key) => [key, heading])));
  return {
    homePage: obj({
      features: obj({ vacay: feature, cruises: feature }),
      services: visibleList(listItem({ icon, label: title, type, topic: title }), SERVICES_MAX),
      explore: obj({ title, tiles: visibleList(listItem({ title, type, topic: title }, { text, image })) }, { intro: text }),
      aboutImage: image,
      whyAction: title,
      faqTitle: title,
      benefits: visibleList(listItem({ icon, text }), BENEFITS_MAX),
    }, {
      // Client update 2026-12-02. Optional, so a document stored before it stays valid.
      tripServices: obj({ title, tiles: visibleList(listItem({ title, type, topic: title }, { text, image, dialogTitle: title, dialogText: text })) }, { intro: text }),
    }),
    vacationsPage: obj({ hero, headings: headings(["categories", "israel", "regions", "inspiration", "testimonials"]), dialogNotice: text, cta }),
    cruisesPage: obj({
      hero: videoHero,
      headings: headings(["styles", "routes", "alreadyAbroad", "future", "companies", "tips"]),
      seasonsTitle: title,
      cruiseHelp: text,
      cta,
    }),
    contactPage: obj({
      hero: obj({ title, intro: text, image, cardImage: image }),
      form: obj({ title, intro: text, submit: title }),
      aside: obj({ title, items: visibleList(listItem({ text })), action: title, message: str(1, 300) }),
      quick: obj({ title, topics: visibleList(listItem({ label: title })) }, { intro: text }),
    }),
  };
}

/**
 * PR-2 U-N, the alt rule, checked on publish only (drafts may be incomplete). An image is an object with a string `src`.
 * - informative: `alt` has non-blank text;
 * - decorative: `alt` is exactly "" and `decorative` is not false. `decorative: true` is the editor's checkbox; a stored
 *   `alt: ""` without the flag (the defaults, older docs) counts as decorative, so no existing doc becomes invalid.
 * Blocked: `alt` missing, whitespace-only, or "" with `decorative: false` (a new upload starts that way, ImageField).
 */
export function missingAlt(data: unknown, path = ""): ContentIssue[] {
  if (!data || typeof data !== "object") return [];
  if (Array.isArray(data)) return data.flatMap((item, index) => missingAlt(item, `${path}[${index}]`));
  const node = data as Record<string, unknown>;
  const hasAlt = (typeof node.alt === "string" && node.alt.trim() !== "") || (node.alt === "" && node.decorative !== false);
  const own = typeof node.src === "string" && !hasAlt ? [{ path: join(path, "alt"), message: `חסר טקסט חלופי לתמונה: ${path || "(שורש)"}` }] : [];
  return [...own, ...Object.entries(node).flatMap(([key, value]) => missingAlt(value, join(path, key)))];
}

/**
 * Cruises hero video, checked on publish only (as missingAlt): when the opening is set to video, it needs the file,
 * a poster photo (shown until the video loads, and instead of it with reduced motion) and a short description.
 */
export function missingHeroVideo(data: unknown): ContentIssue[] {
  const hero = data && typeof data === "object" ? (data as { hero?: unknown }).hero : null;
  if (!hero || typeof hero !== "object" || (hero as { media?: unknown }).media !== "video") return [];
  const video = (hero as { video?: { poster?: unknown; description?: unknown } }).video;
  if (!video) return [{ path: "hero.video.file", message: "נבחרה פתיחה עם וידאו, אבל עוד לא הועלה קובץ וידאו" }];
  return [
    ...(video.poster ? [] : [{ path: "hero.video.poster", message: "חסרה תמונת פוסטר לווידאו" }]),
    ...(typeof video.description === "string" && video.description.trim() ? [] : [{ path: "hero.video.description", message: "חסר תיאור קצר של הווידאו" }]),
  ];
}

/** The single entry point: every read from an external provider and every write goes through it. */
export function validateDoc<K extends ContentKey>(key: K, value: unknown, options: ValidateOptions = {}): ValidateResult<K> {
  const issues: Issues = [];
  const all = collections(options);
  if (!Object.hasOwn(all, key)) return { ok: false, issues: [{ path: "key", message: "אוסף לא מוכר" }] };
  let size: number;
  try {
    size = new TextEncoder().encode(JSON.stringify(value) ?? "").length;
  } catch {
    return { ok: false, issues: [{ path: "(שורש)", message: "המסמך אינו JSON תקין" }] };
  }
  if (size > DOC_MAX_BYTES) return { ok: false, issues: [{ path: "(שורש)", message: `המסמך גדול מדי (עד ${DOC_MAX_BYTES / 1024}KB)` }] };
  const snapshot = nullable(obj({ data: all[key], updatedAt: isoDate }));
  const doc = obj({
    // E6 U-B: the data is always checked against the current shape. A 1 tag on current-shape data (the admin's client
    // check, model.ts) is accepted and the result carries the current version; a stored v1 shape is upgraded in readDoc.
    schemaVersion: oneOf([1, SCHEMA_VERSION[key]], `גרסת הסכמה חייבת להיות ${SCHEMA_VERSION[key]}`),
    key: oneOf([key], `המפתח צריך להיות ${key}`),
    version: int(0, Number.MAX_SAFE_INTEGER),
    published: snapshot,
    draft: snapshot,
  });
  const result = doc(value, "", issues);
  return result === INVALID || issues.length ? { ok: false, issues } : { ok: true, doc: { ...(result as ContentDoc<K>), schemaVersion: SCHEMA_VERSION[key] } };
}
