// `/` content, verbatim from the client demo (#home).
import { contactHref, type CtaContent, type ImageRef, type Link, type Tile } from "./shared";

export const homeHero = {
  title: "מתכננים יחד את החופשה הבאה",
  // Owner: the hero heading is always these two lines.
  titleLines: ["מתכננים יחד את", "החופשה הבאה"],
  intro: "חופשות בעולם וקרוזים בהתאמה אישית",
  // Owner 2026-11-30: only these six slides, in the owner's order. Made by the owner with AI for this site, so no
  // credit or attribution (no `credit` field: /legal lists none for them).
  slides: [
    { src: "/images/hero/home-slide-1.webp", alt: "ספינת קרוזים במים בצבע טורקיז בשקיעה, מבט מהאוויר", width: 1672, height: 941 },
    { src: "/images/hero/home-slide-2.webp", alt: "ספינת קרוזים ליד עיירה לבנה ביוון", width: 1672, height: 941 },
    { src: "/images/hero/home-slide-3.webp", alt: "נמל סידני עם ספינת קרוזים", width: 1672, height: 941 },
    { src: "/images/hero/home-slide-4.webp", alt: "חוף לבן ולגונה עם ספינת קרוזים", width: 1672, height: 941 },
    { src: "/images/hero/home-slide-5.webp", alt: "בריכת אינסוף ועצי דקל מול הים", width: 1672, height: 941 },
    { src: "/images/hero/home-slide-6.webp", alt: "מטוס מעל מפרץ ובו ספינת קרוזים", width: 1672, height: 941 },
  ] satisfies ImageRef[],
};

// The former home hero slides: they keep the hero frame cap on every page (F13, owner: the frame keeps its width), and
// are still shown on /contact (Lofoten), the /vacations hero
// (Santorini) and its flights card (Maldives beach). Unsplash License, photo ids: photo-1554254464-7046778097bf,
// photo-1484821582734-6c6c9f99a672, photo-1663428520845-056989f8a664, photo-1570077188670-e3a8d69ac5ff
export const heroPhotos = [
  { src: "/images/hero/home-cruise-sunset.webp", alt: "אוניית קרוזים לבנה מפליגה בים בשקיעה", width: 1920, height: 1279 },
  { src: "/images/hero/home-maldives-beach.webp", alt: "", width: 1920, height: 1078 },
  { src: "/images/hero/home-lofoten.webp", alt: "", width: 1920, height: 1280 },
  { src: "/images/hero/home-santorini.webp", alt: "", width: 1920, height: 1330 },
] satisfies ImageRef[];

export const homeFeatures: { title: string; logo: "vacay" | "cruises"; action: Link }[] = [
  { title: "חופשות בארץ ובעולם", logo: "vacay", action: { label: "לכל היעדים", href: "/vacations" } },
  { title: "עולם הקרוזים", logo: "cruises", action: { label: "לכל ההפלגות", href: "/cruises" } },
];

// DRAFT copy, pending owner approval
// Owner 2026-11-30: six photo tiles with a subtitle; the photos are mapped in lib/hires-media (homeTilePhotos).
// Owner 2026-11-30: no sheets; every tile opens /contact prefilled (type + the tile title as the topic).
export const homeExplore: { title: string; intro: string; tiles: Omit<Tile, "image">[] } = {
  title: "גלו את העולם עם VACAY",
  intro: "כמה כיוונים להתחיל מהם. ואם יש לכם יעד אחר בראש, נשמח לשמוע.",
  tiles: [
    { id: "islands", title: "חופים ואיים", text: "תאילנד, סיישל והאיים הקריביים", href: contactHref("חופשה בחו״ל", "חופים ואיים") },
    { id: "europe", title: "אירופה", text: "רומא, ברצלונה, פריז ואיי יוון", href: contactHref("חופשה בחו״ל", "אירופה") },
    { id: "mediterranean", title: "הים התיכון", text: "קרוז בין איטליה, יוון וספרד", href: contactHref("קרוז", "הים התיכון") },
    { id: "ski", title: "סקי וחורף", text: "האלפים, עיירות הרים ובקתות עץ", href: contactHref("חופשה בחו״ל", "סקי וחורף") },
    { id: "middle-east", title: "המזרח התיכון", text: "דובאי, אבו דאבי ועומאן", href: contactHref("חופשה בחו״ל", "המזרח התיכון") },
    { id: "america", title: "אמריקה", text: "ניו יורק, מיאמי והחוף המערבי", href: contactHref("חופשה בחו״ל", "אמריקה") },
  ],
};

// Owner 2026-12-01: "two worlds" split section after the services band (static; admin management is a later epic).
export const homeWorlds: { title: string; text: string; action: Link } = {
  title: "שני עולמות, חופשה אחת שמתאימה בדיוק לכם",
  text: "סוכנות תיירות בוטיק לחופשות ולקרוזים בכל העולם. מתכננים איתכם כל פרט, מהטיסה הראשונה ועד הלילה האחרון.",
  action: { label: "קצת עלינו", href: "/#about" },
};

// Owner 2026-12-01: everything for the trip, six photo tiles; each opens /contact prefilled like the services band
// (same hrefs as shared `services`). Photos: lib/hires-media (homeServicePhotos), keyed by tile id.
// Client update 2026-12-02 (her texts, verbatim): a tile with `dialogTitle` and `dialogText` opens a window with them and
// the button "בקשו הצעה מותאמת" (dialogCopy.serviceCta), which leads where the tile led; a tile without them still leads
// straight to the form.
export type ServiceTile = Omit<Tile, "image"> & { dialogTitle?: string; dialogText?: string };
export const homeServices: { title: string; intro: string; tiles: ServiceTile[] } = {
  title: "כל מה שצריך לחופשה, במקום אחד",
  intro: "אפשר להזמין כל שירות בנפרד — או לחבר טיסות, מלונות, רכב והעברות לחבילה אחת מסודרת ותפורה אישית.",
  tiles: [
    { id: "flights", title: "טיסות", text: "טיסות ישירות או עם קונקשן, בשעות ובמחיר שמתאימים לכם.", href: contactHref("חופשה בחו״ל", "טיסות"),
      dialogTitle: "טיסות שמותאמות בדיוק לקצב שלכם",
      dialogText: "אנחנו מאתרים עבורכם את מסלולי הטיסה הנוחים והמשתלמים ביותר — מטיסות ישירות ועד קונקשנים חכמים ומהירים. נדאג מראש לכל הפרטים הקטנים, כולל בחירת מושבים, כבודה והתאמה מלאה להרכב הנוסעים, עם ליווי וזמינות מלאה גם אם יש שינויים בדרך." },
    { id: "hotels", title: "מלונות", text: "ממלון בוטיק במרכז העיר ועד אתר נופש על קו המים.", href: contactHref("חופשה בחו״ל", "מלונות"),
      dialogTitle: "לינה שנבחרה בקפידה — בדיוק במיקום הנכון",
      dialogText: "מריזורטים מפנקים על קו החוף ועד מלונות בוטיק במרכז העיר או כפרי נופש למשפחות. אנחנו מסננים עבורכם את האפשרויות הטובות ביותר ומתאימים את המלון, המיקום והרכב החדרים לסגנון החופשה ולתקציב שלכם — בלי הפתעות לא נעימות בהגעה." },
    { id: "car-rental", title: "השכרת רכב", text: "רכב שמחכה לכם בשדה התעופה, עם הביטוחים הנכונים.", href: contactHref("חופשה בחו״ל", "השכרת רכב"),
      dialogTitle: "חופש תנועה מלא בראש שקט",
      dialogText: "התאמת רכב מדויקת למסלול הטיול, לכמות הנוסעים ולנפח המזוודות, בשיתוף חברות ההשכרה המובילות בעולם. תקבלו מאיתנו תנאים ברורים ושקופים מראש, כולל אפשרויות לכיסוי ביטוחי מלא, נהג נוסף ואיסוף נוח משדה התעופה או ממרכז העיר." },
    { id: "transfers", title: "העברות", text: "הסעה מסודרת מהשדה למלון ולנמל, בלי לחפש מונית.", href: contactHref("חופשה בחו״ל", "העברות"),
      dialogTitle: "מהנחיתה ועד פתח המלון — בלי דאגות",
      dialogText: "שירותי הסעות פרטיים או משותפים משדה התעופה, הנמל או תחנת הרכבת ישירות למלון ובחזרה. נהג מקצועי ימתין לכם בזמן עם רכב מרווח וממוזג (כולל התאמה למשפחות ולכיסאות בטיחות), כדי שהחופשה תתחיל ברגל ימין מהרגע הראשון." },
    { id: "events", title: "הופעות וכדורגל", text: "כרטיסים להופעות, לפסטיבלים ולמשחקים הגדולים באירופה.", href: contactHref("חופשה בחו״ל", "הופעות וכדורגל") },
    { id: "ski", title: "חופשות סקי", text: "חבילות סקי עם מלון, סקי־פס וציוד, למתחילים ולמנוסים.", href: contactHref("חופשה בחו״ל", "חופשות סקי") },
  ],
};

// Owner 2026-11-30: a text section with a checklist (verbatim owner copy).
export const homeWhy: CtaContent & { points: string[] } = {
  title: "למה לבחור ב־VACAY?",
  text: "כי חופשה טובה מתחילה בשיחה ולא בטופס. אנחנו מתאימים את המסלול לקצב שלכם, מהרגע שבוחרים יעד ועד לתכנון הטיסות, הלינה וההפלגה. ואם משהו משתנה בדרך, יש לכם עם מי לדבר.",
  points: [
    "תכנון אישי לפי מי שנוסע ומה שאוהבים לעשות",
    "כתובת אחת לטיסות, למלונות, לקרוזים ולכרטיסים",
    "ליווי לפני הנסיעה, במהלכה וגם אחריה",
    "ניסיון של ממש בעולם הקרוזים",
  ],
  action: { label: "בואו נתכנן יחד", href: contactHref("חופשה בחו״ל") },
};
