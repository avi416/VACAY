// `/cruises` content, verbatim from the client demo (#cruises). Dialog data: `dialogs/ships.ts`.
import { contactHref, quizLabel, type CtaContent, type Link, type PageHeroContent, type Tile } from "./shared";

export const cruisesHero: PageHeroContent = {
  title: "עולם הקרוזים",
  // PROPOSED 2026-12 (pending the owner's approval): the mention of organized and kosher cruises.
  intro: "חוויית שייט בהתאמה אישית, בכל רחבי העולם, כולל קרוזים מאורגנים וקרוזים כשרים",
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
    // Client request 2026-12: visitors should know she also offers organized and kosher cruises. PROPOSED copy, pending
    // the owner's approval; no ship, company, price or kosher certificate is named. Photos: hires-media `cruiseStylePhotos`
    // (existing cruise photos until the owner sends hers).
    { id: "organized", title: "קרוזים מאורגנים", text: "הפלגה בקבוצה, עם ליווי וסידורים מראש", dialog: "cruise-organized", image: { src: "/images/ships/world-cruise.webp", alt: "", width: 1600, height: 1067 } },
    { id: "kosher", title: "קרוזים כשרים", text: "אוכל כשר ומסגרת לשומרי כשרות ושבת", dialog: "cruise-kosher", image: { src: "/images/cards/owner/inspiration-cruise-city.webp", alt: "", width: 1086, height: 1448 } },
  ],
};

const route = (id: string, title: string, text: string): Omit<Tile, "image"> => ({ id, title, text, href: contactHref("קרוז", title) });

/** Cruise regions; each card opens /contact prefilled (type קרוז, the region as the topic). Photos: hires-media `routePhotos`.
 *  Client update 2026-12-02: her four routes and texts, verbatim (Hawaii is out); the text shows under the photo. */
export const cruiseRoutes: { title: string; intro: string; tiles: Omit<Tile, "image">[] } = {
  title: "מסלולים",
  intro: "אזורי שייט שאפשר להתחיל מהם",
  tiles: [
    route("mediterranean", "הים התיכון", "שילוב עשיר של תרבות, ערי נמל היסטוריות, קולינריה, שמש וחופים באירופה — עם נמלי יציאה נוחים מאוד לטיסות מישראל וגיוון גדול בין יום ליום."),
    route("greek-islands", "איי יוון", "קרוב, קליל ואהוב במיוחד על ישראלים — כחול עמוק, טברנות, חופים, עיירות לבנות ואיים מתחלפים בטיסות קצרות לנמל היציאה."),
    route("caribbean", "הקריביים", "חופשת קיץ טרופית של חול לבן, מים בגווני טורקיז, חופים מפנקים ואווירה שמחה — מתאים במיוחד למי שמשלב חופשה רחוקה או טיול בארה\"ב."),
    route("southeast-asia", "דרום־מזרח אסיה", "הרפתקה אקזוטית ומרתקת בין תרבויות צבעוניות, חופים טרופיים, שווקים, אוכל עשיר ונופים מגוונים — לחובבי חופשה רחוקה ושונה מהשגרה."),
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

/** Client update 2026-12-02 (verbatim): each city chip opens WhatsApp with this message; the city without its port in brackets. */
export const abroadMessage = (city: string): string => `היי, נהיה ב${city.replace(/\s*\([^)]*\)/g, "").trim()} ונשמח לבדוק שילוב של קרוז בטיול`;

export const alreadyAbroad = {
  title: "כבר מתכננים טיול לחו\"ל?",
  text: "אפשר לשלב הפלגה כחלק מהחופשה הקיימת — בלי להוסיף טיסות מיותרות. ספרו לנו באיזו עיר תהיו ומתי, ונאתר עבורכם נמל יציאה קרוב ומסלול שמתאים בדיוק להמשך הטיול.",
  cities: ["ברצלונה", "רומא", "מיאמי", "סינגפור", "ונקובר", "אתונה (פיראוס)", "אורלנדו (פורט קנברל)", "סיאטל"],
};

export const futureCruises = {
  title: "הפלגות עתידיות · 2028–2029",
  intro: "מסלולים שכבר פורסמו לשנים הקרובות — הזדמנות לשריין מראש חדרים מבוקשים, סוויטות ומחירי השקה מוקדמים לאירועים מיוחדים, חגים או טיולים גדולים.",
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

/** Client update 2026-12-02: her intro and a short description per line (verbatim), shown under the logo. */
export const cruiseCompanies: { title: string; intro: string; links: (Link & { logo: CruiseLineLogo; description?: string })[] } = {
  title: "הכירו את חברות השייט",
  intro: "התרשמתם מחברה או מסלול? דברו איתנו ונתאים לכם את ההפלגה, החדר והמחיר המשתלם ביותר",
  // Owner 2026-11-30: logos (trademarks, used only to identify the link to each line's own site; no credit line).
  links: [
    { label: "Royal Caribbean", href: "https://www.royalcaribbean.com/", logo: logo("Royal Caribbean", "royal-caribbean.svg", 551, 150),
      description: "ענקית הקרוזים המשפחתיים והאקשן — אוניות ענק חדשניות (כולל Legend of the Seas), פארקי מים שוברי שיאים, מופעי ברודוויי ואטרקציות לכל גיל." },
    { label: "MSC Cruises", href: "https://www.msccruises.com/", logo: logo("MSC Cruises", "msc.svg", 178, 64),
      description: "חברת שייט אירופאית פופולרית המשלבת עיצוב מודרני, מחירים משתלמים, טיילות מרהיבות ומגוון רחב של מסלולים נוחים בים התיכון ובאירופה." },
    { label: "Norwegian Cruise Line", href: "https://www.ncl.com/", logo: logo("Norwegian Cruise Line", "ncl.svg", 201, 32),
      description: "אווירה קלילה, צעירה וגמישה בקונספט ה-Freestyle — בלי שעות ארוחה קבועות או קוד לבוש מחייב, עם אוניות חדשות ואטרקציות תוססות." },
    { label: "Carnival", href: "https://www.carnival.com/", logo: logo("Carnival", "carnival.svg", 1634, 397),
      description: "\"אוניות הכיף\" של עולם הקרוזים — אווירה שמחה, תוססת ובלתי פורמלית עם בידור, מסיבות סיפון והרבה אנרגיה, בעיקר באזור הקריביים וארה\"ב." },
    { label: "Disney Cruise Line", href: "https://disneycruise.disney.go.com/", logo: logo("Disney Cruise Line", "disney.svg", 316, 45),
      description: "חוויית שייט קסומה ברמה הגבוהה ביותר למשפחות — מפגשים עם דמויות דיסני, מופעים ברמת ברודוויי, מסעדות נושא ומועדוני ילדים מושקעים במיוחד." },
    { label: "Celebrity Cruises", href: "https://www.celebritycruises.com/", logo: logo("Celebrity Cruises", "celebrity.webp", 600, 146),
      description: "חוויית פרימיום יוקרתית ומעוצבת ברמה של מלון בוטיק 5 כוכבים — קולינריה משובחת, שירות מוקפד ואווירה רגועה המתאימה לזוגות ולאוהבי פינוק." },
    { label: "Princess Cruises", href: "https://www.princess.com/", logo: logo("Princess Cruises", "princess.webp", 514, 60),
      description: "שייט קלאסי, אלגנטי ונינוח עם דגש על מסלולים עשירים (כולל אלסקה והים התיכון), שירות איכותי ואווירה בוגרת ונעימה." },
    { label: "Holland America Line", href: "https://www.hollandamerica.com/", logo: logo("Holland America Line", "holland-america.svg", 550, 108),
      description: "אוניות בגודל בינוני עם אווירה קלאסית, רגועה ותרבותית, קולינריה מצוינת ומסלולי עומק מרתקים בצפון אירופה, אלסקה והעולם." },
  ],
};

export const cruisesCta: CtaContent = {
  title: "בואו נבחר את המסלול והאונייה שלכם",
  action: { label: quizLabel, href: contactHref("קרוז") },
};
