# VACAY: העלאת כל התוכן והתמונות ל-Firebase, ומעבר לקריאה מ-Firebase בלבד

> **ל-Claude (או לכל סוכן) שמבצע את המסמך הזה: אלה הוראות מחייבות.**
> 1. מבצעים את השלבים **לפי הסדר, אחד אחרי השני, בלי לדלג ובלי לשנות סדר.** שלב שלא עבר את הבדיקה שלו, עוצרים בו.
> 2. כל שלב כולל: **פקודה**, **מה אמור לצאת**, ו**מה עושים אם זה לא יצא.** שלב נסגר רק כשהבדיקה שלו עברה בפועל. "נראה שעבד" לא נחשב.
> 3. בשלבים המסומנים **🛑 עצירה לאישור** מציגים לבעלים את הפלט ומחכים לאישור מפורש ממנו ("מאשר"). רק אחרי זה ממשיכים.
> 4. **אסור:**
>    - להדפיס, להציג, לשלוח או לשמור ב-git את התוכן של `.env.local` או של כל קובץ סודות;
>    - `git push --force`;
>    - לשנות קוד, חוץ ממה שמפורט כאן;
>    - למחוק משהו ב-Firebase, חוץ ממה שמופיע בשלב 8;
>    - להעלות ל-git את התיקייה `firebase-backup/`;
>    - **לבקש מהבעלים להדביק סוד בצ'אט**, וגם לא להדפיס סוד למסך. את `.env.local` ואת ההגדרות ב-Vercel הבעלים ממלא בעצמו. הסוד היחיד שנוצר כאן (`ADMIN_SESSION_SECRET`) נכתב ישירות לקובץ, בלי להדפיס אותו.
> 5. בסוף כל שלב מוסיפים שורה לקובץ `firebase-sync-progress.md` בשורש הפרויקט: מספר השלב, התאריך, הפקודה, התוצאה (עבר או נכשל) ושורת פלט קצרה. הקובץ מוחרג מ-git. אם העבודה נקטעה, ממשיכים מהשלב הראשון שלא סומן "עבר".
> 6. אם שלב נכשל פעמיים, עוצרים ומדווחים לבעלים עם הפלט. **אין ניסיון שלישי.**

---

## מה המסמך עושה, בקצרה

האתר החדש נמצא בענף `kfir-dev` (ה-PR [avi416/VACAY#1](https://github.com/avi416/VACAY/pull/1)). המטרה:
- להעלות את כל התוכן והתמונות שלו לפרויקט ה-Firebase שהאתר משתמש בו היום, ולדרוס את מה שיש שם;
- להעלות את האתר לאוויר;
- להעביר אותו לקריאה **רק** מ-Firebase, בלי תוכן מקודד ובלי תוכן לדוגמה;
- לנקות את התוכן הישן.

| # | שלב | עצירה לאישור |
|---|---|---|
| 0 | הכנה: ענף, התקנה, בדיקת הגדרות | — |
| 1 | הרצת ניסיון: מה יועלה ומה יוחלף (לא נכתב כלום) | 🛑 |
| 2 | כתיבה ל-Firebase: תמונות ותוכן | — |
| 2א | כניסה עם Google: הפעלת הספק וכתובת החזרה | — |
| 3 | הרשאת מנהל לחשבון של מסך הניהול | — |
| 4 | משתני סביבה ב-Vercel | — |
| 5 | בדיקה בגרסת התצוגה (Preview) של ה-PR | 🛑 |
| 6 | מיזוג ה-PR ל-`master` ודחיפה: האתר עולה לאוויר | 🛑 |
| 7 | **חובה:** מצב "רק Firebase" וניקוי התוכן המקודד | 🛑 |
| 8 | מחיקת התוכן הישן `site/*` ב-Firebase | 🛑 |

---

## שלב 0: הכנה

```bash
node -v
git fetch origin
git checkout kfir-dev
git pull --ff-only
npm ci
```

**צריך לצאת:**
- `node -v` מחזיר `v24.x`;
- `npm ci` מסתיים בלי שגיאה.

**בדיקת ההגדרות (בלי להציג ערכים):** הפקודה הזו מדפיסה רק את **שמות** המשתנים החסרים:

```bash
node -e "require('@next/env').loadEnvConfig(process.cwd()); const need=['FIREBASE_PROJECT_ID','FIREBASE_CLIENT_EMAIL','FIREBASE_PRIVATE_KEY','FIREBASE_STORAGE_BUCKET','FIREBASE_WEB_API_KEY','ADMIN_SESSION_SECRET','GOOGLE_OAUTH_CLIENT_ID','GOOGLE_OAUTH_CLIENT_SECRET']; const miss=need.filter(n=>!process.env[n]); console.log(miss.length?'MISSING: '+miss.join(', '):'ENV OK')"
```

**צריך לצאת:** `ENV OK`.

**אם חסר משהו:** מוסיפים את המשתנה ל-`.env.local` לפי הטבלה. **לא מדפיסים ערכים.**

| משתנה | מאיפה מקבלים אותו |
|---|---|
| `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `FIREBASE_STORAGE_BUCKET` | כבר קיימים אצלכם, באותם שמות. `FIREBASE_PRIVATE_KEY` בשורה אחת, עם `\n` |
| `FIREBASE_WEB_API_KEY` | Firebase Console ← Project settings ← General ← Web API Key |
| `ADMIN_SESSION_SECRET` | מחרוזת אקראית. נוצרת ונכתבת ישירות ל-`.env.local` **בלי להדפיס אותה**, עם הפקודה שמתחת לטבלה. סוד |
| `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET` | Google Cloud Console (אותו פרויקט של Firebase) ← APIs & Services ← Credentials ← "Web client (auto created by Google Service)": ה-Client ID וה-Client secret. ה-secret הוא סוד. **הבעלים מעתיק אותו בעצמו ל-`.env.local`, ולא מדביק אותו בצ'אט.** בלי שניהם מסך הניהול מחזיר "לא זמין" |

**יצירת `ADMIN_SESSION_SECRET` בלי להדפיס אותו:** הפקודה כותבת את הסוד ישירות ל-`.env.local`, ומדפיסה רק אם הוא נוסף או שכבר היה קיים:

```bash
node -e "const fs=require('fs'),f='.env.local',t=fs.existsSync(f)?fs.readFileSync(f,'utf8'):'';if(/^ADMIN_SESSION_SECRET=/m.test(t))console.log('ADMIN_SESSION_SECRET already set');else{fs.appendFileSync(f,'\nADMIN_SESSION_SECRET='+require('crypto').randomBytes(48).toString('base64url')+'\n');console.log('ADMIN_SESSION_SECRET added')}"
```

---

## שלב 1: הרצת ניסיון (לא כותבת כלום) 🛑

```bash
npm run migrate:firebase
```

**צריך לצאת:**
- שורה עם הנתיב של קובץ הגיבוי ב-`firebase-backup/` ומספר המסמכים שגובו. הגיבוי נעשה גם בהרצת ניסיון;
- לכל חלק באתר: כמה תמונות יועלו וכמה כבר קיימות, גודל המסמך מול התקרה, והאם מסמך קיים יוחלף;
- בסוף: "סיכום לפי מפתח (summary per key)" עם שורה לכל חלק באתר, והשורה האחרונה "אין שגיאות (no errors)", ו-exit code 0.

**🛑 עוצרים ומציגים לבעלים את הסיכום.** ממשיכים רק אחרי "מאשר".

**אם יש שגיאה:** עוצרים ומציגים אותה. אסור לתקן קוד כדי לעקוף אותה.

---

## שלב 2: כתיבה ל-Firebase

```bash
npm run migrate:firebase -- --write
```

**מה זה עושה:**
1. שומר גיבוי חדש;
2. מעלה כל תמונה פעם אחת ל-`content-images/` ב-Storage, עם מטמון לשנה;
3. כותב את כל התוכן ל-`content/<key>` כגרסה מפורסמת, ודורס את מה שהיה שם.

אם מסמך אחד לא תקין, **לא נכתב כלום.**

**צריך לצאת:** שורת סיכום לכל חלק באתר, ו-exit code 0.

**בדיקה שהכתיבה הצליחה:** מריצים שוב את הרצת הניסיון:

```bash
npm run migrate:firebase
```

**צריך לצאת:** 0 תמונות חדשות להעלאה. כל המסמכים קיימים.

---

## שלב 2א: כניסה עם Google: הפעלת הספק וכתובת החזרה

הכניסה למסך הניהול היא **עם Google בלבד** (אין אימייל וסיסמה).

1. Firebase Console ← Authentication ← Sign-in method ← **Google** ← Enable ← Save.
2. Google Cloud Console ← APIs & Services ← Credentials ← "Web client (auto created by Google Service)" ← Authorized redirect URIs ← מוסיפים:
   - `https://<ADMIN_HOST>/admin/login/google/callback`
   - אם בודקים ב-Preview של Vercel עם מארח ניהול משלו: גם `https://<מארח הניהול של ה-Preview>/admin/login/google/callback`
3. Save.

**צריך לצאת:** הספק Google מופיע כ-Enabled, והכתובות מופיעות ברשימה בדיוק כך (https, בלי `/` בסוף).

---

## שלב 3: הרשאת מנהל לחשבון של מסך הניהול

1. נכנסים פעם אחת למסך הניהול עם חשבון Google של המנהל ("כניסה עם Google"). המשתמש נוצר ב-Firebase Authentication, והמסך מציג "אין הרשאה". זה צפוי.
2. מריצים את הפקודה עם האימייל של אותו חשבון Google:

```bash
node --env-file=.env.local scripts/set-admin-claim.mjs <email-of-the-admin> --project <FIREBASE_PROJECT_ID> --confirm
```

3. נכנסים שוב עם Google.

**צריך לצאת:** הודעה שההרשאה `admin` הוגדרה לאימייל הזה, ובכניסה השנייה נפתח מסך הניהול.

---

## שלב 4: משתני סביבה ב-Vercel

ב-Vercel: Project ← Settings ← Environment Variables. מגדירים ל-**Production** ול-**Preview**.

| משתנה | ערך |
|---|---|
| `CONTENT_PROVIDER` | `firebase` |
| `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_STORAGE_BUCKET`, `FIREBASE_WEB_API_KEY` | כמו ב-`.env.local` |
| `FIREBASE_PRIVATE_KEY`, `ADMIN_SESSION_SECRET` | כמו ב-`.env.local`, מסומנים **Sensitive** |
| `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET` | כמו ב-`.env.local`, מסומנים **Sensitive** |
| `NEXT_PUBLIC_SITE_URL` | כתובת האתר המלאה, למשל `https://<domain>` |
| `SITE_HOST` | `<domain>` (בלי `https://`) |
| `ADMIN_HOST` | `admin.<domain>`. צריך להוסיף אותו גם ב-Settings ← Domains |

**אסור להגדיר את `ADMIN_AUTH_MOCK` ב-Vercel.** אם הוא מוגדר, הבנייה נכשלת בכוונה.

**בשלב הזה עוד לא מגדירים את `CONTENT_FIREBASE_ONLY`.** הוא נכנס רק בשלב 7.

אחרי השמירה: Deployments ← הבנייה האחרונה של ה-PR ← **Redeploy**.

---

## שלב 5: בדיקה בגרסת התצוגה של ה-PR 🛑

פותחים את הקישור של Vercel שמופיע ב-PR.

| בדיקה | מה אמור לקרות |
|---|---|
| דף הבית, חופשות, קרוזים, צור קשר, הדף המשפטי | התוכן והתמונות מופיעים מיד, בלי טעינה מאוחרת ובלי קפיצות |
| כתובת של תמונה (קליק ימני ← Open image) | `firebasestorage.googleapis.com/.../content-images%2F...` |
| כניסה לניהול בדומיין של ה-Preview | "כניסה עם Google" נפתח בחלון קטן, בוחרים חשבון, החלון נסגר, ומסך הניהול נפתח. בלי 401 ובלי בקשה שנייה להיכנס |
| מסך הניהול | נכנסים, משנים טקסט אחד, "פרסום באתר", ואחרי רענון השינוי מופיע באתר |
| מחזירים את הטקסט | "פרסום באתר", והאתר חוזר למה שהיה |

**🛑 מציגים לבעלים את התוצאות, וממשיכים רק אחרי "מאשר".**

---

## שלב 6: מיזוג ה-PR ל-`master` ודחיפה 🛑

**🛑 לפני המיזוג מבקשים מהבעלים אישור מפורש.**

ב-GitHub: ה-PR [avi416/VACAY#1](https://github.com/avi416/VACAY/pull/1) ← **Ready for review** ← **Merge**.

או בשורת הפקודה:

```bash
git checkout master
git pull --ff-only
git merge --no-ff kfir-dev
git push origin master
```

**צריך לצאת:** הבנייה של `master` ב-Vercel מסתיימת בהצלחה. חוזרים על הבדיקות של שלב 5, הפעם על הדומיין של האתר.

---

## שלב 7 (חובה): מצב "רק Firebase" וניקוי התוכן המקודד 🛑

**אסור לדלג על השלב הזה.** כל עוד האתר יכול לחזור לתוכן שבקוד, הוא עלול להציג בשקט תוכן ישן במקום את מה שנערך במסך הניהול.

### 7א: מצב "רק Firebase"

ב-Vercel מוסיפים ל-Production ול-Preview:

| משתנה | ערך |
|---|---|
| `CONTENT_FIREBASE_ONLY` | `1` |

ואז **Redeploy** ל-`master`.

**מה זה עושה:**
- האתר קורא תוכן **רק** מ-Firebase, ואף פעם לא מהתוכן שבקוד.
- גם מסך הניהול: חלק שאין לו עותק ב-Firebase מחזיר שגיאה, לא את התוכן שבקוד.
- אם Firebase לא זמין לרגע, מוצגת הגרסה האחרונה שנטענה בהצלחה, מהמטמון של השרת.
- בנייה בלי `CONTENT_PROVIDER=firebase` והגדרות Firebase מלאות (כולל `FIREBASE_STORAGE_BUCKET`) נכשלת, בכוונה.
- אם חלק באתר אף פעם לא נטען (למשל Firebase לא זמין בעלייה הראשונה), מוצג דף שגיאה, לא תוכן לדוגמה.

**צריך לצאת:** האתר עולה, ומסך הניהול מפרסם, כמו בשלב 5.

### 7ב: פקודת הניקוי

```bash
git checkout master
git pull --ff-only
git checkout -b firebase-only-cleanup
npm run cleanup:local-content
```

**מה זה עושה:** הרצת ניסיון. הפקודה בודקת שכל חלק באתר קיים ב-Firebase, ואז מציגה רשימה של מה יימחק מהפרויקט:
- התמונות שהועלו ל-Storage ושרק התוכן שבקוד משתמש בהן, מתוך `public/`. הלוגו, האייקונים וקבצי ה-SVG נשארים, וגם התמונות שקוד האתר ממפה בעצמו (למשל `src/lib/hires-media.ts`, הכותרות והרכיבים);
- סקריפט הזריעה (seed) והטסטים שלו;
- נכתב הקובץ `src/content/firebase-only.json` עם רשימת התמונות שנמחקו. הטסטים מדלגים על התמונות האלה.

**🛑 מציגים את הרשימה לבעלים, וממשיכים רק אחרי "מאשר".** אחרי האישור:

```bash
npm run cleanup:local-content -- --write
npm run lint -- --max-warnings=0
npx tsc --noEmit
npm run build
npm test
git status --short
git add -u
git add src/content/firebase-only.json
git commit -m "chore: read content only from Firebase; remove migrated local images, seed and demo content"
git push -u origin firebase-only-cleanup
```

**צריך לצאת:** בדיקת הקוד, בדיקת הטיפוסים, הבנייה והטסטים מסתיימים עם exit code 0.

**אחרי זה:** פותחים PR מ-`firebase-only-cleanup` ל-`master`, בודקים את גרסת התצוגה כמו בשלב 5, ממזגים, ובודקים שוב באתר עצמו.

> קובצי הטקסט ב-`src/content` נשארים בפרויקט כנתוני בדיקה. במצב "רק Firebase" האתר לא קורא מהם, ויש טסט שאוכף את זה.

---

## שלב 8: מחיקת התוכן הישן ב-Firebase 🛑

רק אחרי ששלב 7 עובד באתר עצמו.

**🛑 לפני ההרצה מבקשים מהבעלים אישור מפורש.** המחיקה בלתי הפיכה. הדרך היחידה לשחזר היא מקובץ הגיבוי.

```bash
npm run migrate:firebase -- --remove-old
```

**מה זה עושה:** שומר גיבוי, ואז מוחק **רק** את המסמכים `site/*` של האתר הקודם.

**צריך לצאת:** מספר המסמכים שנמחקו, ו-exit code 0. אחרי זה בודקים שהאתר ומסך הניהול עדיין עובדים.

---

> **לידיעה:** כל חשבון Google שמשלים כניסה נוצר כמשתמש ב-Firebase Authentication, אבל בלי הרשאת `admin` הוא מקבל "אין הרשאה" ולא נכנס. אפשר למחוק משתמשים כאלה ב-Console: Authentication ← Users.

## אם משהו לא עובד

| מה רואים | מה עושים |
|---|---|
| `MISSING: ...` בשלב 0 | מוסיפים את המשתנים החסרים ל-`.env.local` |
| "Firebase Admin לא מוגדר. נדרשים: ..." (Firebase Admin is not configured) | חסר משתנה. ההודעה מפרטת את שמות המשתנים הנדרשים |
| "חסר FIREBASE_STORAGE_BUCKET" (FIREBASE_STORAGE_BUCKET is missing) | מוסיפים את שם ה-bucket |
| "האימות נכשל, לא נכתב דבר" (Validation failed), למשל "המסמך גדול מדי" | עוצרים ומציגים את הפלט. לא נכתב כלום |
| האתר עדיין מציג את התוכן הקודם | בודקים ש-`CONTENT_PROVIDER=firebase` מוגדר ב-Vercel, ועושים Redeploy |
| מסך הניהול מחזיר "לא זמין" | חסרים `FIREBASE_WEB_API_KEY`, `ADMIN_SESSION_SECRET`, `GOOGLE_OAUTH_CLIENT_ID` או `GOOGLE_OAUTH_CLIENT_SECRET`, או ששלב 3 לא בוצע |
| Google מציג `redirect_uri_mismatch` | כתובת החזרה לא נוספה כמו בשלב 2א, או ש-`ADMIN_HOST` שונה מהמארח שבו נכנסים |
| `cleanup:local-content` מסרב לרוץ | חלק מהתוכן לא נמצא ב-Firebase. חוזרים לשלב 2 |
| שלב נכשל פעמיים | עוצרים ומדווחים לבעלים עם הפלט. אין ניסיון שלישי |
