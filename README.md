# Cinematic Sky · 0.3.0

Animated skies for Home Assistant. One HACS integration includes both the location settings and the dashboard card.

## התקנה דרך HACS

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

Append this block to the card YAML after copying your own seamless MP4 loops into /config/www/sky/. No footage is bundled. Choose clips without a visible sun because the card draws one.

```yaml
videos:
  sunrise: /local/sky/dawn.mp4
  sunset: /local/sky/dusk.mp4
  rainy: /local/sky/rain.mp4
  rainy_night: /local/sky/rain-night.mp4
```

Priority is condition_phase, condition, then phase (sunrise, day, sunset or night). Local videos loop silently with a 12-second fade. Without playback, Canvas supplies the sky. The sun follows elevation and azimuth on a stylized east-to-west arc. The moon is decorative. Wind and cloud coverage affect the cloud layers. Set lightning to false to suppress storm flashes. Reduced motion freezes the scene.

The card attaches to the dashboard view DOM. Custom layouts and frontend updates may affect compatibility. Test on a spare view first. Private repository users should install manually.

Inspired by [HA Weather Dynamic Background](https://github.com/michaldyr/ha-weather-dynamic-background-card). Independent implementation.


