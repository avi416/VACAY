import type { VacationDialog } from "../shared";

// The client's own texts and order (update of 2026-12-02), verbatim; edit by hand only to fix a typo.
export const dialog: VacationDialog = {
  "id": "vacation-city",
  "title": "לגלות ערים, תרבויות וטעמים חדשים",
  "intro": "חופשה עירונית היא הזדמנות ליהנות מאדריכלות, היסטוריה וקולינריה, לשוטט בשווקים ולגלות איך העיר מתעוררת בערב.",
  "request": "חופשה עירונית",
  "cards": [
    {
      "id": "greece",
      "titleHe": "יוון · אתונה וסלוניקי",
      "titleEn": "Greece · Athens & Thessaloniki",
      "summary": "יוון מציעה חופשה עירונית שמחברת בין עבר עשיר לקצב חיים פתוח ושמח.",
      "more": {
        "text": "אתונה משלבת ארכיאולוגיה ושכונות מלאות ברים ואמנות רחוב. סלוניקי מוסיפה טיילת מול הים, שווקים צבעוניים ותרבות קולינרית שוקקת.",
        "sources": [
          {
            "label": "visitgreece.gr",
            "href": "https://www.visitgreece.gr/inspirations/neighbourhoods-in-athens"
          }
        ]
      },
      "image": {
        "src": "/images/vacation/city/greece.webp",
        "alt": "יוון · אתונה וסלוניקי",
        "width": 960,
        "height": 675,
        "credit": {
          "author": "Steve Swayne",
          "license": "CC BY 2.0",
          "licenseUrl": "https://creativecommons.org/licenses/by/2.0",
          "sourceUrl": "https://commons.wikimedia.org/wiki/File:The_Parthenon_in_Athens.jpg"
        }
      }
    },
    {
      "id": "france",
      "titleHe": "צרפת · פריז",
      "titleEn": "France · Paris",
      "summary": "צרפת מציעה חופשה עירונית אלגנטית ומלאת סטייל. פריז מרכזת את כל הקסם הזה: מוזיאונים גדולים לצד גלריות קטנות, שווקים ומאפיות, שדרות נעימות להליכה ואווירה שמשלבת רומנטיקה עם קצב עירוני חי.",
      "more": {
        "text": "בחרו אגף אחד בלובר כדי להותיר זמן לטיול עד פונט נף. ביום נוסף עלו למונמארטר, עצרו מול סקרה קר והתרחקו מעט מהכיכר המרכזית אל הרחובות הצדדיים. לשעות הערב אפשר לשמור שיט על הסן.",
        "sources": [
          {
            "label": "parisjetaime.com",
            "href": "https://parisjetaime.com/eng/article/the-essentials-a264"
          }
        ]
      },
      "image": {
        "src": "/images/vacation/city/paris-sunset.webp",
        "alt": "צרפת · פריז",
        "width": 900,
        "height": 1200,
        "credit": {
          "author": "Matthias Süßen",
          "license": "CC BY-SA 4.0",
          "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
          "sourceUrl": "https://commons.wikimedia.org/wiki/File:Paris_-_tour_Eiffel_-_2026-09-15_18-21-47_011.jpg"
        }
      }
    },
    {
      "id": "spain",
      "titleHe": "ספרד · ברצלונה ומדריד",
      "titleEn": "Spain · Barcelona & Madrid",
      "summary": "ספרד מציעה חופשה עירונית מלאת חום, תנועה וקולינריה שממשיכה עד מאוחר.",
      "more": {
        "text": "ברצלונה משלבת אדריכלות ייחודית, שכונות חיות וקרבה לים. מדריד מביאה שדרות רחבות, מוזיאונים מעולים, כיכרות שוקקות ואווירה מקומית חמה.",
        "sources": [
          {
            "label": "spain.info",
            "href": "https://www.spain.info/en/places-of-interest/sagrada-familia/"
          }
        ]
      },
      "image": {
        "src": "/images/vacation/city/spain.webp",
        "alt": "ספרד · ברצלונה ומדריד",
        "width": 960,
        "height": 720,
        "credit": {
          "author": "essetefano",
          "license": "CC BY 3.0",
          "licenseUrl": "https://creativecommons.org/licenses/by/3.0",
          "sourceUrl": "https://commons.wikimedia.org/wiki/File:Parc_guell_-_panoramio.jpg"
        }
      }
    },
    {
      "id": "italy",
      "titleHe": "איטליה · רומא, מילאנו ופירנצה",
      "titleEn": "Italy · Rome, Milan & Florence",
      "summary": "איטליה מציעה חופשה עירונית עשירה בחושים ובאופי.",
      "more": {
        "text": "רומא מפגישה רחובות היסטוריים וכיכרות שוקקות עם קצב חיים תוסס, מילאנו מביאה אופנה, עיצוב ואנרגיה עירונית עדכנית, ופירנצה מוסיפה אמנות רנסנס, סמטאות אינטימיות וקסם מקומי חם.",
        "sources": [
          {
            "label": "italia.it",
            "href": "https://www.italia.it/en/tuscany/florence/things-to-do/florence-historic-center"
          }
        ]
      },
      "image": {
        "src": "/images/vacation/city/italy.webp",
        "alt": "איטליה · רומא, מילאנו ופירנצה",
        "width": 960,
        "height": 673,
        "credit": {
          "author": "FeaturedPics",
          "license": "CC BY-SA 4.0",
          "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
          "sourceUrl": "https://commons.wikimedia.org/wiki/File:Colosseo_2020.jpg"
        }
      }
    },
    {
      "id": "hungary",
      "titleHe": "הונגריה · בודפשט",
      "titleEn": "Hungary · Budapest",
      "summary": "הונגריה מציעה חופשה עירונית עשירה ומגוונת, ובודפשט מחברת בין בודה הרגועה והקלאסית לפשט התוססת והמלאה תנועה.",
      "more": {
        "text": "ארכיטקטורה מרשימה, מרחצאות חמים, בתי קפה וברים, וסצנת ברים יצירתית שנותנת לעיר קצב משלה.",
        "sources": [
          {
            "label": "visithungary.com",
            "href": "https://visithungary.com/documents/0/01/01d/01d66268adcde6d5c7a2c9fececf80167c6c26e.pdf"
          }
        ]
      },
      "image": {
        "src": "/images/vacation/city/hungary-portrait.webp",
        "alt": "הונגריה · בודפשט",
        "width": 900,
        "height": 1200,
        "credit": {
          "author": "Kilyann Le Hen",
          "license": "CC BY 4.0",
          "licenseUrl": "https://creativecommons.org/licenses/by/4.0",
          "sourceUrl": "https://commons.wikimedia.org/wiki/File:Hungarian_Parliament_Building_from_across_the_Danube%2C_2025-01-11.jpg"
        }
      }
    },
    {
      "id": "czechia",
      "titleHe": "צ׳כיה · פראג",
      "titleEn": "Czechia · Prague",
      "summary": "צ'כיה מציעה חופשה עירונית מלאת אווירה ורומנטיקה. פראג מרכזת את היופי הזה בכל פינה.",
      "more": {
        "text": "שוטטות רגלית בין גשר קארל לעיר העתיקה, בתי קפה ומסעדות מקומיות, תרבות עשירה וקצב נעים שמזמין לעצור וליהנות מכל רגע.",
        "sources": [
          {
            "label": "visitczechia.com",
            "href": "https://www.visitczechia.com/en-us/things-to-do/places/landmarks/urban-architecture/a-prague-in-two-days"
          }
        ]
      },
      "image": {
        "src": "/images/vacation/city/czechia-portrait.webp",
        "alt": "צ׳כיה · פראג",
        "width": 895,
        "height": 1193,
        "credit": {
          "author": "Peter K Burian",
          "license": "CC BY-SA 4.0",
          "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
          "sourceUrl": "https://commons.wikimedia.org/wiki/File:Charles_Bridge_%28Karl%C5%AFv_most%29%2C_Vltava_River%2C_Prague%2C_2015.jpg"
        }
      }
    },
    {
      "id": "austria",
      "titleHe": "אוסטריה · וינה",
      "titleEn": "Austria · Vienna",
      "summary": "אוסטריה מביאה חופשה עירונית מעודנת ועשירה בתרבות. וינה מחברת בין הוד היסטורי לחיי עיר מודרניים: מוזיאונים וארמונות מרהיבים, פארקים מטופחים, בתי קפה קלאסיים וקצב נעים שמאפשר ליהנות מכל רגע בעיר.",
      "more": {
        "text": "הקדישו חצי יום לארמון ולשבילי הגנים של שנברון. ביום נוסף שלבו מוזיאון אחד ברובע המוזיאונים עם הפסקה בבית קפה וינאי, לצד פרוסת שטרודל ועיתון.",
        "sources": [
          {
            "label": "wien.info",
            "href": "https://www.wien.info/en/recommendations/typical-vienna"
          }
        ]
      },
      "image": {
        "src": "/images/vacation/city/austria.webp",
        "alt": "אוסטריה · וינה",
        "width": 960,
        "height": 656,
        "credit": {
          "author": "C.Stadler/Bwag",
          "license": "CC BY-SA 4.0",
          "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
          "sourceUrl": "https://commons.wikimedia.org/wiki/File:Wien_-_Schloss_Sch%C3%B6nbrunn.JPG"
        }
      }
    },
    {
      "id": "poland",
      "titleHe": "פולין · ורשה וקרקוב",
      "titleEn": "Poland · Warsaw & Kraków",
      "summary": "פולין מציעה חופשה עירונית מפתיעה ומשתלמת במיוחד. בין גורדי שחקים, קולינריה עכשווית ורובע עתיק משוחזר.",
      "more": {
        "text": "קרקוב מוסיפה כיכר מרכזית יפהפייה, סמטאות היסטוריות, תרבות עשירה ואווירה אירופית חמה.",
        "sources": [
          {
            "label": "poland.travel",
            "href": "https://www.poland.travel/en/historic-center-of-krakow/"
          }
        ]
      },
      "image": {
        "src": "/images/vacation/city/poland.webp",
        "alt": "פולין · ורשה וקרקוב",
        "width": 960,
        "height": 654,
        "credit": {
          "author": "Jorge Lascar",
          "license": "CC BY 2.0",
          "licenseUrl": "https://creativecommons.org/licenses/by/2.0",
          "sourceUrl": "https://commons.wikimedia.org/wiki/File:Sukiennice_and_Main_Market_Square_Krakow_Poland.JPG"
        }
      }
    },
    {
      "id": "germany",
      "titleHe": "גרמניה · ברלין ומינכן",
      "titleEn": "Germany · Berlin & Munich",
      "summary": "גרמניה מציעה חופשה עירונית מגוונת עם שתי ערים שכל אחת מביאה אופי אחר.",
      "more": {
        "text": "שילוב היסטוריה מרתקת, אמנות רחוב, שווקים וחיי לילה תוססים, לכיכרות מרשימות, פארקים ירוקים, תרבות בווארית מסורתית ואיכות חיים אירופית גבוהה במיוחד.",
        "sources": [
          {
            "label": "germany.travel",
            "href": "https://www.germany.travel/en/cities-culture/berlin.html"
          }
        ]
      },
      "image": {
        "src": "/images/vacation/city/germany.webp",
        "alt": "גרמניה · ברלין ומינכן",
        "width": 960,
        "height": 640,
        "credit": {
          "author": "Thomas Wolf, www.foto-tw.de",
          "license": "CC BY-SA 3.0",
          "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0",
          "sourceUrl": "https://commons.wikimedia.org/wiki/File:Brandenburger_Tor_abends.jpg"
        }
      }
    },
    {
      "id": "uae",
      "titleHe": "איחוד האמירויות · אבו דאבי ודובאי",
      "titleEn": "United Arab Emirates · Abu Dhabi & Dubai",
      "summary": "חופשה בקנה מידה גדול ומלאת הפתעות: גורדי שחקים מסחררים, קניונים ענקיים, חופים וקצב חיים מסעיר.",
      "more": {
        "text": "לצד פאר אדריכלי, מוזיאונים מרהיבים, טיילות רחבות ואווירה יוקרתית ורגועה.",
        "sources": [
          {
            "label": "visitabudhabi.ae",
            "href": "https://visitabudhabi.ae/en/things-to-do/itineraries/one-day-abu-dhabi-landmark-architecture-tour"
          }
        ]
      },
      "image": {
        "src": "/images/vacation/city/uae.webp",
        "alt": "איחוד האמירויות · אבו דאבי ודובאי",
        "width": 960,
        "height": 640,
        "credit": {
          "author": "Norlando Pobre",
          "license": "CC BY 2.0",
          "licenseUrl": "https://creativecommons.org/licenses/by/2.0",
          "sourceUrl": "https://commons.wikimedia.org/wiki/File:Dubai_Marina_Skyline.jpg"
        }
      }
    },
    {
      "id": "usa",
      "titleHe": "ארצות הברית · ניו יורק",
      "titleEn": "United States · New York City",
      "summary": "קצב מסחרר ועוצמה בלתי נגמרת. ניו יורק מציעה חוויה תוססת: שכונות שלכל אחת יש עולם בפני עצמו, תיאטראות ומוזיאונים, פארקים עירוניים וקולינריה מכל העולם. אווירה שמרגשת כל פעם מחדש, מבוקר ועד לילה.",
      "more": {
        "text": "לכו בשביל הולכי הרגל של גשר ברוקלין והמשיכו לפארק גשר ברוקלין ולרחובות דמבו. בחרו יום אחר לסנטרל פארק ולמוזיאון במנהטן, כך שלא תבלו את רוב היום בנסיעות.",
        "sources": [
          {
            "label": "brooklynbridgepark.org",
            "href": "https://brooklynbridgepark.org/plan-your-visit/"
          }
        ]
      },
      "image": {
        "src": "/images/vacation/city/usa-portrait.webp",
        "alt": "ארצות הברית · ניו יורק",
        "width": 480,
        "height": 640,
        "credit": {
          "author": "Christian David",
          "license": "CC BY-SA 4.0",
          "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
          "sourceUrl": "https://commons.wikimedia.org/wiki/File:Brooklyn_Bridge_and_the_Lower_Manhattan_skyline_from_Pebble_Beach%2C_New_York.jpg"
        }
      }
    }
  ]
};
