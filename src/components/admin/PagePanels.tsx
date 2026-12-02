"use client";
// E6 U-H (architecture-E6 §2.2, §3.4, §3.5): the editors of the page content keys homePage / vacationsPage / cruisesPage /
// contactPage, mounted beside the category panels. Links stay in code (§2.2): the owner edits text, topics and photos.
// Each group links to its public anchor ("איפה זה באתר"), which shows what is already published.
import type { ReactNode } from "react";
import { ICONS } from "@/lib/content/schema";
import { contactTypes } from "@/content/shared";
import { ImageField } from "./ImageField";
import { HeroMediaField } from "./VideoField";
import { ListEditor } from "./ListEditor";
import { Row } from "./Row";
import { SelectField, TextField } from "./Fields";
import { newId, type Path } from "./model";

type Item = Record<string, unknown>;
const str = (value: unknown) => (typeof value === "string" ? value : "");
const listed = (prefix: string) => ({ id: newId(prefix), order: 0, visible: true });

const ICON_LABELS: Record<(typeof ICONS)[number], string> = {
  plane: "מטוס", bed: "מיטה", car: "רכב", bus: "אוטובוס", ticket: "כרטיס", snow: "שלג", globe: "גלובוס", ship: "אונייה", gem: "יהלום", award: "פרס",
};
const iconOptions = ICONS.map((value) => ({ value, label: ICON_LABELS[value] }));
const typeOptions = contactTypes.map((value) => ({ value, label: value }));

/** Opens the public page in a new tab; `where` is a path with an optional #anchor. */
function WhereLink({ where, name }: { where: string; name: string }) {
  return (
    <p className="text-small text-muted">
      {/* A new tab of the public site: a plain <a> (next/link adds nothing across tabs). */}
      <a href={where} target="_blank" rel="noopener noreferrer" className="font-bold text-mist underline hover:text-teal">
        איפה זה באתר<span className="sr-only">: {name} (נפתח בלשונית חדשה)</span>
      </a>{" "}
      · מציג את מה שכבר פורסם.
    </p>
  );
}

/** A row that opens on click (P-D7), like the Group in Panels.tsx, with its "איפה זה באתר" link first. */
function Group({ title, where, children }: { title: string; where: string; children: ReactNode }) {
  return (
    <Row title={title}>
      <WhereLink where={where} name={title} />
      {children}
    </Row>
  );
}

function Box({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-s rounded-media border border-edge/40 p-s">
      <legend className="px-3xs text-body font-bold text-mist">{legend}</legend>
      {children}
    </fieldset>
  );
}

function HeadingFields({ path, intro = true }: { path: Path; intro?: boolean }) {
  return (
    <>
      <TextField path={[...path, "title"]} label="כותרת" />
      {intro && <TextField path={[...path, "intro"]} label="שורת פתיחה" multiline optional />}
    </>
  );
}

/** Contact type + topic: the site builds the link to the contact form from them. */
function TopicFields({ path }: { path: Path }) {
  return (
    <>
      <SelectField path={[...path, "type"]} label="סוג הפנייה" options={typeOptions} />
      <TextField path={[...path, "topic"]} label="נושא הפנייה" hint="כשלקוח לוחץ, טופס יצירת הקשר נפתח כשהנושא הזה כבר כתוב בו." />
    </>
  );
}

/** `video`: the opening may show a looping video instead of the photo (the cruises page). */
function HeroFields({ path, where, cardNoun, video }: { path: Path; where: string; cardNoun: string; video?: boolean }) {
  return (
    <Group title="הפתיחה בראש העמוד" where={where}>
      <TextField path={[...path, "title"]} label="כותרת ראשית" />
      <TextField path={[...path, "intro"]} label="משפט פתיחה" multiline />
      <TextField path={[...path, "action"]} label="טקסט הכפתור" />
      <ImageField path={[...path, "image"]} label="תמונת הרקע" />
      {video && <HeroMediaField path={path} />}
      <ListEditor
        path={[...path, "cards"]} heading="הכרטיסים המתחלפים" noun={cardNoun} addLabel={`הוספת ${cardNoun}`} minVisible={1} min={1} max={8}
        title={(item) => str(item.name)}
        make={() => ({ ...listed("card"), name: "", image: { src: "", alt: "", width: 1, height: 1 } })}
        fields={(p) => (
          <>
            <TextField path={[...p, "name"]} label="שם" />
            <ImageField path={[...p, "image"]} label="תמונה" />
          </>
        )}
      />
    </Group>
  );
}

function CtaFields({ path, where }: { path: Path; where: string }) {
  return (
    <Group title="הפס שבסוף העמוד" where={where}>
      <TextField path={[...path, "title"]} label="כותרת" />
      <TextField path={[...path, "action"]} label="טקסט הכפתור" />
    </Group>
  );
}

function HeadingsGroup({ path, page, rows }: { path: Path; page: string; rows: readonly (readonly [string, string, string])[] }) {
  return (
    <Group title="כותרות החלקים" where={page}>
      {rows.map(([key, legend, anchor]) => (
        <Box key={key} legend={legend}>
          <WhereLink where={`${page}#${anchor}`} name={legend} />
          <HeadingFields path={[...path, key]} />
        </Box>
      ))}
    </Group>
  );
}

const HOME: Path = ["homePage"];

export function HomePagePanel() {
  return (
    <>
      <Group title="שני הכרטיסים בפתיחה" where="/#hero-title">
        {([["vacay", "כרטיס החופשות"], ["cruises", "כרטיס הקרוזים"]] as const).map(([key, legend]) => (
          <Box key={key} legend={legend}>
            <TextField path={[...HOME, "features", key, "title"]} label="כותרת" />
            <TextField path={[...HOME, "features", key, "action"]} label="טקסט הכפתור" />
            <ImageField path={[...HOME, "features", key, "image"]} label="תמונה" />
          </Box>
        ))}
      </Group>
      <Group title="פס השירותים" where="/#services">
        <ListEditor
          path={[...HOME, "services"]} heading="השירותים" noun="שירות" addLabel="הוספת שירות" minVisible={1} min={1} max={12}
          title={(item) => str(item.label)}
          make={() => ({ ...listed("service"), icon: "plane", label: "", type: contactTypes[0], topic: "" })}
          fields={(p) => (
            <>
              <TextField path={[...p, "label"]} label="שם השירות" />
              <SelectField path={[...p, "icon"]} label="סמל" options={iconOptions} />
              <TopicFields path={p} />
            </>
          )}
        />
      </Group>
      <Group title="אריחי ההשראה" where="/#explore-title">
        <HeadingFields path={[...HOME, "explore"]} />
        <ListEditor
          path={[...HOME, "explore", "tiles"]} heading="האריחים" noun="אריח" addLabel="הוספת אריח" minVisible={1} min={1}
          title={(item) => str(item.title)}
          make={() => ({ ...listed("tile"), title: "", type: contactTypes[0], topic: "" })}
          fields={(p) => (
            <>
              <TextField path={[...p, "title"]} label="כותרת" />
              <TextField path={[...p, "text"]} label="שורת הסבר" optional />
              <TopicFields path={p} />
              <ImageField path={[...p, "image"]} label="תמונה" optional />
            </>
          )}
        />
      </Group>
      <Group title="כל מה שצריך לחופשה" where="/#trip-services-title">
        <HeadingFields path={[...HOME, "tripServices"]} />
        <ListEditor
          path={[...HOME, "tripServices", "tiles"]} heading="אריחי השירותים" noun="אריח" addLabel="הוספת אריח" minVisible={1} min={1}
          title={(item) => str(item.title)}
          make={() => ({ ...listed("trip"), title: "", type: contactTypes[0], topic: "" })}
          fields={(p) => (
            <>
              <TextField path={[...p, "title"]} label="כותרת" />
              <TextField path={[...p, "text"]} label="שורת הסבר" optional />
              <TopicFields path={p} />
              <ImageField path={[...p, "image"]} label="תמונה" optional />
              <TextField
                path={[...p, "dialogTitle"]} label="כותרת בחלון" optional
                hint="כשיש גם כותרת וגם טקסט, לחיצה על האריח פותחת חלון איתם ועם הכפתור 'בקשו הצעה מותאמת'. כשהם ריקים, האריח מוביל ישר לטופס."
              />
              <TextField path={[...p, "dialogText"]} label="טקסט בחלון" multiline optional />
            </>
          )}
        />
      </Group>
      <Group title="תמונת 'מי אנחנו'" where="/#about">
        <ImageField path={[...HOME, "aboutImage"]} label="התמונה ליד הטקסט" />
      </Group>
      <Group title="'למה לבחור בנו' ושאלות נפוצות" where="/#faq-title">
        <TextField path={[...HOME, "whyAction"]} label="טקסט הכפתור ב'למה לבחור בנו'" />
        <TextField path={[...HOME, "faqTitle"]} label="כותרת השאלות הנפוצות" />
      </Group>
      <Group title="היתרונות מעל תחתית העמוד" where="/">
        <ListEditor
          path={[...HOME, "benefits"]} heading="היתרונות" noun="יתרון" addLabel="הוספת יתרון" minVisible={1} min={1} max={6}
          title={(item) => str(item.text)}
          make={() => ({ ...listed("benefit"), icon: "award", text: "" })}
          fields={(p) => (
            <>
              <TextField path={[...p, "text"]} label="טקסט" />
              <SelectField path={[...p, "icon"]} label="סמל" options={iconOptions} />
            </>
          )}
        />
      </Group>
    </>
  );
}

const VACATIONS: Path = ["vacationsPage"];
const VACATION_HEADINGS = [
  ["categories", "סוגי חופשות", "categories-title"],
  ["israel", "חופשות בארץ", "israel-title"],
  ["regions", "אזורים", "regions-title"],
  ["inspiration", "השראה", "inspiration-title"],
  ["testimonials", "המלצות", "testimonials-title"],
] as const;

export function VacationsPagePanel() {
  return (
    <>
      <HeroFields path={[...VACATIONS, "hero"]} where="/vacations" cardNoun="יעד" />
      <HeadingsGroup path={[...VACATIONS, "headings"]} page="/vacations" rows={VACATION_HEADINGS} />
      <Group title="הערה בחלונות החופשה" where="/vacations#categories-title">
        <TextField path={[...VACATIONS, "dialogNotice"]} label="ההערה" multiline />
      </Group>
      <CtaFields path={[...VACATIONS, "cta"]} where="/vacations#cta-title" />
    </>
  );
}

const CRUISES: Path = ["cruisesPage"];
const CRUISE_HEADINGS = [
  ["styles", "סגנונות קרוז", "styles-title"],
  ["routes", "מסלולים", "routes-title"],
  ["alreadyAbroad", "כבר מטיילים", "abroad-title"],
  ["future", "הפלגות עתידיות", "future-title"],
  ["companies", "חברות שייט", "companies-title"],
  ["tips", "טיפים", "tips-title"],
] as const;

export function CruisesPagePanel() {
  return (
    <>
      <HeroFields path={[...CRUISES, "hero"]} where="/cruises" cardNoun="אונייה" video />
      <HeadingsGroup path={[...CRUISES, "headings"]} page="/cruises" rows={CRUISE_HEADINGS} />
      <Group title="טקסטים בחלונות הקרוז" where="/cruises#styles-title">
        <TextField path={[...CRUISES, "seasonsTitle"]} label="כותרת היעדים והעונות" />
        <TextField path={[...CRUISES, "cruiseHelp"]} label="משפט העזרה" multiline />
      </Group>
      <CtaFields path={[...CRUISES, "cta"]} where="/cruises#cta-title" />
    </>
  );
}

const CONTACT: Path = ["contactPage"];

export function ContactPagePanel() {
  return (
    <>
      <Group title="הפתיחה בראש העמוד" where="/contact">
        <TextField path={[...CONTACT, "hero", "title"]} label="כותרת ראשית" />
        <TextField path={[...CONTACT, "hero", "intro"]} label="משפט פתיחה" multiline />
        <ImageField path={[...CONTACT, "hero", "image"]} label="תמונת הרקע" />
        <ImageField path={[...CONTACT, "hero", "cardImage"]} label="תמונת הכרטיס" />
      </Group>
      <Group title="טופס הפנייה" where="/contact">
        <TextField path={[...CONTACT, "form", "title"]} label="כותרת הטופס" />
        <TextField path={[...CONTACT, "form", "intro"]} label="משפט פתיחה" multiline />
        <TextField path={[...CONTACT, "form", "submit"]} label="טקסט כפתור השליחה" />
      </Group>
      <Group title="הצד של הטופס" where="/contact#contact-aside-title">
        <TextField path={[...CONTACT, "aside", "title"]} label="כותרת" />
        <ListEditor
          path={[...CONTACT, "aside", "items"]} heading="הנקודות" noun="נקודה" addLabel="הוספת נקודה" minVisible={1} min={1}
          title={(item) => str(item.text)}
          make={() => ({ ...listed("item"), text: "" })}
          fields={(p) => <TextField path={[...p, "text"]} label="טקסט" />}
        />
        <TextField path={[...CONTACT, "aside", "action"]} label="טקסט הכפתור" />
        <TextField path={[...CONTACT, "aside", "message"]} label="ההודעה המוכנה בוואטסאפ" multiline hint="עד 300 תווים." />
      </Group>
      <Group title="פנייה מהירה לפי נושא" where="/contact#quick-title">
        <HeadingFields path={[...CONTACT, "quick"]} />
        <ListEditor
          path={[...CONTACT, "quick", "topics"]} heading="הנושאים" noun="נושא" addLabel="הוספת נושא" minVisible={1} min={1}
          title={(item: Item) => str(item.label)}
          make={() => ({ ...listed("topic"), label: "" })}
          fields={(p) => <TextField path={[...p, "label"]} label="שם הנושא" />}
        />
      </Group>
    </>
  );
}
