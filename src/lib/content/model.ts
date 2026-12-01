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
  { value: "award", label: "אות הצטיינות" },
  { value: "building", label: "בניין מלון" },
] as const;
export type IconName = (typeof iconOptions)[number]["value"];

const icon = () => select("אייקון", iconOptions);

const hero = (label = "ראש העמוד") => group(label, {
  title: longText("כותרת ראשית", { max: 120, help: "ירידת שורה נשמרת באתר: כך קובעים איפה הכותרת נשברת לשתי שורות." }),
  subtitle: longText("טקסט מתחת לכותרת", { max: 320 }),
  image: image("תמונת רקע", "תמונה רחבה ואיכותית. מומלץ רוחב של 2000 פיקסלים לפחות."),
});

const seo = () => group("קידום בגוגל (SEO)", {
  title: text("כותרת העמוד בתוצאות החיפוש", { max: 70, help: "עד 60 תווים בערך. כך העמוד ייראה בגוגל." }),
  description: longText("תיאור העמוד בתוצאות החיפוש", { max: 170, help: "משפט או שניים, עד 160 תווים." }),
}, "הטקסטים האלה מוצגים בגוגל ובשיתוף בוואטסאפ ובפייסבוק, ולא בעמוד עצמו.");

const iconCard = () => group("כרטיס", { icon: icon(), title: text("כותרת", { max: 80 }), text: longText("טקסט", { max: 300 }) });
/** Fields of the detail page that opens when a card is clicked. Its address is made from the card's name. */
const details = () => ({
  heroImage: image("חלון התוכן: תמונה ראשית", "התמונה הגדולה בחלון שנפתח מהכרטיס. אם לא מעלים כאן תמונה, תוצג תמונת הכרטיס."),
  lead: longText("חלון התוכן: כותרת", { max: 400, help: "לחיצה על הכרטיס באתר פותחת חלון תוכן. כאן כותבים את מה שיופיע בו." }),
  body: longText("חלון התוכן: הטקסט", { max: 4000, help: "כדי להתחיל פסקה חדשה משאירים שורה ריקה." }),
  highlights: list("חלון התוכן: דגשים", "דגש", text("דגש", { max: 140 }), { max: 8 }),
  bestTime: text("חלון התוכן: מתי כדאי לנסוע", { max: 160 }),
  gallery: list("חלון התוכן: תמונות נוספות", "תמונה", image("תמונה"), { max: 6 }),
});
const detailCard = (nameLabel = "שם") => group("כרטיס", { title: text(nameLabel, { max: 80 }), text: longText("תיאור קצר", { max: 240 }), image: image("תמונה"), ...details() });

const legalDoc = (label: string) => group(label, {
  nav: text("שם בשורת הקישורים בראש העמוד", { max: 40 }),
  title: text("כותרת המסמך", { max: 120 }),
  updated: text("תאריך עדכון", { max: 80, help: "למשל: נובמבר 2026. ריק מסתיר את השורה." }),
  intro: longText("פתיח", { max: 3000 }),
  sections: list("פרקים", "פרק", group("פרק", {
    heading: text("כותרת הפרק", { max: 160 }),
    body: longText("תוכן הפרק", { max: 20000, help: "שורה ריקה מפרידה בין פסקאות. שורה שמתחילה ב־״- ״ היא נקודה ברשימה. שורות עם ״ | ״ הן טבלה (השורה הראשונה היא הכותרת). **מודגש**. קישור: [טקסט](כתובת). {{English text}} שומר על מקומו של ביטוי באנגלית בתוך משפט בעברית (קישור באנגלית נשמר כך מעצמו). `כתובת` מוצגת משמאל לימין." }),
  }), { max: 40 }),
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
      vacations: text("חופשות בארץ ובעולם", { max: 30 }),
      cruises: text("עולם הקרוזים", { max: 30 }),
      contact: text("צור קשר", { max: 30 }),
    }),
    footer: group("תחתית האתר", {
      legalLabel: text("קישור למידע המשפטי", { max: 40, help: "עמוד אחד עם מדיניות הפרטיות, הצהרת הנגישות והעדפות העוגיות." }),
      rights: text("שורת זכויות יוצרים", { max: 80 }),
      creditLabel: text("טקסט הקרדיט", { max: 40 }),
      credit: text("שם הסטודיו (לקוראי מסך)", { max: 80 }),
      privacyLabel: text("כותרת מדיניות הפרטיות בעמוד המידע המשפטי", { max: 40 }),
      accessibilityLabel: text("כותרת הצהרת הנגישות בעמוד המידע המשפטי", { max: 40 }),
      cookiesLabel: text("כפתור העדפות העוגיות", { max: 40 }),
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
  }, "השירותים מוצגים ברצועה הנעה בדף הבית. לחיצה על שירות פותחת חלון תוכן משלו."),

  home: group("דף הבית", {
    hero: group("ראש העמוד", {
      title: longText("כותרת ראשית", { max: 120, help: "ירידת שורה נשמרת באתר: כך קובעים איפה הכותרת נשברת לשתי שורות." }),
      subtitle: longText("טקסט מתחת לכותרת", { max: 320 }),
      image: image("תמונת רקע", "תמונה רחבה ואיכותית. מומלץ רוחב של 2000 פיקסלים לפחות."),
      slides: list("תמונות נוספות שמתחלפות ברקע", "תמונה", image("תמונה"), { max: 5, help: "תמונת הרקע מוצגת ראשונה, ואחריה התמונות האלה לפי הסדר." }),
    }),
    worlds: group("שני הכרטיסים בתמונה הראשית", {
      vacations: group("כרטיס חופשות", { title: text("כותרת", { max: 40 }), image: image("תמונה"), button: text("טקסט הכפתור", { max: 30 }) }),
      cruises: group("כרטיס קרוזים", { title: text("כותרת", { max: 40 }), image: image("תמונה"), button: text("טקסט הכפתור", { max: 30 }) }),
    }),
    destinations: group("יעדים נבחרים", {
      title: text("כותרת", { max: 120 }),
      intro: longText("פתיח", { max: 300 }),
      items: list("יעדים", "יעד", group("כרטיס", { title: text("שם היעד", { max: 80 }), text: longText("תיאור קצר", { max: 240 }), image: image("תמונה") }), { max: 12, help: "כרטיס ששמו זהה לשם של חופשה, אזור או קרוז מהעמודים האחרים יוביל לעמוד הפירוט שלהם. כרטיס אחר יוביל לצור קשר." }),
    }),
    story: group("נעים להכיר", {
      title: text("כותרת", { max: 120 }),
      text: longText("טקסט", { max: 1200, help: "שורה ריקה מתחילה פסקה חדשה." }),
      image: image("תמונה רחבה מתחת לטקסט"),
    }),
    servicesTitle: text("כותרת מעל רצועת השירותים", { max: 80, help: "השירותים עצמם נערכים ב״שירותים נלווים״." }),
    why: group("למה לבחור בנו", {
      title: text("כותרת", { max: 120 }),
      text: longText("טקסט", { max: 900 }),
      points: list("נקודות", "נקודה", text("נקודה", { max: 140 }), { max: 6 }),
      button: text("טקסט הכפתור", { max: 40 }),
    }),
    faq: group("שאלות נפוצות", {
      title: text("כותרת", { max: 120 }),
      items: list("שאלות", "שאלה", group("שאלה", { question: text("שאלה", { max: 200 }), answer: longText("תשובה", { max: 1200 }) }), { max: 20 }),
    }),
    values: group("הערכים שלנו", {
      items: list("ערכים", "ערך", iconCard(), { max: 6 }),
    }, "שורת הערכים בתחתית דף הבית."),
    seo: seo(),
  }),

  vacations: group("חופשות בארץ ובעולם", {
    hero: hero(),
    types: group("סוגי חופשות", {
      title: text("כותרת", { max: 120 }),
      intro: longText("פתיח", { max: 300 }),
      items: list("סוגי חופשות", "חופשה", detailCard("סוג החופשה"), { max: 9 }),
    }),
    israel: group("חופשות בארץ", {
      title: text("כותרת", { max: 120 }),
      intro: longText("פתיח", { max: 300 }),
      items: list("יעדים", "יעד", detailCard("שם היעד"), { max: 9 }),
    }, "כל יעד פותח חלון תוכן. יעד בלי תמונה מוצג על רקע כחול. רשימה ריקה מסתירה את האזור."),
    regions: group("יעדים לפי אזור", {
      title: text("כותרת", { max: 120 }),
      intro: longText("פתיח", { max: 300 }),
      items: list("אזורים", "אזור", detailCard("שם האזור"), { max: 9 }),
    }),
    showcase: group("כרטיס היעדים בפינת התמונה הראשית", {
      button: text("טקסט הכפתור", { max: 30 }),
      items: list("יעדים", "יעד", group("יעד", { name: text("שם היעד", { max: 40 }), image: image("תמונה") }), { max: 8 }),
    }, "התמונות והשמות מתחלפים אחד אחרי השני. לחיצה על הכרטיס פותחת את השאלון כשחופשה בחו״ל כבר מסומנת. רשימה ריקה מסתירה את הכרטיס."),
    inspiration: group("השראה", {
      title: text("כותרת", { max: 120 }),
      intro: longText("פתיח", { max: 300 }),
      items: list("סגנונות", "סגנון", detailCard("שם הסגנון"), { max: 9 }),
    }, "כל סגנון פותח חלון תוכן."),
    testimonials: group("המלצות", {
      title: text("כותרת", { max: 120 }),
      items: list("המלצות", "המלצה", group("המלצה", { name: text("שם", { max: 60 }), trip: text("איזו חופשה", { max: 80 }), text: longText("ההמלצה", { max: 500 }) }), { max: 12, help: "האזור מוצג באתר רק כשיש בו לפחות המלצה אחת. יש להוסיף המלצות אמיתיות בלבד." }),
    }),
    invite: group("הזמנה לשאלון בסוף העמוד", {
      title: text("כותרת", { max: 80 }),
      button: text("כפתור", { max: 30 }),
    }, "מוצגת בסוף עמוד החופשות, וגם בסוף מי אנחנו, השירותים ועמודי הפירוט. הכפתור פותח את השאלון כשחופשה בחו״ל כבר מסומנת."),
    seo: seo(),
  }),

  cruises: group("עולם הקרוזים", {
    hero: hero(),
    ships: group("אוניות מומלצות", {
      title: text("כותרת", { max: 120 }),
      intro: longText("פתיח", { max: 300 }),
      button: text("טקסט הכפתור בכרטיס שבפינת התמונה הראשית", { max: 30 }),
      items: list("אוניות", "אונייה", group("אונייה", { name: text("שם האונייה", { max: 40 }), text: longText("תיאור קצר", { max: 240 }), image: image("תמונה"), ...details() }), { max: 8 }),
    }, "האוניות מתחלפות בכרטיס שבפינת התמונה הראשית, ומוצגות גם כשורת כרטיסים שכל אחד מהם פותח חלון תוכן. רשימה ריקה מסתירה את שניהם."),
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
      button: text("טקסט הכפתור", { max: 40 }),
      formChoice: text("הבחירה שמסומנת בשאלון", { max: 60, help: "הכפתור פותח את השאלון כשהבחירה הזו כבר מסומנת. צריך להיות זהה לאחת האפשרויות של ״מה מתכננים״ בעמוד צור קשר." }),
    }),
    future: group("הפלגות עתידיות", {
      title: text("כותרת", { max: 120 }),
      intro: text("שורה מתחת לכותרת", { max: 160 }),
      items: list("הפלגות", "הפלגה", group("הפלגה", {
        title: text("כותרת", { max: 120 }),
        text: longText("טקסט", { max: 400 }),
        linkLabel: text("טקסט הקישור", { max: 80 }),
        url: link("קישור לפרסום", "נפתח בלשונית חדשה. אפשר להשאיר ריק."),
      }), { max: 6 }),
    }, "מוצג אחרי ״שילוב קרוז בטיול קיים״. רשימה ריקה מסתירה אותו."),
    lines: group("חברות השייט", {
      title: text("כותרת", { max: 120 }),
      intro: longText("פתיח", { max: 300 }),
      companies: list("חברות", "חברה", group("חברה", {
        name: text("שם החברה", { max: 60 }),
        logo: image("לוגו", "לוגו על רקע שקוף או לבן. בלי לוגו יוצג שם החברה."),
        url: link("קישור לאתר הרשמי", "נפתח בלשונית חדשה. אפשר להשאיר ריק."),
      }), { max: 20 }),
    }),
    tips: group("טיפים לקרוז הראשון", {
      title: text("כותרת", { max: 120 }),
      intro: text("שורה מתחת לכותרת", { max: 160 }),
      items: list("טיפים", "טיפ", group("טיפ", { title: text("כותרת", { max: 80 }), text: longText("טקסט", { max: 300 }) }), { max: 12 }),
    }, "רשימה ריקה מסתירה את האזור."),
    invite: group("הזמנה לשאלון בסוף העמוד", {
      title: text("כותרת", { max: 80 }),
      button: text("כפתור", { max: 30 }),
    }, "בעמודי הקרוזים היא מחליפה את ההזמנה הכללית שבראש התחתית, והכפתור פותח את השאלון כשקרוז כבר מסומן. כותרת ריקה מציגה את ההזמנה הכללית."),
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
      image: image("תמונת רקע של הרשימה"),
      directTitle: text("כותרת פנייה ישירה", { max: 80 }),
      whatsappLabel: text("אריח וואטסאפ: שורה קטנה", { max: 30 }),
      whatsappText: text("אריח וואטסאפ: שורה גדולה", { max: 40 }),
      phoneLabel: text("אריח טלפון: שורה קטנה", { max: 30 }),
    }),
    quick: group("פנייה מהירה לפי נושא", {
      title: text("כותרת", { max: 120 }),
      intro: longText("פתיח", { max: 300 }),
      topicLabel: text("המילה שלפני הנושא בהודעה", { max: 20, help: "ההודעה בוואטסאפ: הודעת הפתיחה מההגדרות, ובשורה הבאה המילה הזו והנושא." }),
      topics: list("נושאים", "נושא", text("נושא", { max: 40 }), { max: 12 }),
    }, "כל נושא הוא כפתור שפותח את וואטסאפ עם הנושא כבר בהודעה. רשימה ריקה מסתירה את האזור."),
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
    detail: group("חלונות התוכן", {
      included: text("כותרת רשימת הדגשים", { max: 60 }),
      bestTime: text("כותרת ״מתי כדאי״", { max: 40 }),
      talk: text("כפתור הוואטסאפ בתחתית החלון", { max: 40, help: "אחרי הטקסט הזה יופיע שם הקטגוריה, למשל: דברו איתנו על אירופה." }),
      topicLabel: text("המילה שלפני הנושא בהודעת הוואטסאפ", { max: 20 }),
      back: text("כפתור החזרה", { max: 40 }),
      close: text("כפתור הסגירה (לקוראי מסך)", { max: 40 }),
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
        dataNote: longText("משפט על השימוש בפרטים (בטלפון, מעל הכפתור)", { max: 300 }),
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

  legal: group("מידע משפטי", {
    title: text("כותרת העמוד", { max: 160 }),
    notice: longText("הערה בראש העמוד", { max: 400, help: "ריק מסתיר את ההערה." }),
    back: text("קישור החזרה לדף הבית", { max: 40 }),
    terms: legalDoc("תנאי שימוש"),
    privacy: legalDoc("מדיניות פרטיות"),
    accessibility: legalDoc("הצהרת נגישות"),
    licenses: legalDoc("רישיונות וקרדיטים"),
    labels: group("מילים קבועות במסמכים", {
      updated: text("לפני תאריך העדכון", { max: 40 }),
    }),
  }, "כל המסמכים מוצגים בעמוד אחד, /legal. מדיניות הפרטיות זמינה גם בכתובת /legal#privacy-policy והצהרת הנגישות בכתובת /legal#accessibility-statement."),
});

export type SiteContent = Infer<typeof siteModel>;
export type SectionKey = keyof SiteContent;
export type DetailItem = SiteContent["vacations"]["regions"]["items"][number];
