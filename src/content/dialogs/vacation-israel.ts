import type { ImageRef, TripCardData, VacationDialog } from "../shared";

// DRAFT copy, pending owner approval
// General, well-known facts only: no prices, no named hotels, no promises.

/** shortcut: one brand deep-blue (--color-cream #013250) block for every Israel tile and card, because the repo has no
    photo of Israel and no other place may stand in for it. Replace per destination when the owner sends the six photos. */
export const israelPlaceholder: ImageRef = {
  src: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='960' height='640'%3E%3Crect width='960' height='640' fill='%23013250'/%3E%3C/svg%3E",
  alt: "",
  width: 960,
  height: 640,
};

const card = (id: string, titleHe: string, summary: string): TripCardData => ({ id, titleHe, summary, image: israelPlaceholder });

const place = (key: string, title: string, intro: string, request: string, cards: TripCardData[]): VacationDialog => ({
  id: `vacation-israel-${key}`,
  title,
  intro,
  request,
  cards,
});

/** One dialog per Israel destination, keyed by the tile id (`vacation-israel-<key>`). */
export const israelDialogs: Record<string, VacationDialog> = {
  eilat: place("eilat", "אילת: ים, מדבר ושונית", "העיר הדרומית של ישראל, על חוף מפרץ אילת בים סוף. רוב ימות השנה חם ושמשי בה, והמדבר וההרים מתחילים ממש בקצה העיר.", "חופשה בארץ · אילת", [
    card("coral", "שמורת חוף האלמוגים", "שונית אלמוגים כמה מטרים מהחוף. עם מסכה ושנורקל רואים דגים צבעוניים כבר במים הרדודים."),
    card("mountains", "הרי אילת", "מסלולי הליכה בין סלעי גרניט בצבעי המדבר, ותצפיות שמהן רואים את ישראל, מצרים, ירדן וסעודיה."),
  ]),
  "dead-sea": place("dead-sea", "ים המלח: הנקודה הנמוכה בעולם", "חוף ים המלח הוא המקום הנמוך ביותר על פני היבשה. מים מלוחים מאוד, מדבר יהודה מסביב ואתרי טבע ומורשת במרחק נסיעה קצרה.", "חופשה בארץ · ים המלח", [
    card("float", "לצוף במים", "המלח הרב מאפשר לצוף בלי מאמץ. כדאי לשמור על העיניים מהתזות ולא לשהות במים זמן רב."),
    card("masada", "מצדה", "מבצר על ראש צוק מעל ים המלח, אתר מורשת עולמית של אונסק״ו. עולים ברכבל או בשביל הנחש, ובקיץ עדיף מוקדם בבוקר."),
    card("ein-gedi", "עין גדי", "שמורת טבע עם מעיינות ומפלים בלב המדבר, שבה אפשר לפגוש יעלים."),
  ]),
  galilee: place("galilee", "הגליל: כנרת, הרים וערים עתיקות", "צפון הארץ הירוק: הכנרת, נחלים והרים, וערים עם היסטוריה ארוכה.", "חופשה בארץ · הגליל", [
    card("kinneret", "הכנרת", "האגם הגדול בישראל: חופים, שביל אופניים סביבו ושיט על המים."),
    card("safed", "צפת", "סמטאות העיר העתיקה, בתי כנסת עתיקים ורובע האמנים, על הר גבוה מעל הגליל."),
  ]),
  golan: place("golan", "רמת הגולן: נחלים, הרים ונוף פתוח", "רמה בצפון־מזרח הארץ, עם נחלים שזורמים כל השנה, שמורות טבע והחרמון בקצה.", "חופשה בארץ · רמת הגולן", [
    card("hermon", "החרמון", "ההר הגבוה בישראל. בחורף, כשיורד שלג, פועל בו אתר סקי."),
    card("banias", "שמורת הבניאס", "נחל, מפל ושבילי הליכה מוצלים, באחד ממקורות הירדן."),
  ]),
  "tel-aviv": place("tel-aviv", "תל אביב: עיר על הים", "עיר החוף הגדולה של ישראל: חופים לאורך העיר, טיילת, אוכל וחיי לילה, ויפו העתיקה בקצה הדרומי.", "חופשה בארץ · תל אביב", [
    card("promenade", "החוף והטיילת", "חופים לאורך כל העיר, וטיילת שמחברת את יפו עם נמל תל אביב."),
    card("jaffa", "יפו העתיקה", "נמל עתיק, סמטאות אבן ושוק הפשפשים."),
    card("white-city", "העיר הלבנה", "מאות מבנים בסגנון הבאוהאוס במרכז העיר, אתר מורשת עולמית של אונסק״ו."),
  ]),
  jerusalem: place("jerusalem", "ירושלים: עיר של אלפי שנים", "עיר הבירה של ישראל, עם העיר העתיקה בין החומות, שווקים ומוזיאונים.", "חופשה בארץ · ירושלים", [
    card("old-city", "העיר העתיקה", "ארבעה רובעים בין החומות, הכותל המערבי וכנסיית הקבר."),
    card("mahane-yehuda", "שוק מחנה יהודה", "שוק פתוח של פירות, תבלינים ומאפים, שבערב מתמלא מסעדות וברים."),
    card("israel-museum", "מוזיאון ישראל", "בין השאר, היכל הספר ובו מגילות ים המלח."),
  ]),
};
