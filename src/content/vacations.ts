// `/vacations` content, verbatim from the client demo (#vacations). Dialog data: `dialogs/vacation-*.ts`, `dialogs/countries.ts`.
import { contactHref, images, quizLabel, type CtaContent, type DialogId, type ImageRef, type PageHeroContent, type Tile } from "./shared";

export const vacationsHero: PageHeroContent = {
  title: "חופשות בארץ ובעולם",
  intro: "יעדים חלומיים וחוויות בלתי נשכחות",
  // Owner photo 2026-12-01 (decorative under the h1).
  image: { src: "/images/hero/vacations-owner.webp", alt: "", width: 1831, height: 859 },
};

/** The "יפן" card of the opening rotation. Client update 2026-12-02: Tokyo left the city dialog, this card still shows its photo. */
export const heroJapanPhoto: ImageRef = {
  src: "/images/vacation/city/japan.webp", alt: "יפן · טוקיו", width: 960, height: 686,
  credit: { author: "Akonnchiroll", license: "CC0 1.0", licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/deed.en", sourceUrl: "https://commons.wikimedia.org/wiki/File:Sensoji_2023.jpg" },
};

export const vacationCategories = ["city", "beach", "ski", "couple", "family", "event"] as const;
export type VacationCategory = (typeof vacationCategories)[number];

export const vacationTiles: { title: string; tiles: Tile[] } = {
  title: "איזו חופשה מתאימה לכם?",
  tiles: [
    { id: "city", title: "חופשות עירוניות", text: "שווקים, מוזיאונים וערבים בעיר", dialog: "vacation-city", image: { src: "/images/cards/city.webp", alt: "", width: 292, height: 128 } },
    { id: "beach", title: "חופשות חופים ואיים", text: "כפות רגליים בחול ומים צלולים", dialog: "vacation-beach", image: images.beach },
    { id: "ski", title: "חופשות סקי וחורף", text: "שלג טרי, בקתות ועיירות הרים", dialog: "vacation-ski", image: { src: "/images/cards/ski.webp", alt: "", width: 287, height: 100 } },
    { id: "couple", title: "חופשות זוגיות", text: "מלון קטן, נוף פתוח וזמן לשניים", dialog: "vacation-couple", image: { src: "/images/cards/couple.webp", alt: "", width: 279, height: 103 } },
    { id: "family", title: "חופשות משפחתיות", text: "חופים ואטרקציות לכל הגילים", dialog: "vacation-family", image: { src: "/images/cards/family.webp", alt: "", width: 282, height: 102 } },
    { id: "event", title: "הופעות ואירועים", text: "מוזיקה חיה, פסטיבלים וכדורגל", dialog: "vacation-event", image: { src: "/images/cards/concert.webp", alt: "", width: 282, height: 103 } },
  ],
};

// DRAFT copy, pending owner approval
/** "חופשות בארץ": each tile opens its destination dialog (`dialogs/vacation-israel.ts`); the page adds the image. */
export const israelVacations: { title: string; intro: string; tiles: Omit<Tile, "image">[] } = {
  title: "חופשות בארץ",
  intro: "מהמדבר והים בדרום ועד הנחלים וההרים בצפון: יעדים בארץ לסוף שבוע או לחופשה ארוכה.",
  tiles: [
    { id: "eilat", title: "אילת", text: "ים, שונית אלמוגים ומדבר", dialog: "vacation-israel-eilat" },
    { id: "dead-sea", title: "ים המלח", text: "לצוף במים, מצדה ועין גדי", dialog: "vacation-israel-dead-sea" },
    { id: "galilee", title: "הגליל", text: "הכנרת, צפת ונוף ירוק", dialog: "vacation-israel-galilee" },
    { id: "golan", title: "רמת הגולן", text: "נחלים, שמורות והחרמון", dialog: "vacation-israel-golan" },
    { id: "tel-aviv", title: "תל אביב", text: "חופים, טיילת ויפו העתיקה", dialog: "vacation-israel-tel-aviv" },
    { id: "jerusalem", title: "ירושלים", text: "העיר העתיקה, שווקים ומוזיאונים", dialog: "vacation-israel-jerusalem" },
  ],
};

export const vacationServicesTitle = "מה תרצו לשלב בחופשה?";

export const topDestinations: { title: string; map: typeof images.map; chips: { label: string; dialog: DialogId }[] } = {
  title: "יעדים מובילים בעולם",
  map: images.map,
  chips: [
    { label: "ספרד", dialog: "country-spain" },
    { label: "יוון", dialog: "country-greece" },
    { label: "איטליה", dialog: "country-italy" },
    { label: "תאילנד", dialog: "country-thailand" },
    { label: "דובאי", dialog: "country-dubai" },
    { label: "ארצות הברית", dialog: "country-usa" },
  ],
};

// DRAFT copy, pending owner approval
/** Owner 2026-11-30: above "everything for the trip". Each tile opens its region dialog (`dialogs/regions.ts`);
    the page adds the photos (keyed by tile id). */
export const vacationRegions: { title: string; intro: string; tiles: Omit<Tile, "image">[] } = {
  title: "בחרו אזור וגלו את העולם",
  intro: "מכל יבשת בחרנו כמה נקודות פתיחה. את השאר נתאים יחד.",
  tiles: [
    { id: "europe", title: "אירופה", text: "רומא, ברצלונה ואיי יוון", dialog: "region-europe" },
    { id: "asia", title: "אסיה", text: "מקדשים ביפן, חופים בתאילנד וסינגפור", dialog: "region-asia" },
    { id: "america", title: "אמריקה", text: "מניו יורק ומיאמי ועד הרי האנדים", dialog: "region-america" },
    { id: "middle-east", title: "המזרח התיכון", text: "דובאי, אבו דאבי ועומאן", dialog: "region-middle-east" },
    { id: "oceania", title: "אוסטרליה וניו זילנד", text: "מסידני ועד הפיורדים של ניו זילנד", dialog: "region-oceania" },
    { id: "africa", title: "אפריקה", text: "ספארי, שמורות טבע ועיירות חוף", dialog: "region-africa" },
  ],
};

export const vacationsCta: CtaContent = {
  title: "בואו נתכנן יחד את החופשה הבאה שלכם",
  action: { label: quizLabel, href: contactHref("חופשה בחו״ל") },
};
