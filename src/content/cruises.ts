// `/cruises` content, verbatim from the client demo (#cruises). Dialog data: `dialogs/ships.ts`.
import { contactHref, quizLabel, type CtaContent, type Link, type PageHeroContent, type Tile } from "./shared";

export const cruisesHero: PageHeroContent = {
  title: "עולם הקרוזים",
  intro: "חוויית שייט בהתאמה אישית, בכל רחבי העולם",
  // Owner photo 2026-12-01: the framed hero's one fixed photo (decorative under the h1).
  image: { src: "/images/hero/cruises-owner.webp", alt: "", width: 1831, height: 859 },
};

export const cruiseTiles: { title: string; intro: string; tiles: Tile[] } = {
  title: "איזה קרוז מתאים לכם?",
  // DRAFT copy, pending owner approval
  intro: "בחרו סגנון וגלו את האוניות שמתאימות לו",
  tiles: [
    { id: "friends", title: "חופשה עם חברים", text: "בילויים, מסעדות וחיי לילה באונייה", dialog: "cruise-friends", image: { src: "/images/cards/friends.webp", alt: "", width: 279, height: 92 } },
    { id: "nature", title: "לאוהבי טבע ונופים", text: "פיורדים, קרחונים ועיירות חוף", dialog: "cruise-nature", image: { src: "/images/cards/glacier.webp", alt: "", width: 277, height: 91 } },
    { id: "kids", title: "משפחות עם ילדים", text: "בריכות, מגלשות ומועדוני ילדים", dialog: "cruise-kids", image: { src: "/images/cards/waterslide.webp", alt: "", width: 285, height: 88 } },
    { id: "luxury", title: "לאוהבי יוקרה", text: "סוויטות מרווחות ושירות אישי", dialog: "cruise-luxury", image: { src: "/images/cards/luxury.webp", alt: "", width: 280, height: 92 } },
    { id: "couple", title: "הפלגה זוגית", text: "תרבות, קולינריה וזמן איכות לשניים", dialog: "cruise-couple", image: { src: "/images/cards/mature.webp", alt: "", width: 278, height: 91 } },
    { id: "quiet", title: "לאוהבי שקט ורוגע", text: "ספא, בריכה ושעת שקיעה על הסיפון", dialog: "cruise-quiet", image: { src: "/images/cards/spa.webp", alt: "", width: 285, height: 92 } },
  ],
};

const route = (id: string, title: string, text: string): Omit<Tile, "image"> => ({ id, title, text, href: contactHref("קרוז", title) });

/** Cruise regions; each card opens /contact prefilled (type קרוז, the region as the topic). Photos: hires-media `routePhotos`. */
export const cruiseRoutes: { title: string; intro: string; tiles: Omit<Tile, "image">[] } = {
  title: "מסלולים",
  // DRAFT copy, pending owner approval
  intro: "אזורי שייט שאפשר להתחיל מהם",
  tiles: [
    // DRAFT copy, pending owner approval
    route("mediterranean", "הים התיכון", "איטליה, ספרד וחופי צרפת"),
    // DRAFT copy, pending owner approval
    route("greek-islands", "איי יוון", "סנטוריני, מיקונוס, רודוס וכרתים"),
    // DRAFT copy, pending owner approval
    route("caribbean", "הקריביים", "הבהאמה, ג׳מייקה והאיים המזרחיים"),
    // DRAFT copy, pending owner approval
    route("southeast-asia", "דרום־מזרח אסיה", "סינגפור, תאילנד ווייטנאם"),
    // DRAFT copy, pending owner approval
    route("hawaii", "הוואי", "הפלגה בין איי הוואי"),
  ],
};

export const cruiseTips = {
  title: "טיפים לקרוז הראשון",
  // DRAFT copy, pending owner approval
  intro: "כמה דברים שכדאי לדעת לפני ההפלגה",
  // DRAFT copy, pending owner approval
  items: [
    { title: "הזמינו מוקדם", text: "חדרים מבוקשים, כמו מרפסות וסוויטות, נתפסים ראשונים. הזמנה מוקדמת משאירה יותר אפשרויות בחירה." },
    { title: "בחרו חדר לפי הקצב שלכם", text: "חדר פנימי מתאים למי שמבלים רוב היום מחוץ לחדר. מרפסת מתאימה למי שאוהבים נוף וזמן שקט." },
    { title: "הגיעו לנמל יום לפני", text: "טיסה ביום ההפלגה משאירה מעט מקום לעיכובים. לילה במלון ליד הנמל מוריד לחץ מהיום הראשון." },
    { title: "ארזו תיק קטן ליום הראשון", text: "המזוודות מגיעות לחדר רק אחרי כמה שעות. שמרו בתיק היד בגד ים, תרופות ומסמכים." },
    { title: "בדקו את מסמכי הנסיעה", text: "ודאו שהדרכון בתוקף לכל המדינות במסלול, ובדקו מראש אם נדרשת אשרה לאחת מהן." },
    { title: "תכננו את ימי הנמל", text: "בחרו מראש מה תרצו לראות בכל עצירה, ושימו לב לשעת החזרה לאונייה." },
  ] satisfies { title: string; text: string }[],
};

const combined =(city: string): Link => ({ label: city, href: contactHref("קרוז בשילוב טיול קיים", city) });

export const alreadyAbroad = {
  title: "כבר מטיילים בחו״ל?",
  text: "אפשר לשלב הפלגה בתוך טיול קיים. ספרו לנו באיזו עיר תהיו ומתי, ונבדוק נמל יציאה ומסלול שמתאימים להמשך החופשה.",
  chips: ["ברצלונה", "רומא", "מיאמי", "סינגפור", "ונקובר"].map(combined),
};

export const futureCruises = {
  title: "הפלגות עתידיות · 2028–2029",
  // DRAFT copy, pending owner approval
  intro: "מסלולים שכבר פורסמו לשנים הקרובות",
  items: [
    {
      title: "2028 · מסביב לעולם",
      text: "Princess Cruises פרסמה מסלול בן 115 ימים באונייה Coral Princess, הכולל 49 יעדים ב־24 מדינות.",
      link: { label: "לפרסום הרשמי של Princess Cruises", href: "https://www.princess.com/news/news-releases/2026/03/princess-cruises-announces-2028-world-cruise-115-day-global-voyage-visiting-49-destinations-onboard-coral-princess" },
    },
    {
      title: "2028–2029 · אוסטרליה וניו זילנד",
      text: "עונת ההפלגות של Princess Cruises כוללת מסלולים בדרום האוקיינוס השקט ואת ההפלגה העולמית Grand World Odyssey לשנת 2029.",
      link: { label: "לפרסום הרשמי של Princess Cruises", href: "https://www.princess.com/news/news-releases/2026/10/princess-cruises-sets-the-stage-for-extraordinary-discovery-down-under-in-2028-29" },
    },
  ] satisfies { title: string; text: string; link: Link }[],
};

/** A cruise line logo in `public/images/cruise-lines/` (alt = the line's English name); `null` until the owner sends one (the card shows the name). */
export type CruiseLineLogo = { src: string; alt: string; width: number; height: number } | null;

const logo = (alt: string, file: string, width: number, height: number): CruiseLineLogo => ({ src: `/images/cruise-lines/${file}`, alt, width, height });

export const cruiseCompanies: { title: string; intro: string; links: (Link & { logo: CruiseLineLogo })[] } = {
  title: "הכירו את חברות השייט",
  // DRAFT copy, pending owner approval
  intro: "קישורים לאתרים הרשמיים של חברות השייט המובילות",
  // Owner 2026-11-30: logos (trademarks, used only to identify the link to each line's own site; no credit line).
  links: [
    { label: "Royal Caribbean", href: "https://www.royalcaribbean.com/", logo: logo("Royal Caribbean", "royal-caribbean.svg", 551, 150) },
    { label: "MSC Cruises", href: "https://www.msccruises.com/", logo: logo("MSC Cruises", "msc.svg", 178, 64) },
    { label: "Norwegian Cruise Line", href: "https://www.ncl.com/", logo: logo("Norwegian Cruise Line", "ncl.svg", 201, 32) },
    { label: "Carnival", href: "https://www.carnival.com/", logo: logo("Carnival", "carnival.svg", 1634, 397) },
    { label: "Disney Cruise Line", href: "https://disneycruise.disney.go.com/", logo: logo("Disney Cruise Line", "disney.svg", 316, 45) },
    { label: "Celebrity Cruises", href: "https://www.celebritycruises.com/", logo: logo("Celebrity Cruises", "celebrity.webp", 600, 146) },
    { label: "Princess Cruises", href: "https://www.princess.com/", logo: logo("Princess Cruises", "princess.webp", 514, 60) },
    { label: "Holland America Line", href: "https://www.hollandamerica.com/", logo: logo("Holland America Line", "holland-america.svg", 550, 108) },
  ],
};

export const cruisesCta: CtaContent = {
  title: "בואו נבחר את המסלול והאונייה שלכם",
  action: { label: quizLabel, href: contactHref("קרוז") },
};
