# Cinematic Sky · 2.0.0-beta.1

## Sky Studio — גרסת בטא

מנוע שמיים משופר, נופים אישיים, אסטרונומיה מקומית, תחזית בתנועה, עורך חי, מצב מסך קיר וייצוא סרטון דמו. פתחו **[studio-demo.html](studio-demo.html)** לדמו עצמאי עם נתונים מדומים, ללא חיבור לבית שלכם.

**[מדריך התכונות, ההגדרות והבדיקות](STUDIO.md)** כולל את כל האפשרויות החדשות. ההתקנה והכרטיס הקיימים נשמרים; התכונות שמשנות את ממשק הלשונית כבויות כברירת מחדל.

```yaml
type: custom:ha-cinematic-sky
sky_entity: sensor.cinematic_sky
profile: cinematic
landscape: mountains
forecast_controls: true
studio_controls: true
adaptive_theme: true
```

זו גרסת בטא: נבדקה מקומית ב־Python, JavaScript ובדפדפן, כולל ניגון MP4 שיוצא מהסטודיו. טרם אומתה בהתקנת Home Assistant חיה או בטאבלט פיזי. מומלץ להתחיל בלשונית נפרדת.

## חיפוש כתובת משופר

הגדרות ← מכשירים ושירותים ← Cinematic Sky ← הגדרה ← חיפוש כתובת משופר. בממשק באנגלית בחרו Enhanced address search.

1. הזינו עיר. אפשר להוסיף רחוב ומספר בית. אפשר גם לכתוב את מספר הבית בשדה הרחוב. החיפוש מוגבל לישראל כברירת מחדל.
2. בחרו מתוך עד עשר תוצאות. כשאין התאמה למספר הבית, החיפוש מנסה גם את הרחוב. תוצאות רחוב או אזור הן משוערות.
3. לחצו על Submit ברשימת התוצאות לשמירת המיקום ולסיום. שאר ההגדרות נשמרות. המפה תיפתח רק אם תבחרו במפורש בבחירה ידנית. לסגירה ללא שינוי צאו לפני השליחה.

הכתובת נשלחת רק בעת שליחת טופס החיפוש אל [Photon](https://photon.komoot.io/) המבוסס על [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright). אין להזין מספר דירה. החיפוש עשוי לבצע עד שלוש בקשות. תוצאות החיפוש וטקסט הכתובת אינם נשמרים בהגדרות התוסף. אפשר לבחור במפה ישירות ללא שליחת טקסט לשירות זה. שורת החיפוש הפנימית של המפה שייכת ל־Home Assistant ונשארה ללא שינוי.


## עדכון דרך HACS

במערכת שכבר מותקנת בה גרסה 0.3.0 פתחו את Cinematic Sky ב־HACS, בצעו Update והפעילו מחדש את Home Assistant בזמן מתאים. רעננו את הדפדפן. אין צורך למחוק את האינטגרציה או ליצור מחדש את הכרטיס. במאגר ללא Release נפרד ייתכן שיופיע מזהה עדכון קצר במקום מספר הגרסה.

מצב video מופעל כברירת מחדל וכולל ארבע לולאות שמיים מקוריות שנוצרו בקוד, ברזולוציה 1920×1080. סרטוני יום, דמדומים, לילה וגשם פועלים מקומית. העננים, השמש והמשקעים מגיבים לנתוני החיישן. למכשיר חלש אפשר לבחור natural ואיכות battery. תצוגת הניסוי זמינה בקובץ demo.html לאחר חילוץ המאגר המלא.

## הגדרה ואבחון

בהגדרות ← מכשירים ושירותים ← Cinematic Sky ← הגדרה בחרו מיקום, מקור ראשי וגיבוי. אפשר להשאיר את המקורות ריקים. במרחק קטן מ־0.01 מעלות בכל ציר ממיקום הבית, זיהוי אוטומטי מנסה להשתמש ב־weather.ims_weather וב־binary_sensor.ims_is_raining כשישויות אלו קיימות. למיקום אחר בחרו במפורש ישויות רלוונטיות או השאירו את המקורות ריקים לשימוש ב־Open-Meteo. מקור מפורש גובר על זיהוי אוטומטי.

- חיישן רטוב או עוצמה חיובית מקבלים קדימות על פני דיווח יבש. חיישן כבוי אינו מבטל דיווח גשם מספק אחר. חיישן עוצמה חייב לספק mm/h או in/h.
- מקור גיבוי משמש אם המקור הראשי חסר או לא זמין. Open-Meteo מוסיף נתוני שכבות עננים ומשמש מקור אחרון. כשל בכל המקורות מציג שמיים אפורים. התחזית האזורית עשויה להחמיץ גשם מקומי.
- בחרו live גם במצב ההדמיה וגם בשעה לחזרה לשידור חי. סימולציית השעה משתמשת באזור הזמן של Home Assistant. במצב חי עם קואורדינטות הירח מוצג במיקום מחושב; בהדמיה מיקומו להמחשה.
- הפעילו אבחון כדי לראות את המנוע, קצב הפריימים, המקור, סיבת הבחירה וזמן העדכון. מקף מציין נתון חסר. rain_sensor מציין חיישן רטוב. שדה Rain הוא קצב מקומי או אומדן שעתי ממשקעי המודל כשהוא המקור.
- התוסף מצייר עננים באמצעות WebGL עם גיבוי Canvas. מצב battery מגביל ל־15 פריימים בשנייה. מצב soft מרכך את הצבעים. סרטונים אישיים מוגדרים בכרטיס לפי הדוגמה בהמשך.
- בדיקות מקומיות כוללות סימולציה ומבחני קוד. התקנת גרסת הבטא ב־Home Assistant פעיל טרם אומתה.

## התקנת הגרסה היציבה דרך HACS

1. בחרו Add from a GitHub link והדביקו את ‎`https://github.com/boris327/ha-cinematic-sky`. בחרו **Integration** ולחצו Add.
2. פתחו את Cinematic Sky ובחרו Download. אם מופיעה בחירת גרסה בחרו main. הפעילו מחדש את Home Assistant.
3. בהגדרות ← מכשירים ושירותים ← הוספת אינטגרציה חפשו Cinematic Sky. בחרו נקודה במפה או חפשו כתובת ושמרו. ברירת המחדל היא מיקום הבית בזמן ההגדרה. אפשר לשנות מיקום, הנפשות וברקים בהמשך דרך הגדרות האינטגרציה.
4. רעננו את הדפדפן. בלשונית הרצויה הוסיפו את Cinematic Sky דרך בורר הכרטיסים או הוסיפו כרטיס ידני עם הקוד הבא. השתמשו בכרטיס אחד בלבד בכל לשונית.

```yaml
type: custom:ha-cinematic-sky
sky_entity: sensor.cinematic_sky
```

האינטגרציה טוענת את הכרטיס אוטומטית. אין צורך בהתקנת Dashboard נפרדת או ברישום משאב. אם שם החיישן שונה בדקו את מזהה הישות בכלי המפתחים ועדכנו את הכרטיס.

**שדרוג מהתקנה ידנית** — אם רשמתם בעבר משאב שמתחיל ב־‎`/local/ha-cinematic-sky.js`, הסירו את הרישום הישן בלבד כדי למנוע טעינה של גרסה קודמת. אם האינטגרציה כבר מוגדרת אין צורך להוסיף אותה שוב. בצעו רענון מלא לאחר ההפעלה מחדש.

**חלופה ידנית** — העתיקו את כל ‎`custom_components/cinematic_sky` אל ‎`/config/custom_components/cinematic_sky` כולל www, הפעילו מחדש והמשיכו משלב 3.

המיקום משותף לכל הכרטיסים שמחוברים לחיישן. הגדרת lightning בכרטיס גוברת על המתג באינטגרציה. הגדרת הפחתת התנועה במכשיר גוברת על מתג ההנפשות.

### פרטיות ומקורות

חיפוש כתובת עשוי לשלוח את מחרוזת החיפוש לשירות חיצוני של בורר המיקום. אפשר לבחור ישירות במפה. הנקודה המדויקת נשמרת בהגדרות Home Assistant. חישוב השמש מקומי ומתעדכן בכל דקה. נתוני [Open-Meteo](https://open-meteo.com/) מתעדכנים כל 15 דקות לפי קואורדינטות מעוגלות לשתי ספרות. הנתונים מתארים את האזור לפי מודל מזג אוויר. אחרי שעה ללא נתונים מוצג רקע שמיים בסיסי. השירות החינמי מיועד לשימוש לא מסחרי לפי [תנאי הספק](https://open-meteo.com/en/terms).

## תנועה ובדיקת גשם

כדי לראות מיד גשם ורוח, השתמשו זמנית בכרטיס הבא. מחקו את השורה preview כדי לחזור למזג האוויר האמיתי.

```yaml
type: custom:ha-cinematic-sky
sky_entity: sensor.cinematic_sky
animations: always
animation_speed: 1.5
preview: rainy
```

- animations במצב always מפעיל תנועה גם אם ההנפשות כבויות באינטגרציה או במכשיר. ללא הגדרה זו הכרטיס מכבד את הגדרות הנגישות והאינטגרציה. הבזקי ברקים נשארים כבויים במצב הפחתת תנועה.
- animation_speed קובע את מהירות העננים ומשבי הרוח בטווח 0.25 עד 4. ברירת המחדל היא 1.
- גם ביום בהיר מוצגת שכבת עננים דקה להמחשת התנועה. להגבלת העננים לנתוני החיישן הגדירו clear_clouds: false.
- מצבי בדיקה נוספים כוללים partlycloudy, pouring, snowy וגם lightning-rainy. אלה נתוני הדמיה לכרטיס בלבד.

## Standalone card without the integration

Animated Home Assistant dashboard background. Open **demo.html** from a downloaded checkout to preview eight scenes with simulated data. No build or external service required.

## התקנה ידנית

1. העתק את [קובץ התוסף](dist/ha-cinematic-sky.js) אל ‎`/config/www/ha-cinematic-sky.js`.
2. בהגדרות לוחות הבקרה פתח את Resources והוסף את ‎`/local/ha-cinematic-sky.js?v=1` כמודול JavaScript. רענן את הדפדפן.
3. הוסף כרטיס ידני אחד ללשונית הרצויה. החלף את שם ישות מזג האוויר לפי כלי המפתחים. הסר רקעים מתחרים באותה לשונית.

```yaml
type: custom:ha-cinematic-sky
weather_entity: weather.forecast_home
sun_entity: sun.sun
lightning: true
```

## Optional local footage

Append this block to the card YAML after copying your own seamless MP4 loops into /config/www/sky/. Custom files override the four bundled clips. Choose clips without a visible sun because the card draws one.

```yaml
videos:
  sunrise: /local/sky/dawn.mp4
  sunset: /local/sky/dusk.mp4
  rainy: /local/sky/rain.mp4
  rainy_night: /local/sky/rain-night.mp4
```

Priority is condition_phase, condition, then phase (sunrise, day, sunset or night). Local videos loop silently with a 3-second fade. Without playback, Canvas supplies the sky. The sun follows elevation and azimuth on a stylized east-to-west arc. Moon position and phase are calculated when coordinates are available; previews and cards without coordinates use an illustrative moon. Wind and cloud coverage affect the cloud layers. Set lightning to false to suppress storm flashes. Reduced motion freezes the scene.

The card attaches to the dashboard view DOM. Custom layouts and frontend updates may affect compatibility. Test on a spare view first. Private repository users should install manually.

Inspired by [HA Weather Dynamic Background](https://github.com/michaldyr/ha-weather-dynamic-background-card). Independent implementation.





