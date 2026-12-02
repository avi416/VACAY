import type { VacationDialog } from "../shared";

// The client's own texts and order (update of 2026-12-02), verbatim; edit by hand only to fix a typo.
export const dialog: VacationDialog = {
  "id": "vacation-family",
  "title": "כי הזיכרונות הכי יפים נוצרים ביחד",
  "intro": "חופשה שמתאימה לכל המשפחה, עם שילוב נכון בין אטרקציות לילדים, בילויים לבני נוער וזמן מנוחה להורים.",
  "request": "חופשה משפחתית",
  "noteTitle": "כל משפחה והחופשה שלה.",
  "note": "נתאים את החופשה לגילאי הילדים, לתחומי העניין, להרכב המשפחתי ולתקציב.",
  "cards": [
    {
      "id": "slovenia",
      "titleHe": "סלובניה",
      "titleEn": "Slovenia",
      "summary": "פנינת טבע ירוקה וקומפקטית שבה הכול קרוב — אגם בלד הקסום, מערות נטיפים עצומות, קניונים מרשימים ומסלולי הליכה קלילים ומהנים למשפחות.",
      "more": {
        "text": "עם ילדים קטנים אפשר לטייל לאורך קטע מחוף אגם בלד, לצפות באי ולטעום עוגת קרם מקומית. בני נוער ייהנו ממסלולי הליכה באזור אגם בוהין. במערת פוסטוינה מתחיל הסיור ברכבת וממשיך ברגל בין זקיפים לנטיפים. גם בקיץ כדאי להביא שכבה חמה.",
        "sources": [
          {
            "label": "slovenia.info",
            "href": "https://www.slovenia.info/en/places-to-go/attractions/postojna-cave"
          }
        ]
      },
      "image": {
        "src": "/images/vacation/family/slovenia.webp",
        "alt": "סלובניה",
        "width": 960,
        "height": 720,
        "credit": {
          "author": "Canadianhockey91",
          "license": "CC BY-SA 3.0",
          "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
          "sourceUrl": "https://commons.wikimedia.org/wiki/File:Lake_Bled_from_the_Mountain.jpg"
        }
      }
    },
    {
      "id": "singapore",
      "titleHe": "סינגפור",
      "titleEn": "Singapore",
      "summary": "עיר העתיד הירוקה והבטוחה בעולם — שילוב נדיר של גנים עתידניים, האי סנטוסה, גן חיות וספארי לילה מהטובים בעולם ואטרקציות מרתקות לכל המשפחה.",
      "more": {
        "text": "ב־Gardens by the Bay אפשר להתחיל ביער העננים ולחזור בערב לתאורת עצי הענק. משפחות עם חובבי בעלי חיים יכולות להקדיש יום לגן החיות של סינגפור. ביום אחר בוחרים חוף בסנטוסה או פארק שעשועים לבני הנוער, ומסיימים בארוחה מקומית במרכז אוכל שכונתי.",
        "sources": [
          {
            "label": "visitsingapore.com",
            "href": "https://www.visitsingapore.com/neighbourhood/featured-neighbourhood/marina-bay/gardens-by-the-bay/"
          }
        ]
      },
      "image": {
        "src": "/images/vacation/family/singapore.webp",
        "alt": "סינגפור",
        "width": 960,
        "height": 640,
        "credit": {
          "author": "Shiny Things",
          "license": "CC BY 2.0",
          "licenseUrl": "https://creativecommons.org/licenses/by/2.0/",
          "sourceUrl": "https://commons.wikimedia.org/wiki/File:Supertree_Grove%2C_Gardens_by_the_Bay%2C_Singapore_-_20120712-02.jpg"
        }
      }
    },
    {
      "id": "spain",
      "titleHe": "קוסטה דוראדה, ספרד",
      "titleEn": "Costa Dorada, Spain",
      "summary": "רצועת חוף שטופת שמש המשלבת בטן-גב רגוע על חופי סאלו עם ריגושים בלתי פוסקים בפארק השעשועים והמים הענק פורט אוונטורה.",
      "more": {
        "text": "בסאלו משלבים את הטיילת והחוף עם יום ב־PortAventura World. ילדים צעירים יכולים להתמקד במתחמי המשפחות ומתבגרים במתקנים המהירים, לפי מגבלות הגובה. קמברילס מתאימה לרכיבה קלה ולארוחה ליד הנמל. בטרגונה האמפיתיאטרון מול הים מעניק הקשר לסיפור הרומי של האזור.",
        "sources": [
          {
            "label": "costadaurada.info",
            "href": "https://costadaurada.info/es/actividades/turismo-familiar"
          }
        ]
      },
      "image": {
        "src": "/images/vacation/family/spain.webp",
        "alt": "קוסטה דוראדה, ספרד",
        "width": 960,
        "height": 728,
        "credit": {
          "author": "Jarashi",
          "license": "CC BY-SA 3.0",
          "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
          "sourceUrl": "https://commons.wikimedia.org/wiki/File:Shambala_%26_Dragon_Khan2.jpg"
        }
      }
    },
    {
      "id": "cyprus",
      "titleHe": "קפריסין",
      "titleEn": "Cyprus",
      "summary": "חופשה משפחתית קרובה, קלילה ומפנקת במרחק טיסה קצרצר, עם מלונות מצוינים, חופים נוחים, פארקי מים ואווירה ים-תיכונית רגועה.",
      "more": {
        "text": "אפשר להקדיש בוקר לחוף מפרץ עץ התאנה, ולבחור חדר משפחתי במרחק הליכה מהחול. בשמורת קייפ גרקו יש נקודות תצפית ומרכז מידע שמציג את הטבע הימי והיבשתי. בני נוער שאוהבים צילום ייהנו מעצירות לאורך החוף. למשפחה שמתעניינת בעתיקות, פאפוס במערב האי היא חלופה עם פסיפסים וטיילת.",
        "sources": [
          {
            "label": "visitcyprus.com",
            "href": "https://www.visitcyprus.com/discover-cyprus/nature/excursions/cape-gkreko-national-forest-park/"
          }
        ]
      },
      "image": {
        "src": "/images/vacation/family/cyprus.webp",
        "alt": "קפריסין",
        "width": 960,
        "height": 640,
        "credit": {
          "author": "Catauggie",
          "license": "CC BY-SA 4.0",
          "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
          "sourceUrl": "https://commons.wikimedia.org/wiki/File:Fig_Tree_Bay.jpg"
        }
      }
    },
    {
      "id": "greece",
      "titleHe": "כרתים ורודוס, יוון",
      "titleEn": "Crete and Rhodes, Greece",
      "summary": "שילוב מנצח של אירוח יווני חם, ריזורטים משפחתיים, חופים צלולים, פארקי מים וטיולי יום קלילים במרחק טיסה קצרה מהבית.",
      "more": {
        "text": "בכרתים אפשר לספר לילדים את אגדת המינוטאור לפני הביקור בקנוסוס, ואז לשלב זמן ים והליכה בנמל הוונציאני של חאניה. ברודוס משפחות נהנות משיטוט בסמטאות העיר העתיקה. עם בני נוער אפשר לבחור גם בטיפוס לאקרופוליס בלינדוס. בחרו אי אחד כבסיס כדי להותיר זמן לחוף ולמלון.",
        "sources": [
          {
            "label": "visitgreece.gr",
            "href": "https://www.visitgreece.gr/en/experiences/culture/archaeological-sites-monuments/the-medieval-town-of-rhodes"
          }
        ]
      },
      "image": {
        "src": "/images/vacation/family/greece.webp",
        "alt": "כרתים ורודוס, יוון",
        "width": 960,
        "height": 615,
        "credit": {
          "author": "Bernard Gagnon",
          "license": "CC BY-SA 4.0",
          "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
          "sourceUrl": "https://commons.wikimedia.org/wiki/File:Medieval_City_of_Rhodes_03.jpg"
        }
      }
    },
    {
      "id": "thailand",
      "titleHe": "תאילנד",
      "titleEn": "Thailand",
      "summary": "הרפתקה טרופית צבעונית לכל המשפחה — חופים לבנים, שיט בין איים, שווקים תוססים, פארקי מים ומפגש בלתי נשכח עם הטבע והתרבות המקומית.",
      "more": {
        "text": "מתחילים בהליכה בין הבתים הצבעוניים של העיר העתיקה בפוקט, ועוצרים לטעימות ולצילום. ביום חוף בוחרים מפרץ המתאים לגיל הילדים ולתנאי הים באותו היום. למתבגרים שאוהבים לבשל אפשר להוסיף סדנת אוכל תאילנדי. במשפחה שממשיכה לבנגקוק, שיט בנהר מציע מבט אחר על העיר.",
        "sources": [
          {
            "label": "tourismthailand.org",
            "href": "https://www.tourismthailand.org/Attraction/phuket-old-town"
          }
        ]
      },
      "image": {
        "src": "/images/vacation/family/thailand.webp",
        "alt": "תאילנד",
        "width": 960,
        "height": 720,
        "credit": {
          "author": "René Hasekamp",
          "license": "CC BY-SA 3.0",
          "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
          "sourceUrl": "https://commons.wikimedia.org/wiki/File:PhuketPortugees.jpg"
        }
      }
    },
    {
      "id": "uae",
      "titleHe": "דובאי ואבו דאבי, איחוד האמירויות",
      "titleEn": "Dubai and Abu Dhabi, United Arab Emirates",
      "summary": "עולם של אטרקציות עתידניות ופארקי שעשועים ברמה בינלאומית, לצד חופים מטופחים, מלונות יוקרה וחוויות מרהיבות לכל גיל.",
      "more": {
        "text": "לילדים שאוהבים דמויות מצוירות יתאים Warner Bros. World באבו דאבי, ולחובבי אדרנלין Ferrari World באי יאס. בדובאי אפשר לשלב תצפית מגבוה עם שיט קצר בסירת אברה בין גדות הקריק. כדאי להקדיש יום לכל עיר כדי לקצר נסיעות, ולשלב חוף או בריכה בין ימי הפארקים.",
        "sources": [
          {
            "label": "visitabudhabi.ae",
            "href": "https://visitabudhabi.ae/en/plan-your-trip/article-hub/family-guide"
          }
        ]
      },
      "image": {
        "src": "/images/vacation/family/uae.webp",
        "alt": "דובאי ואבו דאבי, איחוד האמירויות",
        "width": 960,
        "height": 720,
        "credit": {
          "author": "Floness",
          "license": "CC BY-SA 4.0",
          "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
          "sourceUrl": "https://commons.wikimedia.org/wiki/File:Ferrariworld_by_Flo_Ness.jpg"
        }
      }
    },
    {
      "id": "garda",
      "titleHe": "אגם גארדה, איטליה",
      "titleEn": "Lake Garda, Italy",
      "summary": "השילוב האיטלקי המנצח בין נופים עוצרי נשימה, עיירות ציוריות, גלידה מעולה, פארקי מים ואקשן בלתי נשכח בגארדלנד.",
      "more": {
        "text": "ילדים קטנים יכולים לבחור במתקני המשפחה בגארדלנד, ובני נוער במסלולי האקסטרים. למחרת אפשר לעלות על מעבורת לסירמיונה, לעבור ליד המצודה ולחלוק גלידה מול האגם. למשפחות שאוהבות לדווש כדאי לבחור מקטע קצר ומסומן מראש לפי יכולת הרכיבה.",
        "sources": [
          {
            "label": "visitgarda.com",
            "href": "https://www.visitgarda.com/en/mountain-bike-trails/"
          }
        ]
      },
      "image": {
        "src": "/images/vacation/family/garda.webp",
        "alt": "אגם גארדה, איטליה",
        "width": 960,
        "height": 719,
        "credit": {
          "author": "Arne Müseler / arne-mueseler.com",
          "license": "CC BY-SA 3.0 de",
          "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/de/",
          "sourceUrl": "https://commons.wikimedia.org/wiki/File:Italy_-_Sirmione.jpg"
        }
      }
    },
    {
      "id": "austria",
      "titleHe": "טירול וזלצבורג, אוסטריה",
      "titleEn": "Tyrol and Salzburg, Austria",
      "summary": "חופשה אלפינית מלאת אקשן וטבע — רכבלים לפסגות, מגלשות הרים, מכרות מלח מרתקים ואגמים ירוקים באווירה פסטורלית ונוחה למשפחות.",
      "more": {
        "text": "בטירול בוחרים עמק כבסיס ויוצאים בבוקר ברכבל למסלול הררי קצר. עם מתבגרים אפשר להוסיף הליכה אל בקתה. בזלצבורג הגנים של ארמון מיראבל מתאימים להפסקה בין הביקורים בעיר, ובארמון הלברון מזרקות התחבולה מוסיפות משחק וקרירות. מומלץ לפצל לינות בין שני האזורים.",
        "sources": [
          {
            "label": "austria.info",
            "href": "https://www.austria.info/en-gb/highlights/salzburgerland-sights/"
          }
        ]
      },
      "image": {
        "src": "/images/vacation/family/austria.webp",
        "alt": "טירול וזלצבורג, אוסטריה",
        "width": 960,
        "height": 720,
        "credit": {
          "author": "Nicholas Even",
          "license": "CC BY 2.5",
          "licenseUrl": "https://creativecommons.org/licenses/by/2.5/",
          "sourceUrl": "https://commons.wikimedia.org/wiki/File:Hellbrunn2.JPG"
        }
      }
    },
    {
      "id": "netherlands",
      "titleHe": "הולנד",
      "titleEn": "The Netherlands",
      "summary": "יעד קליל, ידידותי ומלא חיים לילדים בכל גיל — כפרי נופש מפנקים, פארק האגדות אפטלינג, רכיבה על אופניים, תעלות ציוריות והמון מרחבים ירוקים.",
      "more": {
        "text": "בכפר נופש אפשר להתמקם בכמה חדרים ולבשל יחד לפני יציאה לטיול. בפארק הלאומי הוחה פלואה אפשר לבחור מסלול רכיבה ולוודא מראש זמינות של מושבי ילדים או אופניים בגודל המתאים. באפטלינג מתאימים יער האגדות לילדים, רכבות ההרים לבני נוער והגנים להפסקה משותפת.",
        "sources": [
          {
            "label": "holland.com",
            "href": "https://www.holland.com/global/tourism/experience/nl-in-7-stories/cycling-in-the-netherlands"
          }
        ]
      },
      "image": {
        "src": "/images/vacation/family/netherlands.webp",
        "alt": "הולנד",
        "width": 960,
        "height": 720,
        "credit": {
          "author": "Rémih",
          "license": "CC BY-SA 4.0",
          "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
          "sourceUrl": "https://commons.wikimedia.org/wiki/File:Efteling_The_House_of_the_Five_Senses.jpg"
        }
      }
    },
    {
      "id": "paris",
      "titleHe": "פריז, צרפת",
      "titleEn": "Paris, France",
      "summary": "שילוב מושלם של קסם אירופאי ואדרנלין משפחתי — מיום חלומי בדיסנילנד ועד תצפית ממגדל אייפל, שיט על הסן ומאפים טריים בכל פינה.",
      "more": {
        "text": "בדיסנילנד פריז אפשר לחלק את המשפחה בין תהלוכות ומתקנים לקטנטנים לבין רכבות הרים לבני הנוער, ולקבוע נקודת מפגש לארוחה. ביום עירוני אפשר לתת לילדים לבחור סירה קטנה בבריכת גני לוקסמבורג, להמשיך ברגל אל הרובע הלטיני ולסיים בקרפ. פארק דיסני נמצא מחוץ לעיר, ולכן כדאי להקדיש לו יום משלו.",
        "sources": [
          {
            "label": "ticket.parisjetaime.com",
            "href": "https://ticket.parisjetaime.com/en/outings-in-paris-with-children-s33"
          }
        ]
      },
      "image": {
        "src": "/images/vacation/family/paris.webp",
        "alt": "פריז, צרפת",
        "width": 960,
        "height": 640,
        "credit": {
          "author": "Almondox",
          "license": "CC BY 3.0",
          "licenseUrl": "https://creativecommons.org/licenses/by/3.0/",
          "sourceUrl": "https://commons.wikimedia.org/wiki/File:77700_Chessy%2C_France_-_panoramio_%2810%29.jpg"
        }
      }
    },
    {
      "id": "orlando",
      "titleHe": "אורלנדו, ארצות הברית",
      "titleEn": "Orlando, United States",
      "summary": "בירת הפארקים והדמיון של העולם, שבה כל יום הוא הרפתקה חדשה בין דיסני, יוניברסל ואטרקציות ענק שמרגשות ילדים והורים כאחד.",
      "more": {
        "text": "ב־Walt Disney World אפשר לתכנן את היום סביב הדמויות והמתקנים שהילדים מכירים. בני נוער שמעדיפים רכבות הרים ועולמות קולנוע יכולים לבחור פארק של Universal. בערב נעים להקיף את אגם אאולה שבמרכז אורלנדו. כדאי לבחור את הפארק לפי מגבלות הגובה והעניין של בני המשפחה.",
        "sources": [
          {
            "label": "visitorlando.com",
            "href": "https://www.visitorlando.com/things-to-do/theme-parks/"
          }
        ]
      },
      "image": {
        "src": "/images/vacation/family/orlando.webp",
        "alt": "אורלנדו, ארצות הברית",
        "width": 705,
        "height": 900,
        "credit": {
          "author": "TheWanderingTraders",
          "license": "CC BY-SA 4.0",
          "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
          "sourceUrl": "https://commons.wikimedia.org/wiki/File:Cinderella_Castle%2C_Magic_Kingdom_%282026%29.jpg"
        }
      }
    },
    {
      "id": "blackforest",
      "titleHe": "היער השחור, גרמניה",
      "titleEn": "Black Forest, Germany",
      "summary": "גן עדן ירוק למשפחות עם יערות מהאגדות, מגלשות הרים, אגמים צלולים וכמובן פארק אירופה — אחד מפארקי השעשועים הטובים בעולם.",
      "more": {
        "text": "עם ילדים צעירים אפשר ללכת בשביל הגמדים בפלדברג, לעצור ליד תחנות המשחק ולהשאיר זמן לפיקניק. בני נוער יכולים לבחור מגלשות במתחם Badeparadies Schwarzwald בטיטיזה. להורים ולילדים יחד מתאים אחר צהריים על טיילת האגם, עם שיט קצר או הליכה על החוף.",
        "sources": [
          {
            "label": "hochschwarzwald.de",
            "href": "https://www.hochschwarzwald.de/en/things-to-do/attractions/family-attractions"
          }
        ]
      },
      "image": {
        "src": "/images/vacation/family/blackforest.webp",
        "alt": "היער השחור, גרמניה",
        "width": 960,
        "height": 637,
        "credit": {
          "author": "Christian.maier",
          "license": "CC BY-SA 3.0",
          "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
          "sourceUrl": "https://commons.wikimedia.org/wiki/File:Titisee-blick_von_hochfirst.jpg"
        }
      }
    }
  ]
};
