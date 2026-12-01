import type { PlaceDialog } from "../shared";

// Generated from the client demo data (vacation-catalog.json, details.json). Copy is verbatim; edit by hand only to fix a typo.
/** "בחרו אזור וגלו את העולם" (6 regions). */
export const regions: Record<string, PlaceDialog> = {
  "europe": {
    "id": "region-europe",
    "title": "רומא",
    "text": "לכו מהפנתאון לפיאצה נאבונה. בערב חצו את הטיבר לארוחה בטרסטוורה. אם ממשיכים לקרוז, תכננו בנפרד את ההסעה לנמל צ׳יוויטווקיה.",
    "image": {
      "src": "/images/cards/rome-portrait.webp", "alt": "", "width": 900, "height": 1200, "credit": {"author":"Wilfredor","license":"CC0","licenseUrl":"https://creativecommons.org/publicdomain/zero/1.0/deed.en","sourceUrl":"https://commons.wikimedia.org/wiki/File:Colosseum_of_Rome,_Italy.jpg"} }
  },
  "asia": {
    "id": "region-asia",
    "title": "קיוטו",
    "text": "טעמו מאכלים מקומיים בשוק נישיקי. הקדישו בוקר נוסף לאראשיאמה, לשבילי הבמבוק ולגנים שבמערב העיר.",
    "image": {
      "src": "/images/cards/kyoto-portrait.webp", "alt": "", "width": 900, "height": 1200, "credit": {"author":"Balon Greyjoy","license":"CC0","licenseUrl":"https://creativecommons.org/publicdomain/zero/1.0/deed.en","sourceUrl":"https://commons.wikimedia.org/wiki/File:20181110_Fushimi_Inari_shrine_4.jpg"} }
  },
  "america": {
    "id": "region-america",
    "title": "ניו יורק",
    "text": "שלבו הליכה בהיי ליין עם צ׳לסי מרקט. ביום נוסף בחרו בין סנטרל פארק למוזיאון המטרופוליטן. כדאי לרכז כל יום בשכונות סמוכות.",
    "image": {
      "src": "/images/cards/owner/region-america.webp",
      "alt": "",
      "width": 1086,
      "height": 1448,
      "credit": { "author": "owner", "license": "owner" }
    }
  },
  "middle-east": {
    "id": "region-middle-east",
    "title": "דובאי",
    "text": "גלו את מגדלי הרוח של אל־פהידי, חצו את דובאי קריק בסירת אברה והמשיכו לשוק התבלינים בדיירה. בקיץ שמרו את ההליכות לשעות הקרירות.",
    "image": {
      "src": "/images/cards/owner/region-middle-east.webp",
      "alt": "",
      "width": 1086,
      "height": 1448,
      "credit": { "author": "owner", "license": "owner" }
    }
  },
  "oceania": {
    "id": "region-oceania",
    "title": "סידני וקווינסטאון",
    "text": "בסידני הפליגו במעבורת למנלי לתצפית על בית האופרה. אם מוסיפים את ניו זילנד, כדאי להקדיש רצף ימים נפרד לאגמים ולהרים סביב קווינסטאון.",
    "image": {
      "src": "/images/cards/owner/region-oceania.webp",
      "alt": "",
      "width": 1086,
      "height": 1448,
      "credit": { "author": "owner", "license": "owner" }
    }
  },
  "africa": {
    "id": "region-africa",
    "title": "קייפטאון",
    "text": "שמרו יום בהיר לתצפית מהר השולחן ובקרו בגני קירסטנבוש. לשילוב ספארי בחרו שמורה לפי עונת הנסיעה וזמן המעבר הזמין.",
    "image": {
      "src": "/images/cards/capetown-portrait.webp", "alt": "", "width": 900, "height": 1200, "credit": {"author":"South African Tourism from South Africa","license":"CC BY 2.0","licenseUrl":"https://creativecommons.org/licenses/by/2.0","sourceUrl":"https://commons.wikimedia.org/wiki/File:Table_Mountain_from_Blouberg,_South_Africa_(4028515275).jpg"} }
  }
};

/** "השראה לחופשה הבאה שלכם" (6 ideas). */
export const inspiration: Record<string, PlaceDialog> = {
  "boutique": {
    "id": "region-boutique",
    "title": "פרובאנס",
    "text": "בחרו מלון קטן בלוברון כבסיס לטיולים בגורד וברוסיון. אם פריחת הלבנדר היא מטרת הנסיעה, בדקו את מצב השדות לקראת ההגעה.",
    "image": {
      "src": "/images/cards/provence-portrait.webp", "alt": "", "width": 900, "height": 1200, "credit": {"author":"dronepicr","license":"CC BY 2.0","licenseUrl":"https://creativecommons.org/licenses/by/2.0","sourceUrl":"https://commons.wikimedia.org/wiki/File:Lavender_field_in_Provence,_France_(51695613559).jpg"} }
  },
  "nature": {
    "id": "region-nature",
    "title": "מערב נורווגיה",
    "text": "טיילו ברובע בריגן בברגן והמשיכו לאזור פלאם. שלבו שייט בנרייפיורד או נסיעה ברכבת נופית ותאמו בין זמני התחבורה.",
    "image": {
      "src": "/images/cards/fjord-norway-portrait.webp", "alt": "", "width": 900, "height": 1200, "credit": {"author":"sergei.gussev","license":"CC BY 2.0","licenseUrl":"https://creativecommons.org/licenses/by/2.0","sourceUrl":"https://commons.wikimedia.org/wiki/File:N%C3%A6r%C3%B8yfjord_-_49534444502.jpg"} }
  },
  "city-night": {
    "id": "region-city-night",
    "title": "טוקיו",
    "text": "התחילו בערב בשיבויה והתרחקו ממעבר החצייה לרחובות האוכל הצדדיים. בערב אחר בקרו בשינג׳וקו ובדקו מתי יוצאת הרכבת האחרונה.",
    "image": {
      "src": "/images/cards/tokyo-night-portrait.webp", "alt": "", "width": 900, "height": 1200, "credit": {"author":"Syced","license":"CC0","licenseUrl":"https://creativecommons.org/publicdomain/zero/1.0/deed.en","sourceUrl":"https://commons.wikimedia.org/wiki/File:Shibuya_crossing_at_night.jpg"} }
  },
  "cruise-city": {
    "id": "region-cruise-city",
    "title": "ברצלונה לפני ההפלגה",
    "text": "שלבו ביקור בסגרדה פמיליה עם הליכה ברובע הגותי. לילה בעיר לפני ההפלגה משאיר זמן לבילוי ולנסיעה לטרמינל הנכון.",
    "image": {
      "src": "/images/cards/barcelona-portrait.webp", "alt": "", "width": 900, "height": 1200, "credit": {"author":"Alvesgaspar","license":"CC BY-SA 4.0","licenseUrl":"https://creativecommons.org/licenses/by-sa/4.0","sourceUrl":"https://commons.wikimedia.org/wiki/File:Sagrada_Familia_March_2015-14a.jpg"} }
  },
  "islands": {
    "id": "region-islands",
    "title": "כרתים",
    "text": "טיילו בנמל הוונציאני של חאניה ובסמטאות שמאחוריו. הקדישו יום לחוף באזור הלינה ועצרו בדרך בכפר לארוחה מקומית.",
    "image": {
      "src": "/images/vacation/beach/beach-greece.webp",
      "alt": "",
      "width": 960,
      "height": 640,
      "credit": {
        "author": "dronepicr",
        "license": "CC BY 2.0",
        "licenseUrl": "https://creativecommons.org/licenses/by/2.0/deed.en",
        "sourceUrl": "https://commons.wikimedia.org/wiki/File:Balos_Beach_on_Crete,_Greece.jpg"
      }
    }
  },
  "winter": {
    "id": "region-winter",
    "title": "לפלנד",
    "text": "ברובניימי אפשר לחבר הליכה מודרכת בשלג לביקור בארקטיקום. אם יוצאים לצפות בזוהר הצפוני, השאירו ערב גמיש בהתאם לעננות ולתנאים.",
    "image": {
      "src": "/images/cards/owner/inspiration-winter.webp",
      "alt": "",
      "width": 1086,
      "height": 1448,
      "credit": { "author": "owner", "license": "owner" }
    }
  }
};
