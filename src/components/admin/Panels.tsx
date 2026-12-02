"use client";
// The fields of each category on the screen. Plain Hebrew labels only (owner rule E4-10: no technical terms).
// The "chip" places (top destinations) are not shown on the site, so they have no editor (E4-13a); the data stays.
// Ids of new items are made here, never typed by the client; a window's id follows its item (`ownDialog` in schema.ts).
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { ENTRIES_MAX, GROUPS_MAX, SOURCES_MAX } from "@/lib/content/schema";
import type { PlaceKind } from "@/lib/content/types";
import { cn } from "@/lib/styles";
import { Drill, useDrill } from "./Drill";
import { ImageField } from "./ImageField";
import { ListEditor } from "./ListEditor";
import { Row } from "./Row";
import { FieldError, fieldClass, smallButton, TextField, TextListField, useEditor, useFieldIssues } from "./Fields";
import { getAt, issuePath, moveBetween, newId, type Path } from "./model";

type Item = Record<string, unknown>;
const str = (value: unknown) => (typeof value === "string" ? value : "");
const listed = (id: string) => ({ id, order: 0, visible: true });

function Group({ title, children }: { title: string; children: ReactNode }) {
  return <Row title={title}>{children}</Row>;
}

function WindowFields({ children }: { children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-s rounded-media border border-edge/40 p-s">
      <legend className="px-3xs text-body font-bold text-mist">החלון שנפתח בלחיצה</legend>
      {children}
    </fieldset>
  );
}

// E6 U-G (architecture-E6 §3.1-3.3): a window's groups are edited inline; "עריכת הפריטים ›" drills into one group's items.
export const newEntry = (): Item => ({ ...listed(newId("entry")), titleHe: "", summary: "" });
export const newGroup = (): Item => ({ ...listed(newId("group")), title: "", entries: [] });
/** A new vacation tile with its own window: one untitled group, no dialog-level `request` (E6-D5). */
export function newVacationTile(prefix: "trip" | "il"): Item {
  const id = newId(prefix);
  return { ...listed(id), title: "", dialog: { id: `${prefix === "il" ? "vacation-israel" : "vacation"}-${id}`, title: "", intro: "", groups: [newGroup()] } };
}
export const newShip = (): Item => ({ ...listed(newId("ship")), name: "", company: "", description: "", image: { src: "", alt: "", width: 1, height: 1 } });

/** "עוד על החוויה": clearing the text with no sources drops `more`, so an empty optional part never fails the check. */
function MoreField({ path }: { path: Path }) {
  const id = useId();
  const { data, set } = useEditor();
  const more = getAt(data, path) as { text?: string; sources?: unknown[] } | undefined;
  const messages = useFieldIssues([...path, "text"]);
  return (
    <div className="flex flex-col gap-3xs">
      <label htmlFor={id} className="text-body font-bold text-mist">עוד על החוויה (לא חובה)</label>
      <textarea
        id={id} name={issuePath([...path, "text"])} rows={4} value={more?.text ?? ""} className={cn(fieldClass, "min-h-28")}
        aria-invalid={messages.length ? true : undefined} aria-describedby={messages.length ? `${id}-error` : undefined}
        onChange={(event) => set(path, event.target.value || more?.sources?.length ? { ...more, text: event.target.value } : undefined)}
      />
      <FieldError id={`${id}-error`} messages={messages} />
    </div>
  );
}

type EntryProps = { path: Path; photoOptional?: boolean; groups: string[]; group: number; onMove: (to: number) => void };

function EntryFields({ path, photoOptional, groups, group, onMove }: EntryProps) {
  const moveId = useId();
  return (
    <>
      <TextField path={[...path, "titleHe"]} label="שם" />
      <TextField path={[...path, "titleEn"]} label="שם באנגלית" ltr optional />
      <TextField path={[...path, "summary"]} label="תיאור קצר" multiline />
      <ImageField path={[...path, "image"]} label="תמונה" optional={photoOptional} />
      <MoreField path={[...path, "more"]} />
      <ListEditor
        path={[...path, "more", "sources"]} heading="מקורות" noun="מקור" addLabel="הוספת מקור" max={SOURCES_MAX}
        title={(item) => str(item.label)}
        make={() => ({ label: "", href: "" })}
        fields={(p) => (
          <>
            <TextField path={[...p, "label"]} label="שם האתר" />
            <TextField path={[...p, "href"]} label="קישור" type="url" ltr hint="מתחיל ב-https://" />
          </>
        )}
      />
      <TextField path={[...path, "ctaTopic"]} label="הנושא בהודעת הוואטסאפ" optional hint="אם ריק, נשלח שם היעד." />
      {groups.length > 1 && (
        <div className="flex flex-col gap-3xs">
          <label htmlFor={moveId} className="text-body font-bold text-mist">הקבוצה</label>
          <p id={`${moveId}-hint`} className="text-small text-muted">בחירת קבוצה אחרת מעבירה את הפריט לסוף הקבוצה שנבחרה.</p>
          <select id={moveId} value={group} className={fieldClass} aria-describedby={`${moveId}-hint`} onChange={(event) => onMove(Number(event.target.value))}>
            {groups.map((name, index) => <option key={index} value={index}>{name}</option>)}
          </select>
        </div>
      )}
    </>
  );
}

/** One drill level: the items of `groups[group]`, read by path on every render (the Drill contract). */
function EntriesLevel({ groupsPath, group, photoOptional }: { groupsPath: Path; group: number; photoOptional?: boolean }) {
  const { data, set } = useEditor();
  const groups = (getAt(data, groupsPath) as Item[] | undefined) ?? [];
  const [moved, setMoved] = useState<{ text: string } | null>(null);
  const status = useRef<HTMLParagraphElement>(null);
  useEffect(() => { if (moved) status.current?.focus(); }, [moved]);
  if (!groups[group]) return <p className="text-body text-muted">הקבוצה הזאת כבר לא קיימת.</p>;
  const names = groups.map((item, index) => str(item.title) || `קבוצה ${index + 1}`);
  function moveTo(index: number, to: number) {
    const entry = (groups[group].entries as Item[])[index];
    set(groupsPath, moveBetween(groups, "entries", group, index, to));
    setMoved({ text: `"${str(entry?.titleHe) || "הפריט"}" עבר לסוף הקבוצה "${names[to]}".` });
  }
  return (
    <>
      <p ref={status} tabIndex={-1} role="status" className="text-body font-bold text-mist">{moved?.text}</p>
      <ListEditor
        path={[...groupsPath, group, "entries"]} heading="הפריטים בקבוצה" noun="פריט" addLabel="הוספת פריט" max={ENTRIES_MAX}
        title={(item) => str(item.titleHe)}
        make={newEntry}
        fields={(p) => <EntryFields path={p} photoOptional={photoOptional} groups={names} group={group} onMove={(to) => moveTo(Number(p[p.length - 1]), to)} />}
      />
    </>
  );
}

function GroupsList({ path, photoOptional }: { path: Path; photoOptional?: boolean }) {
  const drill = useDrill();
  const { data } = useEditor();
  const groupsPath = [...path, "groups"];
  const tile = str(getAt(data, [...path.slice(0, -1), "title"]));
  return (
    <ListEditor
      path={groupsPath} heading="הקבוצות בחלון" noun="קבוצה" addLabel="הוספת קבוצה" min={1} max={GROUPS_MAX}
      title={(item) => str(item.title)}
      make={newGroup}
      fields={(p, item) => {
        const label = `${tile || "החלון"}: ${str(item.title) || "הפריטים"}`;
        const count = Array.isArray(item.entries) ? item.entries.length : 0;
        return (
          <>
            <TextField path={[...p, "title"]} label="שם הקבוצה" hint="אפשר להשאיר ריק רק כשיש בחלון קבוצה אחת שמוצגת באתר." />
            <button
              type="button" className={cn(smallButton, "self-start")} data-hover-grow="false" data-path={issuePath([...p, "entries"])}
              onClick={(event) => drill.open(label, () => <EntriesLevel groupsPath={groupsPath} group={Number(p[p.length - 1])} photoOptional={photoOptional} />, event.currentTarget)}
            >
              עריכת הפריטים ({count}) ›<span className="sr-only">: {label}</span>
            </button>
          </>
        );
      }}
    />
  );
}

function VacationWindow({ path, photoOptional }: { path: Path; photoOptional?: boolean }) {
  return (
    <WindowFields>
      <TextField path={[...path, "title"]} label="כותרת החלון" />
      <TextField path={[...path, "intro"]} label="פתיחה" multiline />
      <TextField path={[...path, "extra"]} label="שורה נוספת" multiline optional />
      <TextField path={[...path, "noteTitle"]} label="כותרת להערה" optional />
      <TextField path={[...path, "note"]} label="הערה" multiline optional />
      <GroupsList path={path} photoOptional={photoOptional} />
    </WindowFields>
  );
}

/** The tile photo of Israel vacations, regions and inspiration (§3.3): optional, the site keeps its fixed photo. */
function TileImage({ path }: { path: Path }) {
  return (
    <>
      <ImageField path={[...path, "image"]} label="תמונת הכרטיס" optional />
      <p className="text-small text-muted">אם אין תמונה, מוצגת התמונה הקבועה.</p>
    </>
  );
}

/** A row whose content drills down: the Drill levels own their h3 sections, so the row is not a section itself. */
function DrillGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Row title={title} bare>
      <Drill label={title} quietRoot>{children}</Drill>
    </Row>
  );
}

function TileFields({ path }: { path: Path }) {
  return (
    <>
      <TextField path={[...path, "title"]} label="כותרת" />
      <TextField path={[...path, "text"]} label="שורת הסבר" optional />
    </>
  );
}

export function HomePanel() {
  return (
    <>
      <Group title="הפתיחה בראש העמוד">
        <TextField path={["home", "hero", "title"]} label="כותרת ראשית" multiline hint="אפשר לחלק את הכותרת לשתי שורות: מעבר שורה אחד בלבד." />
        <TextField path={["home", "hero", "subtitle"]} label="משפט מתחת לכותרת" />
        <ListEditor
          path={["home", "hero", "images"]} heading="תמונות מתחלפות" noun="תמונה" addLabel="הוספת תמונה" minVisible={1} min={1} max={8}
          title={(item) => str(item.alt)}
          make={() => ({ ...listed(newId("slide")), src: "", alt: "", width: 1, height: 1 })}
          fields={(p) => <ImageField path={p} label="התמונה" />}
        />
      </Group>
      <Group title="מי אנחנו">
        <TextField path={["home", "about", "title"]} label="כותרת" />
        <TextListField path={["home", "about", "paragraphs"]} label="פסקאות" noun="פסקה" multiline />
      </Group>
      <Group title="למה לבחור בנו">
        <TextField path={["home", "why", "title"]} label="כותרת" />
        <TextField path={["home", "why", "text"]} label="טקסט" multiline />
        <TextListField path={["home", "why", "points"]} label="נקודות" noun="נקודה" />
      </Group>
      <Group title="שאלות נפוצות">
        <ListEditor
          path={["home", "faq"]} heading="השאלות" noun="שאלה" addLabel="הוספת שאלה"
          title={(item) => str(item.question)}
          make={() => ({ ...listed(newId("faq")), question: "", answer: "" })}
          fields={(p) => (
            <>
              <TextField path={[...p, "question"]} label="שאלה" />
              <TextField path={[...p, "answer"]} label="תשובה" multiline />
            </>
          )}
        />
      </Group>
    </>
  );
}

const PLACE_LISTS: { kind: PlaceKind; heading: string; noun: string; add: string; prefix: string }[] = [
  { kind: "region", heading: "אזורים", noun: "אזור", add: "הוספת אזור", prefix: "region" },
  { kind: "inspiration", heading: "השראה", noun: "רעיון", add: "הוספת רעיון", prefix: "region" },
];

export function VacationsPanel() {
  return (
    <>
      <DrillGroup title="סוגי חופשות">
        <ListEditor
          path={["vacationCategories"]} heading="סוגי החופשות" noun="סוג חופשה" addLabel="הוספת סוג חופשה" minVisible={1} min={1}
          title={(item) => str(item.title)}
          make={() => newVacationTile("trip")}
          fields={(p) => (
            <>
              <TileFields path={p} />
              <ImageField path={[...p, "image"]} label="תמונת הכרטיס" optional />
              <VacationWindow path={[...p, "dialog"]} />
            </>
          )}
        />
      </DrillGroup>
      <DrillGroup title="חופשות בארץ">
        <ListEditor
          path={["israelVacations"]} heading="היעדים בארץ" noun="יעד" addLabel="הוספת יעד"
          title={(item) => str(item.title)}
          make={() => newVacationTile("il")}
          fields={(p) => (
            <>
              <TileFields path={p} />
              <TileImage path={p} />
              <VacationWindow path={[...p, "dialog"]} photoOptional />
            </>
          )}
        />
      </DrillGroup>
      {PLACE_LISTS.map(({ kind, heading, noun, add, prefix }) => (
        <Group key={kind} title={heading}>
          <ListEditor
            path={["places"]} where={(item: Item) => item.kind === kind} heading={`${heading}: הרשימה`} noun={noun} addLabel={add}
            title={(item) => str(item.label)}
            make={() => { const id = newId("place"); return { ...listed(id), kind, label: "", dialog: { id: `${prefix}-${id}`, title: "", text: "", image: { src: "", alt: "", width: 1, height: 1 } } }; }}
            fields={(p) => (
              <>
                <TextField path={[...p, "label"]} label="שם" />
                {kind === "region" && <TextField path={[...p, "text"]} label="שורת הסבר" optional />}
                <TileImage path={p} />
                <WindowFields>
                  <TextField path={[...p, "dialog", "title"]} label="כותרת החלון" />
                  <TextField path={[...p, "dialog", "text"]} label="טקסט" multiline />
                  <ImageField path={[...p, "dialog", "image"]} label="תמונה" />
                </WindowFields>
              </>
            )}
          />
        </Group>
      ))}
      <Group title="המלצות של לקוחות">
        <ListEditor
          path={["testimonials"]} heading="ההמלצות" noun="המלצה" addLabel="הוספת המלצה"
          note={<p className="text-body text-muted">רק המלצות אמיתיות, באישור הלקוחות. כשאין המלצות, החלק לא מוצג באתר.</p>}
          title={(item) => str(item.name)}
          make={() => ({ ...listed(newId("review")), name: "", destination: "", text: "" })}
          fields={(p) => (
            <>
              <TextField path={[...p, "name"]} label="שם פרטי" />
              <TextField path={[...p, "destination"]} label="יעד" />
              <TextField path={[...p, "text"]} label="מה כתבו" multiline />
            </>
          )}
        />
      </Group>
    </>
  );
}

export function CruisesPanel() {
  const extras = ["cruiseExtras"];
  return (
    <>
      <Group title="סגנונות קרוז">
        <ListEditor
          path={["cruiseCategories"]} heading="הסגנונות" noun="סגנון" addLabel="הוספת סגנון" minVisible={1} min={1}
          title={(item) => str(item.title)}
          make={() => { const id = newId("style"); return { ...listed(id), title: "", dialog: { id: `cruise-${id}`, intro: "", seasons: "", ships: [] } }; }}
          fields={(p) => (
            <>
              <TileFields path={p} />
              <ImageField path={[...p, "image"]} label="תמונת הכרטיס" optional />
              <WindowFields>
                <TextField path={[...p, "dialog", "intro"]} label="פתיחה" multiline />
                <TextField path={[...p, "dialog", "seasons"]} label="יעדים, עונות ונמלי יציאה" multiline />
                <ListEditor
                  path={[...p, "dialog", "ships"]} level={4} heading="אוניות בחלון" noun="אונייה" addLabel="הוספת אונייה" min={1} minVisible={1}
                  title={(item) => str(item.name)}
                  make={newShip}
                  fields={(s) => (
                    <>
                      <TextField path={[...s, "name"]} label="שם האונייה" />
                      <TextField path={[...s, "company"]} label="חברת השייט" />
                      <TextField path={[...s, "description"]} label="תיאור" multiline />
                      <TextField path={[...s, "officialUrl"]} label="קישור לאתר חברת השייט" type="url" ltr optional />
                      <ImageField path={[...s, "image"]} label="תמונה" />
                    </>
                  )}
                />
              </WindowFields>
            </>
          )}
        />
      </Group>
      <Group title="מסלולים">
        <ListEditor
          path={[...extras, "routes"]} heading="המסלולים" noun="מסלול" addLabel="הוספת מסלול"
          title={(item) => str(item.title)}
          make={() => ({ ...listed(newId("route")), title: "", text: "", topic: "", image: { src: "", alt: "", width: 1, height: 1 } })}
          fields={(p) => (
            <>
              <TextField path={[...p, "title"]} label="כותרת" />
              <TextField path={[...p, "text"]} label="טקסט" multiline />
              <TextField path={[...p, "topic"]} label="נושא הפנייה" hint="כשלקוח לוחץ על המסלול, טופס יצירת הקשר נפתח כשהנושא הזה כבר כתוב בו." />
              <ImageField path={[...p, "image"]} label="תמונה" />
            </>
          )}
        />
      </Group>
      <Group title="טיפים">
        <ListEditor
          path={[...extras, "tips"]} heading="הטיפים" noun="טיפ" addLabel="הוספת טיפ"
          title={(item) => str(item.title)}
          make={() => ({ ...listed(newId("tip")), title: "", text: "" })}
          fields={(p) => (
            <>
              <TextField path={[...p, "title"]} label="כותרת" />
              <TextField path={[...p, "text"]} label="טקסט" multiline />
            </>
          )}
        />
      </Group>
      <Group title="חברות שייט">
        <ListEditor
          path={[...extras, "companies"]} heading="החברות" noun="חברה" addLabel="הוספת חברה"
          title={(item) => str(item.name)}
          make={() => ({ ...listed(newId("line")), name: "", url: "" })}
          fields={(p) => (
            <>
              <TextField path={[...p, "name"]} label="שם החברה" />
              <TextField path={[...p, "url"]} label="קישור לאתר החברה" type="url" ltr hint="מתחיל ב-https://" />
              <ImageField path={[...p, "logo"]} label="לוגו" optional />
              <TextField path={[...p, "description"]} label="תיאור" multiline optional hint="טקסט קצר שמופיע מתחת ללוגו, בתוך הכרטיס של החברה." />
            </>
          )}
        />
      </Group>
      <Group title="כבר מטיילים">
        <TextField path={[...extras, "alreadyAbroad", "text"]} label="טקסט" multiline />
        <ListEditor
          path={[...extras, "alreadyAbroad", "cities"]} heading="ערי יציאה" noun="עיר" addLabel="הוספת עיר"
          title={(item) => str(item.name)}
          make={() => ({ ...listed(newId("city")), name: "" })}
          fields={(p) => <TextField path={[...p, "name"]} label="שם העיר" />}
        />
      </Group>
      <Group title="הפלגות עתידיות">
        <ListEditor
          path={[...extras, "futureCruises"]} heading="ההפלגות" noun="הפלגה" addLabel="הוספת הפלגה"
          title={(item) => str(item.title)}
          make={() => ({ ...listed(newId("future")), title: "", text: "", link: { label: "", href: "" } })}
          fields={(p) => (
            <>
              <TextField path={[...p, "title"]} label="כותרת" />
              <TextField path={[...p, "text"]} label="טקסט" multiline />
              <TextField path={[...p, "link", "label"]} label="טקסט הכפתור" />
              <TextField path={[...p, "link", "href"]} label="לאן הכפתור מוביל" ltr hint="כתובת שמתחילה ב-https:// או עמוד באתר, למשל /contact" />
            </>
          )}
        />
      </Group>
    </>
  );
}

const SEO_PAGES = [["home", "עמוד הבית"], ["vacations", "חופשות"], ["cruises", "קרוזים"], ["contact", "צור קשר"]] as const;
const SOCIAL = [["facebook", "פייסבוק"], ["instagram", "אינסטגרם"], ["tiktok", "טיקטוק"], ["youtube", "יוטיוב"]] as const;

export function BusinessPanel() {
  return (
    <>
      <Group title="טלפון ו-WhatsApp">
        <TextField path={["settings", "phoneDisplay"]} label="מספר הטלפון כפי שמוצג באתר" type="tel" ltr />
        <TextField path={["settings", "whatsapp"]} label="מספר ה-WhatsApp" type="tel" ltr hint="למשל 050-123-4567" />
        <TextField path={["settings", "whatsappGreeting"]} label="ברכת הפתיחה בהודעת WhatsApp" multiline />
      </Group>
      <Group title="רשתות חברתיות">
        {SOCIAL.map(([key, label]) => <TextField key={key} path={["settings", "social", key]} label={`קישור ל${label}`} type="url" ltr optional />)}
      </Group>
      <Group title="תחתית העמוד">
        <TextField path={["settings", "footerText"]} label="הטקסט בתחתית העמוד" />
      </Group>
      <Group title="איך האתר מופיע בגוגל">
        <p className="text-body text-muted">הכותרת והתיאור שמופיעים בתוצאות החיפוש. כותרת עד 70 תווים, תיאור עד 170.</p>
        {SEO_PAGES.map(([key, label]) => (
          <fieldset key={key} className="flex flex-col gap-s rounded-media border border-edge/40 p-s">
            <legend className="px-3xs text-body font-bold text-mist">{label}</legend>
            <TextField path={["settings", "seo", key, "title"]} label="כותרת בתוצאות החיפוש" />
            <TextField path={["settings", "seo", key, "description"]} label="תיאור בתוצאות החיפוש" multiline />
          </fieldset>
        ))}
        <TextField
          path={["settings", "seo", "googleVerification"]} label="קוד האימות של גוגל" ltr optional
          hint="בכלי של גוגל לבעלי אתרים (סרץ' קונסול): הגדרות ← אימות בעלות ← תג מטא. מעתיקים רק את הקוד הארוך שבין המירכאות האחרונות בתג, בלי שאר התגית."
        />
      </Group>
    </>
  );
}
