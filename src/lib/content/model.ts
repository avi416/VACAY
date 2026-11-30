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

const advisor = () => group("רצועת ״דברו איתנו״", {
  title: text("כותרת", { max: 120 }),
  text: longText("טקסט", { max: 300 }),
});

const iconCard = () => group("כרטיס", { icon: icon(), title: text("כותרת", { max: 80 }), text: longText("טקסט", { max: 300 }) });
/** Fields of the detail page that opens when a card is clicked. Its address is made from the card's name. */
const details = () => ({
  heroImage: image("עמוד הפירוט: תמונה ראשית", "התמונה הגדולה בראש עמוד הפירוט. אם לא מעלים כאן תמונה, תוצג תמונת הכרטיס."),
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
      destinations: text("יעדים והשראה", { max: 30 }),
      about: text("מי אנחנו", { max: 30 }),
      contact: text("צור קשר", { max: 30 }),
      services: text("השירותים שלנו (בתחתית האתר ובעמודי השירותים)", { max: 40 }),
    }),
    footer: group("תחתית האתר", {
      inviteTitle: text("הזמנה לשאלון: כותרת", { max: 80, help: "שורה עם כפתור בראש התחתית, בכל העמודים חוץ מצור קשר. כותרת ריקה מסתירה אותה." }),
      inviteText: text("הזמנה לשאלון: טקסט", { max: 160 }),
      inviteButton: text("הזמנה לשאלון: כפתור", { max: 30 }),
      text: longText("טקסט קצר על העסק", { max: 400 }),
      credit: text("שם הסטודיו (לקוראי מסך)", { max: 80 }),
      creditLabel: text("טקסט הקרדיט", { max: 40 }),
      navTitle: text("כותרת עמודת הניווט", { max: 40 }),
      contactTitle: text("כותרת עמודת יצירת הקשר", { max: 40 }),
      whatsappLabel: text("קישור וואטסאפ", { max: 40 }),
      rights: text("שורת זכויות יוצרים", { max: 80 }),
      privacyLabel: text("קישור למדיניות הפרטיות", { max: 40 }),
      accessibilityLabel: text("קישור להצהרת הנגישות", { max: 40 }),
      cookiesLabel: text("קישור להעדפות עוגיות", { max: 40 }),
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
    eyebrow: text("כותרת קטנה מעל הכותרת", { max: 60 }),
    title: text("כותרת", { max: 120 }),
    intro: longText("פתיח", { max: 300 }),
    items: list("שירותים", "שירות", group("שירות", { icon: icon(), title: text("שם השירות", { max: 80 }), text: longText("תיאור קצר", { max: 300 }), image: image("תמונה"), ...details() }), { max: 12 }),
    pageEyebrow: text("כותרת קטנה בעמוד השירותים", { max: 60 }),
    seo: seo(),
  }, "הרשימה מוצגת בדף הבית, בחופשות בעולם ובמי אנחנו. לכל שירות יש עמוד משלו."),

  home: group("דף הבית", {
    hero: group("ראש העמוד", {
      eyebrow: text("שורה קטנה מעל הכותרת", { max: 80 }),
      title: text("כותרת ראשית", { max: 120 }),
      subtitle: longText("טקסט מתחת לכותרת", { max: 320 }),
      image: image("תמונת רקע", "תמונה רחבה ואיכותית. מומלץ רוחב של 2000 פיקסלים לפחות."),
      slides: list("תמונות נוספות שמתחלפות ברקע", "תמונה", image("תמונה"), { max: 5, help: "תמונת הרקע מוצגת ראשונה, ואחריה התמונות האלה לפי הסדר." }),
    }),
    intro: group("משפט הפתיחה והתמונות שלידו", {
      eyebrow: text("כותרת קטנה מעל המשפט", { max: 60 }),
      title: longText("המשפט הגדול", { max: 160 }),
      text: longText("טקסט מתחת", { max: 400 }),
      link: text("טקסט הקישור למי אנחנו", { max: 40 }),
      image: image("תמונה ימנית"),
      image2: image("תמונה שמאלית (מעט נמוכה יותר)"),
    }),
    worlds: group("שני הכרטיסים בתמונה הראשית", {
      vacations: group("כרטיס חופשות", { title: text("כותרת", { max: 40 }), image: image("תמונה"), button: text("טקסט הכפתור", { max: 30 }) }),
      cruises: group("כרטיס קרוזים", { title: text("כותרת", { max: 40 }), image: image("תמונה"), button: text("טקסט הכפתור", { max: 30 }) }),
    }),
    destinations: group("יעדים נבחרים", {
      eyebrow: text("כותרת קטנה מעל הכותרת", { max: 60 }),
      title: text("כותרת", { max: 120 }),
      intro: longText("פתיח", { max: 300 }),
      items: list("יעדים", "יעד", group("כרטיס", { title: text("שם היעד", { max: 80 }), text: longText("תיאור קצר", { max: 240 }), image: image("תמונה") }), { max: 12, help: "כרטיס ששמו זהה לשם של חופשה, אזור או קרוז מהעמודים האחרים יוביל לעמוד הפירוט שלהם. כרטיס אחר יוביל לצור קשר." }),
    }),
    why: group("למה לבחור בנו", {
      eyebrow: text("כותרת קטנה מעל הכותרת", { max: 60 }),
      title: text("כותרת", { max: 120 }),
      text: longText("טקסט", { max: 900 }),
      image: image("תמונה גדולה"),
      points: list("נקודות", "נקודה", text("נקודה", { max: 140 }), { max: 6 }),
      button: text("טקסט הכפתור", { max: 40 }),
    }),
    process: group("איך זה עובד", {
      eyebrow: text("כותרת קטנה מעל הכותרת", { max: 60 }),
      title: text("כותרת", { max: 120 }),
      intro: longText("פתיח", { max: 300 }),
      steps: list("שלבים", "שלב", group("שלב", { title: text("כותרת", { max: 80 }), text: longText("טקסט", { max: 300 }) }), { max: 5, help: "אותם שלבים מוצגים גם בסוף עמוד צור קשר." }),
      stepLabel: text("המילה שלפני מספר השלב", { max: 20 }),
      image: image("תמונת רקע"),
    }, "האזור מוצג בדף הבית ובסוף עמוד צור קשר."),
    testimonials: group("לקוחות מספרים", {
      eyebrow: text("כותרת קטנה מעל הכותרת", { max: 60 }),
      title: text("כותרת", { max: 120 }),
      items: list("המלצות", "המלצה", group("המלצה", { name: text("שם", { max: 60 }), trip: text("איזו חופשה", { max: 80 }), text: longText("ההמלצה", { max: 500 }) }), { max: 12, help: "האזור מוצג באתר רק כשיש בו לפחות המלצה אחת. יש להוסיף המלצות אמיתיות בלבד." }),
    }),
    faq: group("שאלות נפוצות", {
      eyebrow: text("כותרת קטנה מעל הכותרת", { max: 60 }),
      title: text("כותרת", { max: 120 }),
      items: list("שאלות", "שאלה", group("שאלה", { question: text("שאלה", { max: 200 }), answer: longText("תשובה", { max: 1200 }) }), { max: 20 }),
      moreTitle: text("כרטיס ״לא מצאתם תשובה?״: כותרת", { max: 60 }),
      moreText: longText("כרטיס ״לא מצאתם תשובה?״: טקסט", { max: 200 }),
      moreButton: text("כרטיס ״לא מצאתם תשובה?״: כפתור וואטסאפ", { max: 30 }),
    }),
    seo: seo(),
  }),

  vacations: group("חופשות בעולם", {
    hero: hero(),
    types: group("סוגי חופשות", {
      eyebrow: text("כותרת קטנה מעל הכותרת", { max: 60 }),
      title: text("כותרת", { max: 120 }),
      intro: longText("פתיח", { max: 300 }),
      items: list("סוגי חופשות", "חופשה", detailCard("סוג החופשה"), { max: 9 }),
    }),
    regions: group("יעדים לפי אזור", {
      eyebrow: text("כותרת קטנה מעל הכותרת", { max: 60 }),
      title: text("כותרת", { max: 120 }),
      intro: longText("פתיח", { max: 300 }),
      items: list("אזורים", "אזור", detailCard("שם האזור"), { max: 9 }),
    }),
    corner: group("כרטיס קטן בפינת התמונה הראשית", {
      title: text("כותרת", { max: 40 }),
      image: image("תמונה"),
      button: text("טקסט הכפתור", { max: 30 }),
    }, "כרטיס שמוביל לעמוד ״יעדים והשראה״. כותרת ריקה מסתירה אותו."),
    inspiration: group("השראה", {
      title: text("כותרת", { max: 120 }),
      text: text("שורה מתחת לכותרת", { max: 160 }),
      tags: list("רעיונות", "רעיון", text("רעיון", { max: 60 }), { max: 16 }),
    }, "כל רעיון הוא כפתור שפותח את השאלון כשהרעיון כבר כתוב בו."),
    advisor: advisor(),
    seo: seo(),
  }),

  cruises: group("עולם הקרוזים", {
    hero: hero(),
    types: group("איזה קרוז מתאים לכם", {
      eyebrow: text("כותרת קטנה מעל הכותרת", { max: 60 }),
      title: text("כותרת", { max: 120 }),
      intro: longText("פתיח", { max: 300 }),
      items: list("סוגי קרוזים", "קרוז", group("קרוז", { icon: icon(), title: text("כותרת", { max: 80 }), text: longText("תיאור קצר", { max: 240 }), image: image("תמונה"), ...details() }), { max: 9 }),
    }),
    regions: group("אזורי הפלגה", {
      eyebrow: text("כותרת קטנה מעל הכותרת", { max: 60 }),
      title: text("כותרת", { max: 120 }),
      intro: longText("פתיח", { max: 300 }),
      items: list("אזורים", "אזור", detailCard("שם האזור"), { max: 9 }),
    }),
    combine: group("שילוב קרוז בטיול קיים", {
      eyebrow: text("כותרת קטנה מעל הכותרת", { max: 60 }),
      title: text("כותרת", { max: 120 }),
      text: longText("טקסט", { max: 600 }),
      image: image("תמונה"),
      portsTitle: text("כותרת רשימת הנמלים", { max: 80 }),
      ports: list("נמלי יציאה", "נמל", text("נמל", { max: 40 }), { max: 12 }),
      button: text("טקסט הכפתור", { max: 40 }),
      formChoice: text("הבחירה שמסומנת בשאלון", { max: 60, help: "הכפתור פותח את השאלון כשהבחירה הזו כבר מסומנת. צריך להיות זהה לאחת האפשרויות של ״מה מתכננים״ בעמוד צור קשר." }),
    }),
    future: group("הפלגות עתידיות", {
      title: text("כותרת", { max: 120 }),
      items: list("הפלגות", "הפלגה", group("הפלגה", {
        title: text("כותרת", { max: 120 }),
        text: longText("טקסט", { max: 400 }),
        linkLabel: text("טקסט הקישור", { max: 80 }),
        url: link("קישור לפרסום", "נפתח בלשונית חדשה. אפשר להשאיר ריק."),
      }), { max: 6 }),
    }, "מוצג ליד ״שילוב קרוז בטיול קיים״. רשימה ריקה מסתירה אותו."),
    lines: group("חברות השייט", {
      eyebrow: text("כותרת קטנה מעל הכותרת", { max: 60 }),
      title: text("כותרת", { max: 120 }),
      intro: longText("פתיח", { max: 300 }),
      items: list("חברות", "חברה", text("שם החברה", { max: 60 }), { max: 20 }),
    }),
    advisor: advisor(),
    seo: seo(),
  }),

  about: group("מי אנחנו", {
    hero: hero(),
    story: group("הסיפור שלנו", {
      eyebrow: text("כותרת קטנה מעל הכותרת", { max: 60 }),
      title: text("כותרת", { max: 120 }),
      paragraphs: list("פסקאות", "פסקה", longText("פסקה", { max: 900 }), { max: 6 }),
      image: image("תמונה רחבה בראש הכרטיס"),
      backdrop: image("תמונת רקע עדינה בכרטיס"),
    }),
    values: group("הערכים שלנו", {
      eyebrow: text("כותרת קטנה מעל הכותרת", { max: 60 }),
      title: text("כותרת", { max: 120 }),
      items: list("ערכים", "ערך", iconCard(), { max: 6, help: "אותם ערכים מוצגים גם בתחתית דף הבית, בלי הטקסט." }),
    }),
    plan: group("מה אפשר לתכנן איתנו", {
      title: text("כותרת", { max: 120 }),
    }, "מעל רצועה נעה עם השירותים. השירותים עצמם נערכים ב״שירותים נלווים״."),
    seo: seo(),
  }),

  destinations: group("יעדים והשראה", {
    hero: group("ראש העמוד", {
      title: text("כותרת ראשית", { max: 120 }),
      subtitle: longText("טקסט מתחת לכותרת", { max: 320 }),
      image: image("תמונה"),
    }),
    regions: group("אזורים", {
      title: text("כותרת", { max: 120 }),
      items: list("אזורים", "אזור", group("אזור", { title: text("שם האזור", { max: 80 }), text: longText("תיאור קצר", { max: 240 }), image: image("תמונה") }), { max: 9, help: "אזור ששמו זהה לאזור בעמוד חופשות בעולם יוביל לעמוד הפירוט שלו. אחר יוביל לשאלון." }),
    }),
    ideas: group("השראה", {
      title: text("כותרת", { max: 120 }),
      items: list("רעיונות", "רעיון", group("רעיון", { title: text("רעיון", { max: 60 }), image: image("תמונה") }), { max: 12, help: "כל רעיון פותח את השאלון כשהרעיון כבר כתוב בו." }),
    }),
    seo: seo(),
  }),

  contact: group("צור קשר", {
    hero: hero(),
    form: group("טופס התאמת חופשה", {
      eyebrow: text("כותרת קטנה מעל הכותרת", { max: 60 }),
      title: text("כותרת", { max: 120 }),
      intro: longText("פתיח", { max: 400 }),
      tripTypes: list("סוגי פנייה לבחירה", "סוג", text("סוג פנייה", { max: 60 }), { max: 8 }),
      button: text("טקסט כפתור השליחה", { max: 40 }),
      note: longText("הערה מתחת לכפתור", { max: 300 }),
    }),
    side: group("עמודת מידע", {
      title: text("כותרת", { max: 120 }),
      items: list("נקודות", "נקודה", text("נקודה", { max: 120 }), { max: 8 }),
      image: image("תמונת רקע של הרשימה"),
      directTitle: text("כותרת פנייה ישירה", { max: 80 }),
      whatsappLabel: text("אריח וואטסאפ: שורה קטנה", { max: 30 }),
      whatsappText: text("אריח וואטסאפ: שורה גדולה", { max: 40 }),
      phoneLabel: text("אריח טלפון: שורה קטנה", { max: 30 }),
    }),
    after: group("מה קורה אחרי ששולחים", {
      eyebrow: text("כותרת קטנה מעל הכותרת", { max: 60 }),
      image: image("תמונת רקע"),
    }, "השלבים עצמם נערכים בדף הבית, באזור ״איך זה עובד״."),
    seo: seo(),
  }),

  landings: group("עמודי נחיתה לקמפיינים", {
    items: list("עמודים", "עמוד", group("עמוד נחיתה", {
      title: text("שם העמוד", { max: 60, help: "השם קובע את כתובת העמוד. אחרי שמפרסמים, הכתובת המלאה מופיעה למעלה, מוכנה להעתקה למודעה." }),
      tripType: text("סוג הפנייה שנבחר מראש", { max: 60, help: "חייב להיות זהה לאחת האפשרויות בשאלה הראשונה בשאלון, למשל ״קרוז״. כך מי שמגיע מהמודעה מתחיל ישר מהשאלה השנייה." }),
      destination: text("יעד שממולא מראש", { max: 60, help: "לא חובה. למשל ״הים התיכון״." }),
      image: image("תמונה ראשית"),
      eyebrow: text("כותרת קטנה", { max: 60 }),
      headline: text("כותרת ראשית", { max: 120 }),
      subtitle: longText("טקסט מתחת לכותרת", { max: 300 }),
      reasons: list("סיבות", "סיבה", iconCard(), { max: 4 }),
      formTitle: text("כותרת מעל השאלון", { max: 80 }),
    }), { max: 20 }),
  }, "עמוד קצר לכל קמפיין בפייסבוק או באינסטגרם: בלי תפריט, עם שאלון שכבר יודע מה הגולש מחפש. העמודים לא מופיעים בגוגל."),

  ui: group("טקסטים קבועים באתר", {
    detail: group("עמודי הפירוט", {
      included: text("כותרת רשימת הדגשים", { max: 60 }),
      bestTime: text("כותרת ״מתי כדאי״", { max: 40 }),
      offerTitle: text("שאלה לפני הכפתור", { max: 80 }),
      offerButton: text("כפתור ההצעה", { max: 40, help: "אחרי הטקסט הזה יופיע שם העמוד, למשל: קבלו הצעה לאירופה." }),
      more: text("כותרת ״עמודים נוספים״", { max: 60 }),
      cruisePrefix: text("מילה לפני שם של עמוד קרוז", { max: 30, help: "מופיעה בכותרת הלשונית ובשאלון, למשל: קרוז: הים התיכון. כדאי שתהיה זהה לאחת האפשרויות של ״מה מתכננים״ בשאלון." }),
    }),
    contact: group("כפתורי יצירת קשר", {
      whatsappButton: text("כפתור וואטסאפ ברצועת ״דברו איתנו״", { max: 40 }),
    }),
    form: group("שאלון ההתאמה", {
      tripType: text("שאלה 1: מה מתכננים", { max: 60 }),
      destinationQuestion: text("שאלה 2: לאן", { max: 60 }),
      destinationOptions: list("שאלה 2: יעדים לבחירה מהירה", "יעד", text("יעד", { max: 40 }), { max: 10 }),
      notSure: text("שאלה 2: כפתור ״עוד לא החלטנו״", { max: 40 }),
      destination: text("שאלה 2: כותרת השדה החופשי", { max: 60 }),
      destinationPlaceholder: text("שאלה 2: דוגמה בשדה החופשי", { max: 80 }),
      whenQuestion: text("שאלה 3: מתי ומי נוסע", { max: 60 }),
      travelers: text("שאלה 3: מספר נוסעים", { max: 40 }),
      party: text("שאלה 3: מי נוסע", { max: 40 }),
      partyOptions: list("שאלה 3: הרכבים לבחירה", "הרכב", text("הרכב", { max: 30 }), { max: 8 }),
      dates: text("שאלה 3: מועד", { max: 40 }),
      datesPlaceholder: text("שאלה 3: דוגמה למועד", { max: 80 }),
      flexible: text("שאלה 3: גמישות בתאריכים", { max: 40 }),
      flexibleOptions: list("שאלה 3: תשובות לגמישות", "תשובה", text("תשובה", { max: 30 }), { max: 5 }),
      contactQuestion: text("שאלה 4: איך נחזור אליכם", { max: 60 }),
      name: text("שאלה 4: שם", { max: 40 }),
      phone: text("שאלה 4: טלפון", { max: 40 }),
      email: text("שאלה 4: אימייל", { max: 40 }),
      notes: text("שאלה 4: בקשות מיוחדות", { max: 40 }),
      next: text("כפתור ״המשך״", { max: 20 }),
      back: text("כפתור ״חזרה״", { max: 20 }),
      stepWord: text("המילה ״שלב״", { max: 12 }),
      ofWord: text("המילה ״מתוך״", { max: 12 }),
      sending: text("כיתוב בזמן השליחה", { max: 20 }),
      successTitle: text("כותרת אחרי שליחה", { max: 60 }),
      successText: longText("טקסט אחרי שליחה", { max: 300 }),
      successButton: text("כפתור ״לא נפתח?״", { max: 40 }),
      again: text("קישור למילוי נוסף", { max: 40 }),
      errorName: text("הודעת שגיאה: שם", { max: 80 }),
      errorPhone: text("הודעת שגיאה: טלפון", { max: 80 }),
      errorEmail: text("הודעת שגיאה: אימייל", { max: 80 }),
      errorTravelers: text("הודעת שגיאה: מספר נוסעים", { max: 80 }),
      errorOther: text("הודעת שגיאה: כל שדה אחר", { max: 80 }),
      sheet: group("הטופס המלא בעמוד צור קשר", {
        contactGroup: text("כותרת קבוצה: פרטי קשר", { max: 40 }),
        tripGroup: text("כותרת קבוצה: פרטי הנסיעה", { max: 40 }),
        name: text("שם", { max: 40 }),
        namePlaceholder: text("דוגמה בשדה השם", { max: 60 }),
        phone: text("טלפון", { max: 40 }),
        phonePlaceholder: text("דוגמה בשדה הטלפון", { max: 30 }),
        email: text("אימייל", { max: 40 }),
        emailPlaceholder: text("דוגמה בשדה האימייל", { max: 60 }),
        tripType: text("מה מתכננים", { max: 60 }),
        chooseType: text("הבחירה הריקה ברשימת סוג החופשה", { max: 40 }),
        destination: text("יעד", { max: 60 }),
        destinationPlaceholder: text("דוגמה בשדה היעד", { max: 80 }),
        travelers: text("מספר נוסעים", { max: 40 }),
        party: text("הרכב הנוסעים", { max: 40 }),
        partyPlaceholder: text("דוגמה בשדה הרכב הנוסעים", { max: 80 }),
        dates: text("מועד", { max: 40 }),
        datesPlaceholder: text("דוגמה בשדה המועד", { max: 80 }),
        flexible: text("גמישות בתאריכים", { max: 40 }),
        choose: text("הבחירה הריקה ברשימת הגמישות", { max: 40 }),
        notes: text("בקשות מיוחדות", { max: 40 }),
        notesPlaceholder: text("דוגמה בשדה הבקשות", { max: 80 }),
        notesHint: longText("הערה מתחת לבקשות", { max: 200 }),
        privacy: text("קישור למדיניות הפרטיות מתחת לכפתור", { max: 40 }),
      }, "בעמוד צור קשר כל השאלות מוצגות יחד, על התמונה. בעמודי הקמפיין השאלון נשאר שאלה אחרי שאלה."),
      whatsapp: group("ההודעה שנפתחת בוואטסאפ", {
        intro: text("שורת הפתיחה", { max: 120 }),
        name: text("כותרת: שם", { max: 30 }),
        phone: text("כותרת: טלפון", { max: 30 }),
        email: text("כותרת: אימייל", { max: 30 }),
        tripType: text("כותרת: מה מתכננים", { max: 30 }),
        destination: text("כותרת: יעד", { max: 30 }),
        travelers: text("כותרת: מספר נוסעים", { max: 30 }),
        party: text("כותרת: מי נוסע", { max: 30 }),
        dates: text("כותרת: מועד", { max: 30 }),
        flexible: text("כותרת: גמישות", { max: 30 }),
        notes: text("כותרת: בקשות מיוחדות", { max: 30 }),
      }, "ההודעה שהלקוח שולח לכם. בכל שורה מופיעה הכותרת, נקודתיים והתשובה. רק מה שמילאו נכנס להודעה."),
    }, "השאלון מוצג שאלה אחרי שאלה. כאן משנים את השאלות, את הכפתורים ואת האפשרויות לבחירה מהירה."),
    search: group("חיפוש באתר", {
      title: text("שם החיפוש (לקוראי מסך)", { max: 40 }),
      button: text("כפתור החיפוש בראש העמוד (לקוראי מסך)", { max: 30 }),
      placeholder: text("הטקסט בתוך תיבת החיפוש", { max: 80 }),
      popular: text("כותרת החיפושים הנפוצים", { max: 40 }),
      popularTerms: list("חיפושים נפוצים", "חיפוש", text("חיפוש", { max: 30 }), { max: 10 }),
      noResults: longText("כשאין תוצאות", { max: 200 }),
      offer: text("כפתור ״קבלו הצעה ל...״", { max: 30 }),
      close: text("כפתור סגירה (לקוראי מסך)", { max: 20 }),
      kindType: text("תווית: סוג חופשה", { max: 20 }),
      kindRegion: text("תווית: יעד", { max: 20 }),
      kindCruise: text("תווית: סגנון קרוז", { max: 20 }),
      kindCruiseRegion: text("תווית: אזור הפלגה", { max: 20 }),
      kindService: text("תווית: שירות", { max: 20 }),
      kindPage: text("תווית: עמוד", { max: 20 }),
      kindFaq: text("תווית: שאלה נפוצה", { max: 20 }),
      kindLine: text("תווית: חברת שייט", { max: 20 }),
    }),
    cookies: group("חלונית העוגיות", {
      title: text("כותרת", { max: 60 }),
      text: longText("טקסט", { max: 400 }),
      link: text("קישור למדיניות הפרטיות", { max: 40 }),
      accept: text("כפתור אישור", { max: 30 }),
      reject: text("כפתור דחייה", { max: 30 }),
    }),
    notFound: group("עמוד ״לא נמצא״", {
      title: text("כותרת", { max: 80 }),
      text: longText("טקסט", { max: 200 }),
      button: text("כפתור", { max: 40 }),
    }),
  }, "מילים קטנות שחוזרות בכמה מקומות באתר: כפתורים, שדות הטופס והודעות."),

  legal: group("מסמכים משפטיים", {
    privacy: legalDoc("מדיניות פרטיות"),
    accessibility: legalDoc("הצהרת נגישות"),
    labels: group("מילים קבועות במסמכים", {
      updated: text("לפני תאריך העדכון", { max: 20 }),
      businessId: text("לפני מספר העסק", { max: 30 }),
    }),
  }),
});

export type SiteContent = Infer<typeof siteModel>;
export type SectionKey = keyof SiteContent;
export type DetailItem = SiteContent["vacations"]["regions"]["items"][number];
