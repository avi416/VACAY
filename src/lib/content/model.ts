import { group, image, link, list, longText, select, text, type Infer } from "./fields";

/** Icons the site knows how to draw. Labels are shown in the admin. */
export const iconOptions = [
  { value: "plane", label: "מטוס" },
  { value: "ship", label: "אונייה" },
  { value: "hotel", label: "מלון" },
  { value: "car", label: "רכב" },
  { value: "bus", label: "הסעה" },
  { value: "ticket", label: "כרטיס" },
  { value: "snow", label: "שלג וסקי" },
  { value: "palm", label: "דקל וחוף" },
  { value: "mountain", label: "הרים וטבע" },
  { value: "city", label: "עיר" },
  { value: "heart", label: "לב" },
  { value: "users", label: "חברים" },
  { value: "family", label: "משפחה" },
  { value: "gem", label: "יוקרה" },
  { value: "spa", label: "שקט ורוגע" },
  { value: "shield", label: "ביטחון" },
  { value: "compass", label: "מצפן" },
  { value: "anchor", label: "עוגן" },
  { value: "headset", label: "שירות אישי" },
  { value: "sparkles", label: "ניצוצות" },
  { value: "map", label: "מפה" },
  { value: "calendar", label: "לוח שנה" },
  { value: "music", label: "מוזיקה" },
  { value: "globe", label: "גלובוס" },
] as const;
export type IconName = (typeof iconOptions)[number]["value"];

const icon = () => select("אייקון", iconOptions);

const hero = (label = "ראש העמוד") => group(label, {
  eyebrow: text("שורה קטנה מעל הכותרת", { max: 80 }),
  title: text("כותרת ראשית", { max: 120 }),
  subtitle: longText("טקסט מתחת לכותרת", { max: 320 }),
  image: image("תמונת רקע", "תמונה רחבה ואיכותית. מומלץ רוחב של 2000 פיקסלים לפחות."),
});

const seo = () => group("קידום בגוגל (SEO)", {
  title: text("כותרת העמוד בתוצאות החיפוש", { max: 70, help: "עד 60 תווים בערך. כך העמוד ייראה בגוגל." }),
  description: longText("תיאור העמוד בתוצאות החיפוש", { max: 170, help: "משפט או שניים, עד 160 תווים." }),
}, "הטקסטים האלה מוצגים בגוגל ובשיתוף בוואטסאפ ובפייסבוק, ולא בעמוד עצמו.");

const cta = () => group("אזור סיום עם כפתור", {
  title: text("כותרת", { max: 120 }),
  text: longText("טקסט", { max: 400 }),
  button: text("טקסט הכפתור", { max: 40 }),
});

const iconCard = () => group("כרטיס", { icon: icon(), title: text("כותרת", { max: 80 }), text: longText("טקסט", { max: 300 }) });
/** Fields of the detail page that opens when a card is clicked. Its address is made from the card's name. */
const details = () => ({
  lead: longText("עמוד הפירוט: משפט פתיחה", { max: 400, help: "לחיצה על הכרטיס באתר פותחת עמוד פירוט. כאן כותבים את מה שיופיע בו." }),
  body: longText("עמוד הפירוט: הטקסט המלא", { max: 4000, help: "כדי להתחיל פסקה חדשה משאירים שורה ריקה." }),
  highlights: list("עמוד הפירוט: דגשים", "דגש", text("דגש", { max: 140 }), { max: 8 }),
  bestTime: text("עמוד הפירוט: מתי כדאי לנסוע", { max: 160 }),
  gallery: list("עמוד הפירוט: תמונות נוספות", "תמונה", image("תמונה"), { max: 6 }),
});
const detailCard = (nameLabel = "שם") => group("כרטיס", { title: text(nameLabel, { max: 80 }), text: longText("תיאור קצר", { max: 240 }), image: image("תמונה"), ...details() });

const legalDoc = (label: string) => group(label, {
  title: text("כותרת המסמך", { max: 120 }),
  updated: text("תאריך עדכון", { max: 40, help: "למשל: נובמבר 2026" }),
  intro: longText("פתיח", { max: 3000 }),
  sections: list("פרקים", "פרק", group("פרק", { heading: text("כותרת הפרק", { max: 160 }), body: longText("תוכן הפרק", { max: 8000, help: "שורה ריקה מפרידה בין פסקאות." }) }), { max: 40 }),
});

export const siteModel = group("תוכן האתר", {
  settings: group("הגדרות כלליות", {
    brand: group("מותג ולוגו", {
      name: text("שם העסק", { max: 60 }),
      slogan: text("סלוגן קצר", { max: 120 }),
      logo: image("לוגו ראשי (לרקע בהיר)"),
      logoLight: image("לוגו ראשי (לרקע כהה)"),
      logoCruises: image("לוגו קרוזים (לרקע בהיר)"),
      logoCruisesLight: image("לוגו קרוזים (לרקע כהה)"),
    }),
    contact: group("פרטי קשר", {
      phone: text("טלפון להצגה", { max: 25, format: "phone", help: "למשל 050-668-4262" }),
      whatsapp: text("מספר וואטסאפ בפורמט בינלאומי", { max: 20, format: "digits", help: "ספרות בלבד, עם קידומת המדינה וללא 0 בהתחלה. למשל 972506684262" }),
      whatsappMessage: longText("הודעת פתיחה בוואטסאפ", { max: 300, help: "הטקסט שיופיע מוכן ללקוח כשהוא לוחץ על כפתור הוואטסאפ." }),
      email: text("אימייל", { max: 120, format: "email", help: "אפשר להשאיר ריק, ואז האימייל לא יוצג." }),
      hours: text("שעות פעילות", { max: 120 }),
      instagram: link("קישור לאינסטגרם", "להשאיר ריק כדי להסתיר."),
      facebook: link("קישור לפייסבוק", "להשאיר ריק כדי להסתיר."),
      tiktok: link("קישור לטיקטוק", "להשאיר ריק כדי להסתיר."),
    }),
    navigation: group("תפריט ראשי", {
      home: text("דף הבית", { max: 30 }),
      vacations: text("חופשות בעולם", { max: 30 }),
      cruises: text("עולם הקרוזים", { max: 30 }),
      about: text("מי אנחנו", { max: 30 }),
      contact: text("צור קשר", { max: 30 }),
      whatsappLabel: text("כפתור וואטסאפ בתפריט", { max: 40 }),
    }),
    footer: group("תחתית האתר", {
      text: longText("טקסט קצר על העסק", { max: 400 }),
      credit: text("קרדיט", { max: 80 }),
    }),
    seo: group("קידום בגוגל ושיתוף", {
      titleSuffix: text("סיומת כותרת לכל העמודים", { max: 40, help: "למשל: VACAY. תתווסף אחרי כותרת כל עמוד." }),
      description: longText("תיאור כללי של האתר", { max: 170 }),
      image: image("תמונת שיתוף", "התמונה שמופיעה כשמשתפים את האתר בוואטסאפ ובפייסבוק. מומלץ 1200 על 630 פיקסלים."),
      googleVerification: text("קוד אימות Google Search Console", { max: 120, help: "הערך של content מתוך תגית האימות שגוגל נותנת." }),
    }),
    marketing: group("פרסום ומדידה", {
      metaPixelId: text("מזהה Meta Pixel", { max: 32, format: "digits", help: "המספר מתוך מנהל האירועים של פייסבוק. הפיקסל נטען רק אחרי שהגולש אישר עוגיות." }),
    }),
    business: group("פרטי העסק למסמכים משפטיים", {
      legalName: text("שם העסק הרשמי", { max: 120 }),
      id: text("מספר עוסק / ח״פ", { max: 20 }),
      address: text("כתובת", { max: 160 }),
    }),
  }),

  services: group("שירותים נלווים", {
    title: text("כותרת", { max: 120 }),
    intro: longText("פתיח", { max: 300 }),
    items: list("שירותים", "שירות", group("שירות", { icon: icon(), title: text("שם השירות", { max: 80 }), text: longText("תיאור קצר", { max: 300 }), image: image("תמונה"), ...details() }), { max: 12 }),
    seo: seo(),
  }, "הרשימה מוצגת בדף הבית, בחופשות בעולם ובמי אנחנו. לכל שירות יש עמוד משלו."),

  home: group("דף הבית", {
    hero: group("ראש העמוד", {
      eyebrow: text("שורה קטנה מעל הכותרת", { max: 80 }),
      title: text("כותרת ראשית", { max: 120 }),
      subtitle: longText("טקסט מתחת לכותרת", { max: 320 }),
      image: image("תמונת רקע", "תמונה רחבה ואיכותית. מומלץ רוחב של 2000 פיקסלים לפחות."),
      primaryButton: text("כפתור ראשון (חופשות)", { max: 40 }),
      secondaryButton: text("כפתור שני (קרוזים)", { max: 40 }),
    }),
    trust: list("פס היתרונות", "יתרון", group("יתרון", { icon: icon(), title: text("כותרת", { max: 60 }) }), { max: 4 }),
    worlds: group("שני העולמות", {
      title: text("כותרת", { max: 120 }),
      vacations: group("כרטיס חופשות", { title: text("כותרת", { max: 60 }), text: longText("טקסט", { max: 240 }), image: image("תמונה"), button: text("טקסט הכפתור", { max: 40 }) }),
      cruises: group("כרטיס קרוזים", { title: text("כותרת", { max: 60 }), text: longText("טקסט", { max: 240 }), image: image("תמונה"), button: text("טקסט הכפתור", { max: 40 }) }),
    }),
    destinations: group("יעדים נבחרים", {
      title: text("כותרת", { max: 120 }),
      intro: longText("פתיח", { max: 300 }),
      items: list("יעדים", "יעד", group("כרטיס", { title: text("שם היעד", { max: 80 }), text: longText("תיאור קצר", { max: 240 }), image: image("תמונה") }), { max: 12, help: "כרטיס ששמו זהה לשם של חופשה, אזור או קרוז מהעמודים האחרים יוביל לעמוד הפירוט שלהם. כרטיס אחר יוביל לצור קשר." }),
    }),
    why: group("למה לבחור בנו", {
      title: text("כותרת", { max: 120 }),
      text: longText("טקסט", { max: 900 }),
      image: image("תמונה"),
      points: list("נקודות", "נקודה", text("נקודה", { max: 140 }), { max: 6 }),
      button: text("טקסט הכפתור", { max: 40 }),
    }),
    process: group("איך זה עובד", {
      title: text("כותרת", { max: 120 }),
      intro: longText("פתיח", { max: 300 }),
      steps: list("שלבים", "שלב", group("שלב", { title: text("כותרת", { max: 80 }), text: longText("טקסט", { max: 300 }) }), { max: 5 }),
    }),
    testimonials: group("לקוחות מספרים", {
      title: text("כותרת", { max: 120 }),
      items: list("המלצות", "המלצה", group("המלצה", { name: text("שם", { max: 60 }), trip: text("איזו חופשה", { max: 80 }), text: longText("ההמלצה", { max: 500 }) }), { max: 12, help: "האזור מוצג באתר רק כשיש בו לפחות המלצה אחת. יש להוסיף המלצות אמיתיות בלבד." }),
    }),
    faq: group("שאלות נפוצות", {
      title: text("כותרת", { max: 120 }),
      items: list("שאלות", "שאלה", group("שאלה", { question: text("שאלה", { max: 200 }), answer: longText("תשובה", { max: 1200 }) }), { max: 20 }),
    }),
    cta: cta(),
    seo: seo(),
  }),

  vacations: group("חופשות בעולם", {
    hero: hero(),
    types: group("סוגי חופשות", {
      title: text("כותרת", { max: 120 }),
      intro: longText("פתיח", { max: 300 }),
      items: list("סוגי חופשות", "חופשה", detailCard("סוג החופשה"), { max: 9 }),
    }),
    regions: group("יעדים לפי אזור", {
      title: text("כותרת", { max: 120 }),
      intro: longText("פתיח", { max: 300 }),
      items: list("אזורים", "אזור", detailCard("שם האזור"), { max: 9 }),
    }),
    inspiration: group("השראה", {
      title: text("כותרת", { max: 120 }),
      tags: list("רעיונות", "רעיון", text("רעיון", { max: 60 }), { max: 16 }),
    }),
    cta: cta(),
    seo: seo(),
  }),

  cruises: group("עולם הקרוזים", {
    hero: hero(),
    types: group("איזה קרוז מתאים לכם", {
      title: text("כותרת", { max: 120 }),
      intro: longText("פתיח", { max: 300 }),
      items: list("סוגי קרוזים", "קרוז", group("קרוז", { icon: icon(), title: text("כותרת", { max: 80 }), text: longText("תיאור קצר", { max: 240 }), image: image("תמונה"), ...details() }), { max: 9 }),
    }),
    regions: group("אזורי הפלגה", {
      title: text("כותרת", { max: 120 }),
      intro: longText("פתיח", { max: 300 }),
      items: list("אזורים", "אזור", detailCard("שם האזור"), { max: 9 }),
    }),
    combine: group("שילוב קרוז בטיול קיים", {
      title: text("כותרת", { max: 120 }),
      text: longText("טקסט", { max: 600 }),
      image: image("תמונה"),
      portsTitle: text("כותרת רשימת הנמלים", { max: 80 }),
      ports: list("נמלי יציאה", "נמל", text("נמל", { max: 40 }), { max: 12 }),
    }),
    lines: group("חברות השייט", {
      title: text("כותרת", { max: 120 }),
      intro: longText("פתיח", { max: 300 }),
      items: list("חברות", "חברה", text("שם החברה", { max: 60 }), { max: 20 }),
    }),
    cta: cta(),
    seo: seo(),
  }),

  about: group("מי אנחנו", {
    hero: hero(),
    story: group("הסיפור שלנו", {
      title: text("כותרת", { max: 120 }),
      paragraphs: list("פסקאות", "פסקה", longText("פסקה", { max: 900 }), { max: 6 }),
      image: image("תמונה"),
    }),
    values: group("הערכים שלנו", {
      title: text("כותרת", { max: 120 }),
      items: list("ערכים", "ערך", iconCard(), { max: 6 }),
    }),
    cta: cta(),
    seo: seo(),
  }),

  contact: group("צור קשר", {
    hero: hero(),
    form: group("טופס התאמת חופשה", {
      title: text("כותרת", { max: 120 }),
      intro: longText("פתיח", { max: 400 }),
      tripTypes: list("סוגי פנייה לבחירה", "סוג", text("סוג פנייה", { max: 60 }), { max: 8 }),
      button: text("טקסט כפתור השליחה", { max: 40 }),
      note: longText("הערה מתחת לכפתור", { max: 300 }),
    }),
    side: group("עמודת מידע", {
      title: text("כותרת", { max: 120 }),
      items: list("נקודות", "נקודה", text("נקודה", { max: 120 }), { max: 8 }),
      directTitle: text("כותרת פנייה ישירה", { max: 80 }),
    }),
    seo: seo(),
  }),

  legal: group("מסמכים משפטיים", {
    privacy: legalDoc("מדיניות פרטיות"),
    accessibility: legalDoc("הצהרת נגישות"),
  }),
});

export type SiteContent = Infer<typeof siteModel>;
export type SectionKey = keyof SiteContent;
export type DetailItem = SiteContent["vacations"]["regions"]["items"][number];
